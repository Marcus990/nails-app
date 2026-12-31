const base = require('../../jest.config');

/** Runs the drawing script, which the normal test run leaves alone. */
/** @type {import('jest').Config} */
module.exports = {
  ...base,
  rootDir: '../..',
  testMatch: ['<rootDir>/scripts/app-icon/render.js'],
};
