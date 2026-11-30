# CampusLab Mobile

Proyecto C · equipo-c2 · IDGS, Universidad Tecnológica El Retoño.

## Avance del 30 de noviembre de 2026

Módulo Auth y vistas de usuario: Login, Registro con matrícula, laboratorio y disponibilidad de PCs (C1), asignación por materia y horas (C2), sesión propia y liberación con reporte de falla opcional (C3). Las pantallas siguen el diseño CampusLab aprobado. Los datos se obtienen de la API del docente.

El panel administrativo C4 ya está implementado: registro de computadoras y periféricos, monitor de asignaciones activas con liberación forzada, y gestión de usuarios y roles. Se conservan las vistas de alumno C1, C2 y C3. El menú muestra las secciones administrativas solo a ADMIN y las rutas muestran acceso restringido a USER.

El monitor se actualiza automáticamente cada 30 segundos y permite actualización manual. Antes de una acción administrativa se revalida la cuenta con `/api/auth/me`; un 403 también sincroniza sus permisos. El administrador no puede modificar su propio rol. Las operaciones muestran validación, carga, errores del servidor y confirmación antes de liberar equipos o guardar cambios de rol.

Rutas administrativas: `/admin/computadoras`, `/admin/perifericos`, `/admin/asignaciones` y `/admin/usuarios`.

## API y seguridad

API: https://proyecto-idgs9-v1.onrender.com
Documentación: https://proyecto-idgs9-v1.onrender.com/api/docs/

Copiar `.env.example` a `.env` y completar el token de equipo entregado por el profesor. El `.env` local ya está configurado en la computadora de trabajo y está excluido de Git. No se guardan contraseñas en archivos fuente. El token de aplicación de Vite/Expo es visible en el cliente compilado, según el contrato de la clase; no es una clave de servidor.

Cada petición incluye `x-api-token`; las solicitudes protegidas agregan `Authorization: Bearer <JWT de usuario>`. El registro siempre crea un USER. Ante 401 se borra la sesión y vuelve el Login; ante 403 se muestra una alerta de acceso restringido. Un fallo temporal de red al restaurar el acceso permite reintentar sin perder el token. Se valida la sesión con `/api/auth/me`.

## Flujo de prueba

1. Iniciar sesión con las credenciales que entregó el profesor (no se publican en el repositorio).
2. Seleccionar Lab-A, Lab-B o Redes y revisar las estaciones y sus estados.
3. Seleccionar una PC disponible; indicar materia y entre 0.5 y 12 horas.
4. Revisar Mi sesión activa y liberar el equipo al terminar. Si se marca una falla, describirla con al menos 5 caracteres.
5. Cerrar sesión y comprobar que no sea posible acceder a las vistas protegidas.

Las pruebas contra la API generan registros reales de asignación. Usar una PC disponible y liberarla después. No liberar sesiones de otras personas. `npm test` usa respuestas simuladas y no modifica la API.

## Organización y GitFlow

`src/components`, `src/context`, `src/services`, `src/config` y `src/utils` separan presentación, estado y HTTP. Se usan formularios controlados, indicadores de carga, validación y bloqueo de doble envío.

Rama de este avance: `feature/admin-roles`, que conserva el módulo Auth del avance anterior. Integración mediante Pull Request hacia `develop`; `main` se reserva para la versión final. Ver `docs/GITFLOW.md`.

## Ejecutar en Windows y Expo Go

```powershell
npm install
npx expo start
```

Abrir Expo Go en el celular y escanear el QR que imprime Metro. Usar la misma red Wi-Fi. El proyecto utiliza Expo SDK 58; Expo Go debe ser compatible con ese SDK. Si la red local impide conectar, revisar la conectividad antes de cambiar el código. Tras modificar `.env`, reiniciar Metro con `npx expo start --clear`.

Aplicación nativa con View, TextInput, Pressable, FlatList, Modal, ActivityIndicator y Switch. Expo Router utiliza Stack de React Navigation y protege el grupo de pantallas del usuario. JWT en expo-secure-store en Android/iOS; localStorage se utiliza únicamente en la previsualización web.

```powershell
npm test
npm run typecheck
npm run lint
npx expo export --platform android --output-dir dist-check
```

La exportación verifica el bundle Android, pero no genera un APK. La instalación y prueba en un dispositivo físico se realizan con Expo Go. Para revisar visualmente desde computadora puede usarse `npm run web`; esa vista previa no sustituye la prueba nativa.

## Entrega final posterior

El PDF pide compilar el APK localmente: `npx expo prebuild --platform android` y Gradle `assembleRelease`, con JDK/Android SDK configurados. Esa compilación corresponde a la entrega final. No se ha generado un APK en este avance.

## Verificación del panel ADMIN

- `npm test`: 17 pruebas por repositorio; cubren validación, payloads, permisos, autorrestricción de rol y manejo HTTP 401/403/409.
- Pruebas contra la API: USER bloqueado para consultar usuarios, registrar equipos y cambiar roles; JWT inválido devuelve 401; cambio de rol aplicado y token anterior sin permisos tras bajar a USER.
- Las interfaces Web y Expo para navegador bloquean rutas ADMIN para USER. Se probaron las liberaciones forzadas con sesiones temporales de una cuenta de validación y el retorno al Login ante una sesión inválida.
- No se añadieron computadoras ni periféricos de prueba a la API. Los formularios se probaron con validaciones y conflictos reales de inventario/serie duplicados. La cuenta temporal y sus sesiones se restauraron al terminar.

La validación móvil visual y funcional se realizó en Expo para navegador y se exportó el bundle Android. Falta comprobar la app en un dispositivo físico con Expo Go. La exportación no genera un APK.
