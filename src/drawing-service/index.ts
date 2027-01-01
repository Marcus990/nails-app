import { arrayOf, isString, oneOf, shapeOf, type Guard } from '@/domain/guards';
import { FINGERS, type Finger } from '@/domain/types';

/** Where the app asks for a drawing. The route file is `src/app/api/drawing+api.ts`. */
export const DRAWING_PATH = '/api/drawing';

/** A picture of straightened nails side by side, each with rulers, and whose nails they are. */
export type DrawingRequest = {
  /** JPEG, in base64 without a `data:` prefix. */
  image: string;
  /** In the order of the picture, from left to right. */
  fingers: Finger[];
};

/** Base64 characters. Five nails need about a tenth of this; it keeps whole photos out. */
export const MAX_IMAGE_LENGTH = 2_000_000;
const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;

const isImage: Guard<string> = (value): value is string =>
  isString(value) && value.length <= MAX_IMAGE_LENGTH && BASE64.test(value);
const isEachFingerOnce: Guard<Finger[]> = (value): value is Finger[] =>
  arrayOf(oneOf(FINGERS))(value) && value.length > 0 && new Set(value).size === value.length;

export const isDrawingRequest = shapeOf<DrawingRequest>({
  image: isImage,
  fingers: isEachFingerOnce,
});
