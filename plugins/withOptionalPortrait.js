// Marks android.hardware.screen.portrait as optional so Google Play doesn't
// restrict installs on devices without a portrait screen (tablets, Chromebooks,
// Android XR). `orientation: "portrait"` would otherwise imply it as required.
const { withAndroidManifest } = require('expo/config-plugins');

const FEATURE = 'android.hardware.screen.portrait';

module.exports = function withOptionalPortrait(config) {
  return withAndroidManifest(config, (cfg) => {
    const manifest = cfg.modResults.manifest;
    manifest['uses-feature'] = (manifest['uses-feature'] || []).filter(
      (f) => f.$['android:name'] !== FEATURE
    );
    manifest['uses-feature'].push({
      $: { 'android:name': FEATURE, 'android:required': 'false' },
    });
    return cfg;
  });
};
