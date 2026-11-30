module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: [
    [
      'module-resolver',
      {
        root: ['./src'],
        alias: {
          '@configs': './src/configs',
          '@core': './src/core',
          '@features': './src/features',
        },
      },
    ],
  ],
};
