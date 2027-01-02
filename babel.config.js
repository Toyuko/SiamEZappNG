module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      // babel-preset-expo transforms `import.meta` by default since SDK 56 (`transformImportMeta`
      // defaults to true), which the web bundle needs for ESM deps such as zustand/middleware.
      'babel-preset-expo',
      'nativewind/babel',
    ],
    plugins: ['react-native-reanimated/plugin'],
  };
};
