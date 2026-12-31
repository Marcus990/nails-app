import { drawAsImage, Skia } from '@shopify/react-native-skia';

import type { Guide } from '@/domain/types';

import { loadShareFonts } from './shareFonts';
import { ShareImage } from './ShareImage';
import { SHARE_IMAGE_SIZE } from './shareImageLayout';
import { shareImageText } from './shareImageText';

/** Draws the picture of a set and returns it as a PNG file. */
export async function drawShareImage(guide: Guide): Promise<Uint8Array> {
  const text = shareImageText(Skia, await loadShareFonts(), guide);
  const image = await drawAsImage(<ShareImage guide={guide} text={text} />, SHARE_IMAGE_SIZE);
  if (!image) throw new Error('Could not draw the picture');
  return image.encodeToBytes();
}
