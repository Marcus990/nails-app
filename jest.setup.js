/* globals jest */

/**
 * Skia's own stand-in for a canvas is a plain view, without the methods a real canvas has. This one
 * can be asked to redraw, and tests can check that it was through `Canvas.redraw`.
 */
jest.mock('@shopify/react-native-skia/lib/module/mock', () => {
  const { createElement, useImperativeHandle } = require('react');
  const { View } = require('react-native');
  const { Mock } = jest.requireActual('@shopify/react-native-skia/lib/module/mock');

  const redraw = jest.fn();
  function Canvas({ ref, ...props }) {
    useImperativeHandle(ref, () => ({ redraw }), []);
    return createElement(View, props);
  }
  Canvas.redraw = redraw;

  return { Mock: (canvasKit) => ({ ...Mock(canvasKit), Canvas }) };
});

/** Fonts never finish loading in tests, and the app waits for them. */
jest.mock('expo-font', () => ({
  ...jest.requireActual('expo-font'),
  useFonts: jest.fn(() => [true, null]),
}));
