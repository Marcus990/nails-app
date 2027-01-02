import {
  arrayOf,
  isNumber,
  isRecord,
  isString,
  oneOf,
  optional,
  shapeOf,
  type Guard,
} from '@/domain/guards';
import { FINGERS, type Finger } from '@/domain/types';

/** Where the app asks. Each path has a route file in `src/app/api`. */
export const DRAWING_PATH = '/api/drawing';
export const POLISHES_PATH = '/api/polishes';
export const CHECKING_PATH = '/api/check';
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

export type Polish = { name: string; hex: string };

/** To agree on the polishes of a set before its nails are drawn one by one. */
export type PolishesRequest = { nails: NailPicture[] };
export type PolishesAnswer = { colors: Polish[] };

/** Each nail has its own picture, because models shrink a picture to a fixed size. */
export type DrawingRequest = {
  level: DrawingLevel;
  nails: NailPicture[];
  /** What the whole set is painted with, for when these are not all of its nails. */
  polishes?: Polish[];
};

/** A nail in the photo, and a picture of the same size of how it was drawn. */
export type NailComparison = NailPicture & { drawn: string };

/** To correct a drawing, a model has to see what it looks like. `drawing` is as the service gave it. */
export type CheckingRequest = {
  level: DrawingLevel;
  nails: NailComparison[];
  drawing: Record<string, unknown>;
};

/** To find nails, a model has to see the whole photo. */
export type FindingRequest = { photo: Picture };

/** Base64 characters. A nail needs about a tenth of this; it keeps whole photos out. */
export const MAX_IMAGE_LENGTH = 500_000;
/** Characters of JSON. The most detailed drawing in a test needed about a fifth of this. */
export const MAX_DRAWING_LENGTH = 100_000;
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
const nailPicture = {
  finger: oneOf(FINGERS),
  image: imageUpTo(MAX_IMAGE_LENGTH),
  ...size,
};
const isNailPicture = shapeOf<NailPicture>(nailPicture);
const isNailComparison = shapeOf<NailComparison>({
  ...nailPicture,
  drawn: imageUpTo(MAX_IMAGE_LENGTH),
});

/** One to five nails, each of a different finger. */
const handOf =
  <T extends { finger: Finger }>(isNail: Guard<T>): Guard<T[]> =>
  (value): value is T[] =>
    arrayOf(isNail)(value) &&
    value.length > 0 &&
    new Set(value.map(({ finger }) => finger)).size === value.length;

const isSmallRecord: Guard<Record<string, unknown>> = (value): value is Record<string, unknown> =>
  isRecord(value) && JSON.stringify(value).length <= MAX_DRAWING_LENGTH;

/** As many as `parseNailDrawing` allows in a drawing. */
const MAX_POLISHES = 16;
const POLISH_NAME = /^[^{}]{1,40}$/;
/** Some models leave out the #. */
const HEX = /^#?[0-9a-f]{6}$/i;
const textLike =
  (pattern: RegExp): Guard<string> =>
  (value): value is string =>
    isString(value) && pattern.test(value);
const isPolish = shapeOf<Polish>({ name: textLike(POLISH_NAME), hex: textLike(HEX) });
const isPolishes: Guard<Polish[]> = (value): value is Polish[] =>
  arrayOf(isPolish)(value) && value.length > 0 && value.length <= MAX_POLISHES;

export const isPolishesRequest = shapeOf<PolishesRequest>({ nails: handOf(isNailPicture) });
export const isPolishesAnswer = shapeOf<PolishesAnswer>({ colors: isPolishes });
export const isDrawingRequest = shapeOf<DrawingRequest>({
  level: oneOf(DRAWING_LEVELS),
  nails: handOf(isNailPicture),
  polishes: optional(isPolishes),
});
export const isCheckingRequest = shapeOf<CheckingRequest>({
  level: oneOf(DRAWING_LEVELS),
  nails: handOf(isNailComparison),
  drawing: isSmallRecord,
});
export const isFindingRequest = shapeOf<FindingRequest>({
  photo: shapeOf<Picture>({ image: imageUpTo(MAX_PHOTO_LENGTH), ...size }),
});
