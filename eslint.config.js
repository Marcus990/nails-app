const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const prettierConfig = require('eslint-config-prettier');

module.exports = defineConfig([
  expoConfig,
  prettierConfig,
  { ignores: ['dist/*', 'coverage/*', '.expo/*'] },
  {
    files: ['src/domain/**', 'src/nail-art/geometry/**', 'src/photo-analysis/core/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: ['react', 'react-native', 'react-native-*', '@shopify/*', 'expo*'] },
      ],
    },
  },
]);
