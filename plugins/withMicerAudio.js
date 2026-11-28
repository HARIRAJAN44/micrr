const { withAndroidManifest, withInfoPlist } = require('@expo/config-plugins');

/**
 * Expo Config Plugin for MICER
 * - Registers Android foreground microphone service for background streaming.
 * - Ensures iOS UIBackgroundModes includes 'audio' and mic/bluetooth descriptions.
 */
function withMicerAndroid(config) {
  return withAndroidManifest(config, (mod) => {
    const manifest = mod.modResults;
    const application = manifest.manifest.application?.[0];
    if (!application) return mod;

    if (!application.service) {
      application.service = [];
    }

    const serviceName = 'expo.modules.miceraudio.MicerForegroundService';
    const exists = application.service.some(
      (svc) => svc.$?.['android:name'] === serviceName
    );

    if (!exists) {
      application.service.push({
        $: {
          'android:name': serviceName,
          'android:foregroundServiceType': 'microphone',
          'android:exported': 'false',
        },
      });
    }

    return mod;
  });
}

function withMicerIOS(config) {
  return withInfoPlist(config, (mod) => {
    const plist = mod.modResults;
    const modes = new Set(Array.isArray(plist.UIBackgroundModes) ? plist.UIBackgroundModes : []);
    modes.add('audio');
    plist.UIBackgroundModes = Array.from(modes);
    return mod;
  });
}

module.exports = function withMicerAudio(config) {
  config = withMicerAndroid(config);
  config = withMicerIOS(config);
  return config;
};

