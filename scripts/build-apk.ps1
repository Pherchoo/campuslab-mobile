param(
  [string]$Architectures = 'armeabi-v7a,arm64-v8a,x86_64',
  [switch]$BuildInPlace,
  [string]$SigningDirectory = ''
)

$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$signingDirectory = if ($SigningDirectory) { $SigningDirectory } else { Join-Path $projectRoot '.signing' }
$artifactDirectory = Join-Path $projectRoot 'artifacts'

# CMake/Ninja de Android tienen limites de ruta en Windows. Se copia solamente
# el proyecto fuente; la firma permanece en el proyecto original y no se borra nada.
if (-not $BuildInPlace -and ($projectRoot.Length -gt 45 -or $projectRoot.Contains(' '))) {
  $stageBase = Join-Path ([IO.Path]::GetPathRoot($projectRoot)) 'clb'
  New-Item -ItemType Directory -Path $stageBase -Force | Out-Null
  do { $stageRoot = Join-Path $stageBase ([Guid]::NewGuid().ToString('N').Substring(0,4)) }
  while (Test-Path -LiteralPath $stageRoot)
  New-Item -ItemType Directory -Path $stageRoot | Out-Null
  $excluded = @('.git','node_modules','android','ios','.expo','.gradle','.kotlin','artifacts','.signing','dist','dist-check','dist-web-check','web-build')
  Get-ChildItem -LiteralPath $projectRoot -Force | Where-Object { $_.Name -notin $excluded } | ForEach-Object {
    Copy-Item -LiteralPath $_.FullName -Destination $stageRoot -Recurse -Force
  }
  Write-Output "Compilacion local en ruta corta: $stageRoot"
  Push-Location $stageRoot
  try {
    & npm.cmd ci --include=dev
    if ($LASTEXITCODE -ne 0) { throw 'No fue posible instalar las dependencias para compilar.' }
    & (Join-Path $stageRoot 'scripts/build-apk.ps1') -BuildInPlace -Architectures $Architectures -SigningDirectory $signingDirectory
    New-Item -ItemType Directory -Force -Path $artifactDirectory | Out-Null
    Copy-Item -LiteralPath (Join-Path $stageRoot 'artifacts/CampusLab-1.0.0.apk') -Destination $artifactDirectory -Force
    Copy-Item -LiteralPath (Join-Path $stageRoot 'artifacts/build-apk.log') -Destination $artifactDirectory -Force
    Write-Output "APK final: $(Join-Path $artifactDirectory 'CampusLab-1.0.0.apk')"
  } finally { Pop-Location }
  return
}
$signingConfigPath = Join-Path $signingDirectory 'release.json'
$keyStorePath = Join-Path $signingDirectory 'campuslab-release.p12'
$jdkPath = $env:JAVA_HOME
if (-not $jdkPath -or -not (Test-Path -LiteralPath (Join-Path $jdkPath 'bin/java.exe'))) {
  $jdkPath = Join-Path $env:ProgramFiles 'Android/Android Studio/jbr'
}
if (-not (Test-Path -LiteralPath (Join-Path $jdkPath 'bin/java.exe'))) {
  throw 'Configura JAVA_HOME con un JDK compatible con Gradle o instala Android Studio.'
}
$sdkPath = $env:ANDROID_HOME
if (-not $sdkPath) { $sdkPath = Join-Path $env:LOCALAPPDATA 'Android/Sdk' }
if (-not (Test-Path -LiteralPath $sdkPath)) { throw 'No se encontró el Android SDK.' }
if (-not (Test-Path -LiteralPath (Join-Path $projectRoot '.env'))) {
  throw 'Copia .env.example a .env y configura la API del equipo antes de compilar.'
}
New-Item -ItemType Directory -Force -Path $signingDirectory,$artifactDirectory | Out-Null
$savedEnvironment = @{}
$environmentNames = @('JAVA_HOME','ANDROID_HOME','ANDROID_SDK_ROOT','CI','NODE_ENV',
  'CAMPUSLAB_SIGNING_PASSWORD','ORG_GRADLE_PROJECT_CAMPUSLAB_RELEASE_STORE_FILE',
  'ORG_GRADLE_PROJECT_CAMPUSLAB_RELEASE_STORE_PASSWORD','ORG_GRADLE_PROJECT_CAMPUSLAB_RELEASE_KEY_ALIAS',
  'ORG_GRADLE_PROJECT_CAMPUSLAB_RELEASE_KEY_PASSWORD')
foreach ($name in $environmentNames) { $savedEnvironment[$name] = [Environment]::GetEnvironmentVariable($name, 'Process') }
Push-Location $projectRoot
try {
  $env:JAVA_HOME = $jdkPath
  $env:ANDROID_HOME = $sdkPath
  $env:ANDROID_SDK_ROOT = $sdkPath
  $env:CI = '1'
  $env:NODE_ENV = 'production'
  if (Test-Path -LiteralPath $signingConfigPath) {
    $signing = Get-Content -LiteralPath $signingConfigPath -Raw | ConvertFrom-Json
    if (-not (Test-Path -LiteralPath $keyStorePath)) { throw 'Falta el archivo de firma. Restaura el respaldo de .signing.' }
  } else {
    if (Test-Path -LiteralPath $keyStorePath) { throw 'Ya hay una firma sin configuración. No se sobrescribirá.' }
    $randomBytes = New-Object byte[] 32
    $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
    $rng.GetBytes($randomBytes)
    $rng.Dispose()
    $signing = [PSCustomObject]@{ alias = 'campuslab'; password = [Convert]::ToBase64String($randomBytes) }
    $env:CAMPUSLAB_SIGNING_PASSWORD = $signing.password
    & (Join-Path $jdkPath 'bin/keytool.exe') -genkeypair -keystore $keyStorePath -storetype PKCS12 `
      -storepass:env CAMPUSLAB_SIGNING_PASSWORD -keypass:env CAMPUSLAB_SIGNING_PASSWORD `
      -alias $signing.alias -keyalg RSA -keysize 2048 -validity 10000 -dname 'CN=CampusLab'
    if ($LASTEXITCODE -ne 0) { throw 'No fue posible generar la firma del APK.' }
    $signing | ConvertTo-Json | Set-Content -LiteralPath $signingConfigPath -Encoding utf8
  }
  $env:ORG_GRADLE_PROJECT_CAMPUSLAB_RELEASE_STORE_FILE = $keyStorePath.Replace('\','/')
  $env:ORG_GRADLE_PROJECT_CAMPUSLAB_RELEASE_STORE_PASSWORD = $signing.password
  $env:ORG_GRADLE_PROJECT_CAMPUSLAB_RELEASE_KEY_ALIAS = $signing.alias
  $env:ORG_GRADLE_PROJECT_CAMPUSLAB_RELEASE_KEY_PASSWORD = $signing.password
  & npx.cmd expo prebuild --platform android --no-install
  if ($LASTEXITCODE -ne 0) { throw 'Expo Prebuild no terminó correctamente.' }
  Push-Location (Join-Path $projectRoot 'android')
  try {
    $previousErrorPreference = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    & .\gradlew.bat assembleRelease --console=plain --no-daemon --max-workers=4 `
      "-PreactNativeArchitectures=$Architectures" '-Dorg.gradle.jvmargs=-Xmx4096m -XX:MaxMetaspaceSize=1024m' `
      2>&1 | Tee-Object -FilePath (Join-Path $artifactDirectory 'build-apk.log')
    $gradleExitCode = $LASTEXITCODE
    $ErrorActionPreference = $previousErrorPreference
    if ($gradleExitCode -ne 0) { throw 'Gradle no pudo compilar el APK release.' }
  } finally { Pop-Location }
  $apk = Join-Path $projectRoot 'android/app/build/outputs/apk/release/app-release.apk'
  if (-not (Test-Path -LiteralPath $apk)) { throw 'Gradle no generó app-release.apk.' }
  $destination = Join-Path $artifactDirectory 'CampusLab-1.0.0.apk'
  Copy-Item -LiteralPath $apk -Destination $destination -Force
  $apkStream = [IO.File]::OpenRead($destination)
  $hasher = [Security.Cryptography.SHA256]::Create()
  try {
    $checksum = [BitConverter]::ToString($hasher.ComputeHash($apkStream)).Replace('-','').ToLowerInvariant()
    Write-Output "SHA256: $checksum"
  } finally { $apkStream.Dispose(); $hasher.Dispose() }
  Write-Output "APK listo: $destination"
} finally {
  Pop-Location
  foreach ($name in $environmentNames) { [Environment]::SetEnvironmentVariable($name, $savedEnvironment[$name], 'Process') }
}
