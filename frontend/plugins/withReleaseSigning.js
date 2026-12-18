const { withAppBuildGradle } = require('expo/config-plugins');

// Firma release para builds LOCALES (gradlew assembleRelease / bundleRelease).
//
// La carpeta android/ se genera con `expo prebuild`, así que la firma se inyecta
// aquí. Los datos de la keystore NO van en el repo: se leen de propiedades de
// Gradle, que puedes poner en tu gradle.properties de usuario
// (Windows: C:\Users\<tú>\.gradle\gradle.properties):
//
//   CAMERA_RELEASE_STORE_FILE=D:/claves/camera-app-release.jks
//   CAMERA_RELEASE_STORE_PASSWORD=...
//   CAMERA_RELEASE_KEY_ALIAS=camera-app
//   CAMERA_RELEASE_KEY_PASSWORD=...
//
// Si esas propiedades no existen, el build release sigue firmándose con la
// clave debug (sirve para probar, pero Play Store la rechaza).
// Las builds de EAS ignoran esto: EAS aplica su propia firma.

const MARKER = '// [withReleaseSigning]';

const SIGNING_CONFIG = `
        ${MARKER} release signing from Gradle properties
        release {
            if (project.hasProperty('CAMERA_RELEASE_STORE_FILE')) {
                storeFile file(project.property('CAMERA_RELEASE_STORE_FILE'))
                storePassword project.property('CAMERA_RELEASE_STORE_PASSWORD')
                keyAlias project.property('CAMERA_RELEASE_KEY_ALIAS')
                keyPassword project.property('CAMERA_RELEASE_KEY_PASSWORD')
            }
        }`;

const RELEASE_SIGNING_LINE =
  "signingConfig project.hasProperty('CAMERA_RELEASE_STORE_FILE') ? signingConfigs.release : signingConfigs.debug";

function applyReleaseSigning(contents) {
  if (contents.includes(MARKER)) return contents;

  const withConfig = contents.replace(
    /signingConfigs\s*\{/,
    (match) => `${match}${SIGNING_CONFIG}`
  );
  if (withConfig === contents) {
    throw new Error('[withReleaseSigning] signingConfigs block not found in app/build.gradle');
  }

  const withBuildType = withConfig.replace(
    /(buildTypes\s*\{[\s\S]*?release\s*\{[\s\S]*?)signingConfig\s+signingConfigs\.debug/,
    (_match, before) => `${before}${RELEASE_SIGNING_LINE}`
  );
  if (withBuildType === withConfig) {
    throw new Error('[withReleaseSigning] release buildType signingConfig not found in app/build.gradle');
  }
  return withBuildType;
}

function withReleaseSigning(config) {
  return withAppBuildGradle(config, (gradleConfig) => {
    if (gradleConfig.modResults.language === 'groovy') {
      gradleConfig.modResults.contents = applyReleaseSigning(
        gradleConfig.modResults.contents
      );
    }
    return gradleConfig;
  });
}

module.exports = withReleaseSigning;
module.exports.applyReleaseSigning = applyReleaseSigning;
