import { Skia, type SkImage } from '@shopify/react-native-skia';

import {
  artistNamed,
  FINDING_PATH,
  MAX_PHOTO_SIDE,
  type ArtistName,
  type FindingRequest,
} from '@/drawing-service';
import type { NailFrame, PreparedPhoto } from '@/photo-analysis';

import { drawNailCutout } from './nailCutout';
import type { PhotoArtist, PhotoUse } from './photoArtist';
import { redrawNails } from './redrawNails';
import { toPicture } from './toPicture';
import { drawSmallPhoto } from './smallPhoto';

const isInPhoto = ({ center: { x, y } }: NailFrame) => x >= 0 && x <= 1 && y >= 0 && y <= 1;

/** Opens a photo only for as long as `read` needs it, because it takes a lot of memory. */
async function withImage<T>(photo: PreparedPhoto, read: (image: SkImage) => T): Promise<T> {
  const image = Skia.Image.MakeImageFromEncoded(await Skia.Data.fromURI(photo.uri));
  if (!image) throw new Error('Could not read the photo');
  try {
    return read(image);
  } finally {
    image.dispose();
  }
}

async function post(path: string, request: object, signal: AbortSignal): Promise<unknown> {
  const response = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
    signal,
  });
  if (!response.ok) throw new Error(`The drawing service answered ${response.status}`);
  return response.json();
}

/** What each company may do with the pictures, by its terms. Check them before changing this. */
const photoUses: Record<ArtistName, PhotoUse> = {
  gemini: {
    summary: 'Your photo goes to Google’s AI, and Google may keep it. Leave out faces.',
    detail:
      'When you choose a photo, all of it is sent to Google, whose AI finds the nails and redraws them. Google may keep it to improve its products, and people there may see it. Choose one without faces or anything private.',
  },
  claude: {
    summary: 'Your photo goes to Anthropic’s AI. Leave out faces.',
    detail:
      'When you choose a photo, all of it is sent to Anthropic, whose AI finds the nails and redraws them. Anthropic may keep it for about a month to check for misuse. Choose one without faces or anything private.',
  },
  'claude-code': {
    summary: 'Your photo goes to Anthropic’s AI. Leave out faces.',
    detail:
      'This is a test version. When you choose a photo, all of it is sent to Anthropic through Claude Code on the computer that runs this app, and its AI finds the nails and redraws them. The privacy settings of that Claude account apply. Choose one without faces or anything private.',
  },
};

/** Asks the drawing service, which passes the pictures on to the company of this name. */
export const createServerArtist = (name: ArtistName): PhotoArtist => ({
  photoUse: photoUses[name],

  async findNails(photo, signal) {
    const small = await withImage(photo, (image) =>
      toPicture(drawSmallPhoto(Skia, image, MAX_PHOTO_SIDE)),
    );
    const request: FindingRequest = { photo: small };
    return post(FINDING_PATH, request, signal);
  },

  async redraw({ photo, frames, level, onProgress }, signal) {
    // The analysis on the phone explains this to the user, so there is nothing to ask for.
    if (!frames.every(isInPhoto)) throw new Error('A nail is outside the photo');
    const nails = await withImage(photo, (image) =>
      frames.map((frame) => ({
        finger: frame.finger,
        ...toPicture(drawNailCutout(Skia, image, frame)),
      })),
    );
    return redrawNails((path, request) => post(path, request, signal), {
      level,
      nails,
      onProgress,
    });
  },
});

/** Off unless the developer turns it on, because it sends pictures away and needs an account. */
const configuredName = artistNamed(process.env.EXPO_PUBLIC_AI_DRAWING);
export const configuredArtist = configuredName && createServerArtist(configuredName);
