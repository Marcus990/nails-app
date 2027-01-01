const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const prettierConfig = require('eslint-config-prettier');

/** Server code reads secrets, so nothing that ends up in the app may import it. */
const SERVER_ONLY = ['**/drawing-service/server', '**/drawing-service/server/**'];
const FRAMEWORKS = ['react', 'react-native', 'react-native-*', '@shopify/*', 'expo*'];

const restrictImports = (patterns) => ({
  'no-restricted-imports': ['error', { patterns }],
});

// Where several blocks match a file, the last one decides the whole rule.
module.exports = defineConfig([
  expoConfig,
  prettierConfig,
  { ignores: ['dist/*', 'coverage/*', '.expo/*'] },
  {
    files: ['src/**'],
    ignores: ['src/app/api/**', 'src/drawing-service/server/**'],
    rules: restrictImports(SERVER_ONLY),
  },
  {
    files: ['src/domain/**', 'src/nail-art/geometry/**', 'src/photo-analysis/core/**'],
    rules: restrictImports([...FRAMEWORKS, ...SERVER_ONLY]),
  },
]);
