import { arrayOf, isNumber, isString, oneOf, shapeOf, type Guard } from '@/domain/guards';
import { FINGERS, type Finger } from '@/domain/types';

/** Where the app asks. The route files are `drawing+api.ts` and `nails+api.ts` in `src/app/api`. */
export const DRAWING_PATH = '/api/drawing';
export const FINDING_PATH = '/api/nails';

/**
 * The AI models that can find and redraw nails, by the company's name for them. `claude-code` is
 * Claude too, asked through the developer's own Claude Code. It is for testing only.
 */
const ARTIST_NAMES = ['gemini', 'claude', 'claude-code'] as const;
export type ArtistName = (typeof ARTIST_NAMES)[number];

/** Reads the setting EXPO_PUBLIC_AI_DRAWING. Undefined when it names nobody, which means off. */
export const artistNamed = (setting: string | undefined): ArtistName | undefined =>
  ARTIST_NAMES.find((name) => name === setting);

export type Picture = {
  /** JPEG, in base64 without a `data:` prefix. */
  image: string;
  /** In pixels. */
  width: number;
  height: number;
};

/** One nail cut out of the photo, tip up, filling the picture. */
export type NailPicture = Picture & { finger: Finger };

/** `easier` keeps the idea of the design, with fewer and simpler shapes. */
const DRAWING_LEVELS = ['faithful', 'easier'] as const;
export type DrawingLevel = (typeof DRAWING_LEVELS)[number];

/** Each nail has its own picture, because models shrink a picture to a fixed size. */
export type DrawingRequest = { level: DrawingLevel; nails: NailPicture[] };

/** To find nails, a model has to see the whole photo. */
export type FindingRequest = { photo: Picture };

/** Base64 characters. A nail needs about a tenth of this; it keeps whole photos out. */
export const MAX_IMAGE_LENGTH = 500_000;
/** A detailed photo of `MAX_PHOTO_SIDE` needs about a third of this. */
export const MAX_PHOTO_LENGTH = 2_000_000;
/** Pixels on the longest side of a photo. Claude placed outlines well at this size in a test. */
export const MAX_PHOTO_SIDE = 1000;
const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;

const imageUpTo =
  (length: number): Guard<string> =>
  (value): value is string =>
    isString(value) && value.length <= length && BASE64.test(value);
const isLength: Guard<number> = (value): value is number => isNumber(value) && value > 0;
const size = { width: isLength, height: isLength };
const isNailPicture = shapeOf<NailPicture>({
  finger: oneOf(FINGERS),
  image: imageUpTo(MAX_IMAGE_LENGTH),
  ...size,
});

/** One to five nails, each of a different finger. */
const isHand: Guard<NailPicture[]> = (value): value is NailPicture[] =>
  arrayOf(isNailPicture)(value) &&
  value.length > 0 &&
  new Set(value.map(({ finger }) => finger)).size === value.length;

export const isDrawingRequest = shapeOf<DrawingRequest>({
  level: oneOf(DRAWING_LEVELS),
  nails: isHand,
});
export const isFindingRequest = shapeOf<FindingRequest>({
  photo: shapeOf<Picture>({ image: imageUpTo(MAX_PHOTO_LENGTH), ...size }),
});
