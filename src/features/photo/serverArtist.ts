import { ImageFormat, Skia, type SkImage } from '@shopify/react-native-skia';

import {
  artistNamed,
  CHECKING_PATH,
  DRAWING_PATH,
  FINDING_PATH,
  MAX_PHOTO_SIDE,
  type ArtistName,
  type CheckingRequest,
  type DrawingRequest,
  type FindingRequest,
  type NailPicture,
  type Picture,
} from '@/drawing-service';
import { isRecord } from '@/domain/guards';
import { parseNailDrawing, type NailFrame, type PreparedPhoto } from '@/photo-analysis';

import { drawDrawnNail } from './drawnNail';
import { drawNailCutout } from './nailCutout';
import type { PhotoArtist } from './photoArtist';
import { drawSmallPhoto } from './smallPhoto';

const JPEG_QUALITY = 90;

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

const toPicture = (image: SkImage): Picture => ({
  image: image.encodeToBase64(ImageFormat.JPEG, JPEG_QUALITY),
  width: image.width(),
  height: image.height(),
});

async function post(
  path: string,
  request: DrawingRequest | CheckingRequest | FindingRequest,
  signal: AbortSignal,
): Promise<unknown> {
  const response = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
    signal,
  });
  if (!response.ok) throw new Error(`The drawing service answered ${response.status}`);
  return response.json();
}

/** The nails beside how they were drawn. Undefined when the answer is no drawing of all of them. */
function compareNails(
  answer: unknown,
  nails: readonly NailPicture[],
): Pick<CheckingRequest, 'nails' | 'drawing'> | undefined {
  const drawing = parseNailDrawing(answer);
  if (!drawing || !isRecord(answer)) return undefined;
  const compared = nails.flatMap((nail) => {
    const drawn = drawing.nails.find(({ finger }) => finger === nail.finger);
    if (!drawn) return [];
    return [{ ...nail, drawn: toPicture(drawDrawnNail(Skia, drawn, drawing.colors, nail)).image }];
  });
  return compared.length === nails.length ? { nails: compared, drawing: answer } : undefined;
}

/**
 * Lets the artist look at its own drawing and correct it. Any model now and then draws something
 * that looks wrong. Without a usable correction the first drawing stands.
 */
async function correct(
  answer: unknown,
  { level, nails }: DrawingRequest,
  signal: AbortSignal,
): Promise<unknown> {
  const comparison = compareNails(answer, nails);
  if (!comparison) return answer;
  const corrected = await post(CHECKING_PATH, { level, ...comparison }, signal).catch(
    () => undefined,
  );
  return parseNailDrawing(corrected) ? corrected : answer;
}

/** What each company may do with the pictures, by its terms. Check them before changing this. */
const photoUses: Record<ArtistName, string> = {
  gemini:
    'When you choose a photo, all of it is sent to Google, whose AI finds the nails and redraws them. Google may keep it to improve its products, and people there may see it. Choose one without faces or anything private.',
  claude:
    'When you choose a photo, all of it is sent to Anthropic, whose AI finds the nails and redraws them. Anthropic may keep it for about a month to check for misuse. Choose one without faces or anything private.',
  'claude-code':
    'This is a test version. When you choose a photo, all of it is sent to Anthropic through Claude Code on the computer that runs this app, and its AI finds the nails and redraws them. The privacy settings of that Claude account apply. Choose one without faces or anything private.',
};

/** Asks the drawing service, which passes the pictures on to the company of this name. */
export const createServerArtist = (name: ArtistName): PhotoArtist => ({
  photoUse: photoUses[name],

  async findNails(photo, signal) {
    const small = await withImage(photo, (image) =>
      toPicture(drawSmallPhoto(Skia, image, MAX_PHOTO_SIDE)),
    );
    return post(FINDING_PATH, { photo: small }, signal);
  },

  async redraw({ photo, frames, level }, signal) {
    // The analysis on the phone explains this to the user, so there is nothing to ask for.
    if (!frames.every(isInPhoto)) throw new Error('A nail is outside the photo');
    const nails = await withImage(photo, (image) =>
      frames.map((frame) => ({
        finger: frame.finger,
        ...toPicture(drawNailCutout(Skia, image, frame)),
      })),
    );
    const request = { level, nails };
    return correct(await post(DRAWING_PATH, request, signal), request, signal);
  },
});

/** Off unless the developer turns it on, because it sends pictures away and needs an account. */
const configuredName = artistNamed(process.env.EXPO_PUBLIC_AI_DRAWING);
export const configuredArtist = configuredName && createServerArtist(configuredName);
