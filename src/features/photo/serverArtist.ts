import { ImageFormat, Skia } from '@shopify/react-native-skia';

import { artistNamed, DRAWING_PATH, type ArtistName, type DrawingRequest } from '@/drawing-service';
import type { NailFrame, PreparedPhoto } from '@/photo-analysis';

import { drawNailCutout } from './nailCutout';
import type { PhotoArtist } from './photoArtist';

const JPEG_QUALITY = 90;

const isInPhoto = ({ center: { x, y } }: NailFrame) => x >= 0 && x <= 1 && y >= 0 && y <= 1;

/** The marked nails as pictures to send. The rest of the photo stays on the phone. */
async function cutOut(
  photo: PreparedPhoto,
  frames: readonly NailFrame[],
): Promise<DrawingRequest['nails']> {
  const image = Skia.Image.MakeImageFromEncoded(await Skia.Data.fromURI(photo.uri));
  if (!image) throw new Error('Could not read the photo');
  try {
    return frames.map((frame) => {
      const cutout = drawNailCutout(Skia, image, frame);
      return {
        finger: frame.finger,
        image: cutout.encodeToBase64(ImageFormat.JPEG, JPEG_QUALITY),
        width: cutout.width(),
        height: cutout.height(),
      };
    });
  } finally {
    image.dispose();
  }
}

/** What each company may do with the pictures, by its terms. Check them before changing this. */
const photoUses: Record<ArtistName, string> = {
  gemini:
    'The nails you mark are cut out of the photo and sent to Google, whose AI redraws them. Google may keep them to improve its products, and people there may see them. The rest of the photo stays on your phone.',
  claude:
    'The nails you mark are cut out of the photo and sent to Anthropic, whose AI redraws them. Anthropic may keep them for about a month to check for misuse. The rest of the photo stays on your phone.',
};

/** Asks the drawing service, which passes the nails on to the company of this name. */
export const createServerArtist = (name: ArtistName): PhotoArtist => ({
  photoUse: photoUses[name],

  async redraw({ photo, frames }, signal) {
    // The analysis on the phone explains this to the user, so there is nothing to ask for.
    if (!frames.every(isInPhoto)) throw new Error('A nail is outside the photo');
    const request: DrawingRequest = { nails: await cutOut(photo, frames) };
    const response = await fetch(DRAWING_PATH, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
      signal,
    });
    if (!response.ok) throw new Error(`The drawing service answered ${response.status}`);
    return response.json();
  },
});

/** Off unless the developer turns it on, because it sends pictures away and needs an account. */
const configuredName = artistNamed(process.env.EXPO_PUBLIC_AI_DRAWING);
export const configuredArtist = configuredName && createServerArtist(configuredName);
