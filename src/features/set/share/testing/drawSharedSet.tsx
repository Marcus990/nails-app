import type { Guide } from '@/domain/types';
import { drawOffscreen, offscreenSkia } from '@/nail-art/testing/drawOffscreen';

import { SHARE_FONT_FAMILY } from '../shareFonts';
import { ShareImage } from '../ShareImage';
import { SHARE_IMAGE_SIZE } from '../shareImageLayout';
import { shareImageText } from '../shareImageText';

// Typed by hand, as the app itself is compiled without the types of Node.
const { readFileSync } = jest.requireActual<{ readFileSync: (path: string) => Uint8Array }>('fs');

const FONT_FILES = ['Figtree-SemiBold.ttf', 'Figtree-ExtraBold.ttf'];

/** Draws the picture with the real fonts of the app, read from disk. */
export async function drawSharedSet(guide: Guide) {
  const skia = await offscreenSkia();
  const fonts = skia.TypefaceFontProvider.Make();
  FONT_FILES.forEach((name) => {
    const bytes = new Uint8Array(readFileSync(`assets/fonts/${name}`));
    const typeface = skia.Typeface.MakeFreeTypeFaceFromData(skia.Data.fromBytes(bytes));
    if (!typeface) throw new Error(`Cannot read ${name}`);
    fonts.registerFont(typeface, SHARE_FONT_FAMILY);
  });
  const text = shareImageText(skia, fonts, guide);
  return {
    text,
    drawing: await drawOffscreen(<ShareImage guide={guide} text={text} />, SHARE_IMAGE_SIZE),
  };
}
