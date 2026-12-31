/* global __dirname, test */

/**
 * Draws the icons and launch images in `assets`. Run it with `npm run icons`. It runs inside Jest
 * because Skia is set up there to draw without a device.
 */
const fs = require('fs');
const path = require('path');

const { drawOffscreen } = require('@/nail-art/testing/drawOffscreen');

const { AppIcon, CoatMark, ICON_SIZE, PALETTES } = require('./AppIcon');

const ASSETS = path.join(__dirname, '../../assets');
const { light, dark, tinted } = PALETTES;

const ICONS = {
  'icon.png': <AppIcon {...light} />,
  'icon-dark.png': <AppIcon {...dark} />,
  'icon-tinted.png': <AppIcon {...tinted} />,
};
const LAUNCH_IMAGES = {
  'launch.png': <CoatMark {...light} />,
  'launch-dark.png': <CoatMark {...dark} />,
};

/** Drops the alpha channel, which the App Store does not accept in an icon. */
function withoutAlpha(png) {
  const { CanvasKit } = globalThis;
  const image = CanvasKit.MakeImageFromEncoded(png);
  const info = {
    width: image.width(),
    height: image.height(),
    colorType: CanvasKit.ColorType.RGBA_8888,
    colorSpace: CanvasKit.ColorSpace.SRGB,
  };
  const pixels = image.readPixels(0, 0, { ...info, alphaType: CanvasKit.AlphaType.Unpremul });
  const opaque = { ...info, alphaType: CanvasKit.AlphaType.Opaque };
  return CanvasKit.MakeImage(opaque, pixels, info.width * 4).encodeToBytes();
}

async function draw(element) {
  const drawing = await drawOffscreen(element, { width: ICON_SIZE, height: ICON_SIZE });
  return drawing.png();
}

test.each(Object.entries(ICONS))('%s', async (name, element) => {
  fs.writeFileSync(path.join(ASSETS, name), withoutAlpha(await draw(element)));
});

test.each(Object.entries(LAUNCH_IMAGES))('%s', async (name, element) => {
  fs.writeFileSync(path.join(ASSETS, name), await draw(element));
});
