# Build release (APK / AAB) sin Metro

Una build release lleva el JavaScript dentro del APK/AAB: se instala y funciona sola,
sin PC, sin Metro y sin el backend local.

- **APK**: para instalar directo en el teléfono o compartirlo.
- **AAB**: lo que pide Google Play Store para publicar.

Todos los comandos se corren desde la carpeta `frontend`.

## Arquitecturas

Las builds release (`build:apk`, `build:aab`, `android:apk`, `android:aab`) son universales
para teléfonos: incluyen **armeabi-v7a** (32 bits, equipos viejos o baratos) y **arm64-v8a**
(64 bits, casi todos los actuales). Android mínimo: 7.0. Solo la build de desarrollo usa
arm64-v8a, para compilar más rápido.

Si a alguien no le instala el APK:
- Debe permitir "instalar apps de origen desconocido" para la app con la que abrió el APK
  (WhatsApp, Drive, Archivos…).
- Si Play Protect avisa, tocar "Instalar de todos modos".
- Si ya tenía una versión firmada con otra clave, desinstalarla primero.

## Opción 1: EAS en la nube (recomendada)

No necesitas Android Studio. EAS crea y guarda la clave de firma por ti
(la primera vez te pregunta "Generate a new Android Keystore?" → responde **Yes**).

```bash
npx eas-cli@latest login          # una sola vez, con tu cuenta de expo.dev
npm run build:apk                 # APK release firmada (perfil preview)
npm run build:aab                 # AAB para Play Store (perfil production)
```

Al terminar, EAS te da un enlace para descargar el archivo.

- El `versionCode` lo lleva EAS (`appVersionSource: remote`) y sube solo en cada build
  `production`. Play Store exige que cada AAB tenga un `versionCode` mayor que el anterior.
- La versión visible (`1.0.0`) se cambia en `app.json` → `expo.version`.

### Subir a Play Store

1. Crea la app en [Google Play Console](https://play.google.com/console) (pago único de 25 USD).
2. **La primera subida es manual**: sube el `.aab` en *Pruebas → Prueba interna*.
3. Para las siguientes, crea una cuenta de servicio de Google Cloud con acceso a Play Console,
   descarga su JSON como `frontend/google-service-account.json` (no lo subas a git) y corre
   `npm run submit:android`. Se sube como borrador al track interno.

## Opción 2: build local (sin cuenta de Expo)

Necesitas JDK 17 y el Android SDK (vienen con Android Studio).

### 1. Crear tu keystore (una sola vez)

```bash
keytool -genkeypair -v -storetype JKS -keyalg RSA -keysize 2048 -validity 10000 ^
  -keystore D:\claves\camera-app-release.jks -alias camera-app
```

(En PowerShell cambia `^` por `` ` ``.) Guárdala **fuera del repo** y haz copia de seguridad:
si la pierdes, no puedes publicar actualizaciones de la app con la misma firma.

### 2. Decirle a Gradle dónde está

Agrega esto a `C:\Users\<tu usuario>\.gradle\gradle.properties` (créalo si no existe):

```properties
CAMERA_RELEASE_STORE_FILE=D:/claves/camera-app-release.jks
CAMERA_RELEASE_STORE_PASSWORD=tu_contraseña
CAMERA_RELEASE_KEY_ALIAS=camera-app
CAMERA_RELEASE_KEY_PASSWORD=tu_contraseña
```

El plugin `plugins/withReleaseSigning.js` usa esos datos al generar `android/`.
Si no los encuentra, firma con la clave debug (sirve para probar, Play Store la rechaza).

### 3. Compilar

```bash
npm run android:apk   # → android/app/build/outputs/apk/release/app-release.apk
npm run android:aab   # → android/app/build/outputs/bundle/release/app-release.aab
```

Instalar el APK con el teléfono conectado: `adb install -r android/app/build/outputs/apk/release/app-release.apk`

En builds locales, el `versionCode` sale de `app.json` → `expo.android.versionCode`:
súbelo a mano antes de cada AAB que subas a Play Store.

## Backend

En release la app funciona **sin backend**: si `EXPO_PUBLIC_API_URL` no apunta a un
servidor público, no hace ninguna petición. Todo corre en el teléfono:

- Análisis paranormal y tarjetas de evidencia: `src/services/paranormal/localSpectralAnalyzer.ts`
  (copia del analizador del backend, con los mismos textos de `src/constants/paranormalLore/`).
- Filtros extra y fase espectral según la hora: `fallbackPresets.ts` + el analizador local.
- Ajustes de cámara: se guardan en el teléfono (`src/services/settings/`) y se recuerdan
  al reabrir la app (menos la linterna).

Si cambias textos en `backend/constants/*LoreProfiles.ts`, cópialos también a
`frontend/src/constants/paranormalLore/`.

Si más adelante subes el backend a un hosting, pon su URL **https** (Android bloquea
`http://` en release) en el `env` del perfil de `eas.json`, por ejemplo
`"EXPO_PUBLIC_API_URL": "https://tu-backend.com"`.

## Antes de publicar en Play Store

- Nombre visible de la app: `app.json` → `expo.name` (ahora es `Cámara Fantasma`; el `slug` sigue siendo `camera-app` porque EAS lo usa para identificar el proyecto).
- Ícono y capturas de pantalla para la ficha de la tienda.
- Política de privacidad (Play la pide porque la app usa cámara y micrófono).
- Permisos: la app solo pide cámara, micrófono y (en Android 9 o anterior) almacenamiento.
  Los permisos de leer fotos/videos de la galería están bloqueados porque la app solo guarda,
  y Play Store rechaza apps que los piden sin necesitarlos.
