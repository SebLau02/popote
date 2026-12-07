const { withAppBuildGradle } = require('expo/config-plugins');

// Signe l'APK de release avec la clé personnelle, décrite dans ~/.gradle/gradle.properties
// (POPOTE_KEYSTORE_FILE, POPOTE_KEY_ALIAS, POPOTE_STORE_PASSWORD, POPOTE_KEY_PASSWORD).
// https://docs.expo.dev/guides/local-app-production/
const RELEASE = `
        release {
            if (project.hasProperty('POPOTE_KEYSTORE_FILE')) {
                storeFile file(POPOTE_KEYSTORE_FILE)
                storePassword POPOTE_STORE_PASSWORD
                keyAlias POPOTE_KEY_ALIAS
                keyPassword POPOTE_KEY_PASSWORD
            }
        }`;

function sign(gradle) {
  if (gradle.includes('POPOTE_KEYSTORE_FILE')) return gradle;
  const withConfig = gradle.replace(/signingConfigs\s*\{/, (match) => match + RELEASE);
  const signed = withConfig.replace(
    /(buildTypes\s*\{[\s\S]*?\brelease\s*\{[\s\S]*?signingConfig\s+signingConfigs\.)debug/,
    '$1release',
  );
  if (withConfig === gradle || signed === withConfig) {
    throw new Error('Modèle build.gradle inattendu : signature de release non configurée.');
  }
  return signed;
}

module.exports = (config) =>
  withAppBuildGradle(config, (mod) => {
    mod.modResults.contents = sign(mod.modResults.contents);
    return mod;
  });
