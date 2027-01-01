import { arrayOf, isString, oneOf, shapeOf, type Guard } from '@/domain/guards';
import { FINGERS, type Finger } from '@/domain/types';

/** Where the app asks for a drawing. The route file is `src/app/api/drawing+api.ts`. */
export const DRAWING_PATH = '/api/drawing';

/** One nail cut out of the photo, tip up, filling the picture. */
export type NailPicture = {
  finger: Finger;
  /** JPEG, in base64 without a `data:` prefix. */
  image: string;
};

/** Each nail has its own picture, because models shrink a picture to a fixed size. */
export type DrawingRequest = { nails: NailPicture[] };

/** Base64 characters. A nail needs about a tenth of this; it keeps whole photos out. */
export const MAX_IMAGE_LENGTH = 500_000;
const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;

const isImage: Guard<string> = (value): value is string =>
  isString(value) && value.length <= MAX_IMAGE_LENGTH && BASE64.test(value);
const isNailPicture = shapeOf<NailPicture>({ finger: oneOf(FINGERS), image: isImage });

/** One to five nails, each of a different finger. */
const isHand: Guard<NailPicture[]> = (value): value is NailPicture[] =>
  arrayOf(isNailPicture)(value) &&
  value.length > 0 &&
  new Set(value.map(({ finger }) => finger)).size === value.length;

export const isDrawingRequest = shapeOf<DrawingRequest>({ nails: isHand });
