const expoPreset = require('jest-expo/jest-preset');

/**
 * Lets Jest compile Skia, whose test setup ships as untranspiled modules. Its CommonJS build is
 * left alone: compiling that a second time breaks the exports of its worklets.
 */
const transformIgnorePatterns = expoPreset.transformIgnorePatterns.map((pattern) =>
  pattern.replace('(?!(', '(?!(@shopify/react-native-skia(?!/lib/commonjs)|'),
);

/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  // Skia draws with CanvasKit in tests: https://wcandillon.github.io/react-native-skia/docs/getting-started/installation/#testing-with-jest
  testEnvironment: '@shopify/react-native-skia/jestEnv.js',
  // The Skia environment replaces React Native's, so keep the export conditions that one sets.
  testEnvironmentOptions: { customExportConditions: ['require', 'react-native'] },
  setupFilesAfterEnv: ['@shopify/react-native-skia/jestSetup.js', '<rootDir>/jest.setup.js'],
  transformIgnorePatterns,
  // Reanimated needs its own resolver to load in tests; without it, gestures cannot be rendered.
  resolver: 'react-native-reanimated/jest/resolver.js',
  moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1' },
  collectCoverageFrom: ['src/**/*.{ts,tsx}', '!src/app/**', '!**/*.test.{ts,tsx}'],
};
