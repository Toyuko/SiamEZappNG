const fs = require('fs');
const { EventEmitter } = require('events');
const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

// Windows + Gradle: ephemeral android/.cxx and android/.gradle dirs are created and
// deleted while Metro walks the tree. Node's fs.watch throws sync ENOENT and kills
// the process. Swallow that race; Metro's ignore list alone is not enough.
const originalWatch = fs.watch.bind(fs);
fs.watch = (filename, options, listener) => {
  let opts = options;
  let cb = listener;
  if (typeof options === 'function') {
    cb = options;
    opts = undefined;
  }
  try {
    return opts === undefined ? originalWatch(filename, cb) : originalWatch(filename, opts, cb);
  } catch (error) {
    if (error && (error.code === 'ENOENT' || error.code === 'EPERM')) {
      const stub = new EventEmitter();
      stub.close = () => {};
      stub.ref = () => {};
      stub.unref = () => {};
      return stub;
    }
    throw error;
  }
};

const config = getDefaultConfig(__dirname);

// Metro converts Windows paths to POSIX (/) before matching ignore patterns.
// Scope the native ignore to this app's generated android/ tree. A bare
// `/android/` match also hides library sources such as
// react-native-screens/.../header/android/StackHeaderSubview.android.tsx.
const projectRoot = __dirname.replace(/\\/g, '/').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const nativeNoise = new RegExp(
  `(?:${projectRoot}/android/)|(?:/\\.gradle/)|(?:/\\.cxx/)`
);
const existing = config.resolver.blockList;
config.resolver.blockList =
  existing instanceof RegExp
    ? new RegExp(`(?:${existing.source})|(?:${nativeNoise.source})`)
    : nativeNoise;

module.exports = withNativeWind(config, { input: './global.css' });
