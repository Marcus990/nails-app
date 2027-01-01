import { arrayOf, isNumber, isRecord, type Guard } from '@/domain/guards';

import type { NailPicture } from '..';

type Pair = [number, number];
type PictureSize = Pick<NailPicture, 'width' | 'height'>;

/** How a model gives positions. Each is best at the way it was trained with. */
export type Positions = {
  /** For the model: what its numbers mean. */
  explanation: string;
  /** The place of a point as shares of the picture's width and height. */
  place: (point: Pair, picture: PictureSize) => { across: number; down: number };
  /** A radius or line width as a share of the picture's width. */
  share: (size: number, picture: PictureSize) => number;
};

const GEMINI_SCALE = 1000;

/** In a test, Gemini placed shapes clearly better this way than with rulers beside the nails. */
export const geminiPositions: Positions = {
  explanation:
    "Points are [y, x], normalized to 0-1000 over that nail's picture. Sizes (radius, width) are normalized to 0-1000 of the picture's WIDTH.",
  place: ([y, x]) => ({ across: x / GEMINI_SCALE, down: y / GEMINI_SCALE }),
  share: (size) => size / GEMINI_SCALE,
};

/** What Anthropic advises: https://platform.claude.com/docs/en/build-with-claude/vision-coordinates */
export const pixelPositions: Positions = {
  explanation:
    "Points are [x, y] in pixels of that nail's picture, counted from its top left corner. Sizes (radius, width) are in pixels too.",
  place: ([x, y], { width, height }) => ({ across: x / width, down: y / height }),
  share: (size, { width }) => size / width,
};

/** The app reads positions and sizes from 0 to 10. */
const RULER = 10;

const isPoints: Guard<Pair[]> = arrayOf(
  (value): value is Pair => Array.isArray(value) && value.length === 2 && value.every(isNumber),
);
const SIZES = ['radius', 'width'];
const POINTS = ['at', 'points'];

function convertShape(shape: unknown, positions: Positions, picture: PictureSize): unknown {
  if (!isRecord(shape)) return shape;
  const convert = (key: string, value: unknown): unknown => {
    if (SIZES.includes(key) && isNumber(value)) return positions.share(value, picture) * RULER;
    if (POINTS.includes(key) && isPoints(value))
      return value.map((point) => {
        const { across, down } = positions.place(point, picture);
        return [across * RULER, down * RULER];
      });
    return value;
  };
  return Object.fromEntries(
    Object.entries(shape).map(([key, value]) => [key, convert(key, value)]),
  );
}

/**
 * Turns a model's answer into what `parseNailDrawing` reads. Anything unexpected stays as it is,
 * for that check to refuse.
 */
export function toRulers(
  answer: unknown,
  positions: Positions,
  pictures: readonly NailPicture[],
): unknown {
  if (!isRecord(answer) || !Array.isArray(answer.nails)) return answer;
  const nails = answer.nails.map((nail: unknown) => {
    if (!isRecord(nail) || !Array.isArray(nail.shapes)) return nail;
    const picture = pictures.find(({ finger }) => finger === nail.finger);
    if (!picture) return nail;
    return { ...nail, shapes: nail.shapes.map((shape) => convertShape(shape, positions, picture)) };
  });
  return { ...answer, nails };
}
