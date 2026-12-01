const { withAppBuildGradle, withGradleProperties } = require('expo/config-plugins');

// La personalización vive aquí: android/ se regenera con Expo Prebuild.
module.exports = function withLocalReleaseSigning(config) {
  config = withGradleProperties(config, (mod) => {
    const key = 'expo.android.cmakeObjectPathMax';
    const property = mod.modResults.find((item) => item.type === 'property' && item.key === key);
    if (property) property.value = '250';
    else mod.modResults.push({ type: 'property', key, value: '250' });
    return mod;
  });
  return withAppBuildGradle(config, (mod) => {
    if (mod.modResults.language !== 'groovy') {
      throw new Error('La firma local requiere el build.gradle Groovy de Expo.');
    }
    let contents = mod.modResults.contents;
    if (!contents.includes('// CampusLab local release signing')) {
      if (!contents.includes('signingConfigs {')) {
        throw new Error('No se encontró signingConfigs en la plantilla Android.');
      }
      contents = contents.replace('signingConfigs {', `signingConfigs {
        // CampusLab local release signing
        release {
            if (project.findProperty('CAMPUSLAB_RELEASE_STORE_FILE')) {
                storeFile file(project.property('CAMPUSLAB_RELEASE_STORE_FILE'))
                storeType 'PKCS12'
                storePassword project.property('CAMPUSLAB_RELEASE_STORE_PASSWORD')
                keyAlias project.property('CAMPUSLAB_RELEASE_KEY_ALIAS')
                keyPassword project.property('CAMPUSLAB_RELEASE_KEY_PASSWORD')
            }
        }`);
    }
    const releaseSigning = /(buildTypes\s*\{[\s\S]*?release\s*\{[\s\S]*?)signingConfig signingConfigs\.debug/;
    if (releaseSigning.test(contents)) {
      contents = contents.replace(releaseSigning, '$1signingConfig signingConfigs.release');
    } else if (!/release\s*\{[\s\S]*?signingConfig signingConfigs\.release/.test(contents)) {
      throw new Error('No se encontró la configuración release de la plantilla Android.');
    }
    mod.modResults.contents = contents;
    return mod;
  });
};
