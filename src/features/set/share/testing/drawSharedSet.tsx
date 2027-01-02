import type { Guide } from '@/domain/types';
import { drawOffscreen, offscreenSkia } from '@/nail-art/testing/drawOffscreen';

import { SHARE_FONTS, type ShareFont } from '../shareFonts';
import { ShareImage } from '../ShareImage';
import { SHARE_IMAGE_SIZE } from '../shareImageLayout';
import { shareImageText } from '../shareImageText';

// Typed by hand, as the app itself is compiled without the types of Node.
const { readFileSync } = jest.requireActual<{ readFileSync: (path: string) => Uint8Array }>('fs');

const FONTS = 'node_modules/@expo-google-fonts';
const fontPaths: Record<ShareFont, string> = {
  Gloock_400Regular: `${FONTS}/gloock/400Regular/Gloock_400Regular.ttf`,
  InstrumentSans_600SemiBold: `${FONTS}/instrument-sans/600SemiBold/InstrumentSans_600SemiBold.ttf`,
};

/** Draws the picture with the real fonts of the app, read from disk. */
export async function drawSharedSet(guide: Guide) {
  const skia = await offscreenSkia();
  const fonts = skia.TypefaceFontProvider.Make();
  SHARE_FONTS.forEach((name) => {
    const bytes = new Uint8Array(readFileSync(fontPaths[name]));
    const typeface = skia.Typeface.MakeFreeTypeFaceFromData(skia.Data.fromBytes(bytes));
    if (!typeface) throw new Error(`Cannot read ${name}`);
    fonts.registerFont(typeface, name);
  });
  const text = shareImageText(skia, fonts, guide);
  return {
    text,
    drawing: await drawOffscreen(<ShareImage guide={guide} text={text} />, SHARE_IMAGE_SIZE),
  };
}
