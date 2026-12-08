const { withDangerousMod } = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

/**
 * Prevents Android R8 resource shrinking (shrinkResources=true) from stripping
 * custom notification .wav files in res/raw/, which expo-notifications looks up
 * dynamically via Resources.getIdentifier().
 */
module.exports = function withKeepRawSounds(config) {
  return withDangerousMod(config, [
    'android',
    async (modConfig) => {
      const rawDir = path.join(
        modConfig.modRequest.platformProjectRoot,
        'app/src/main/res/raw'
      );
      fs.mkdirSync(rawDir, { recursive: true });
      const keepXml = `<?xml version="1.0" encoding="utf-8"?>\n<resources xmlns:tools="http://schemas.android.com/tools"\n    tools:keep="@raw/*" />\n`;
      fs.writeFileSync(path.join(rawDir, 'keep.xml'), keepXml, 'utf8');
      return modConfig;
    },
  ]);
};

