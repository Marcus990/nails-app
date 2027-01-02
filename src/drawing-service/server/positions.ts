import { arrayOf, isNumber, isRecord, type Guard } from '@/domain/guards';

import type { NailPicture, Picture } from '..';

type Pair = [number, number];
type PictureSize = Pick<Picture, 'width' | 'height'>;

/** How a model gives positions. Each is best at the way it was trained with. */
export type Positions = {
  /** For the model: what the two numbers of a point in this picture mean. */
  explainPoints: (picture: string) => string;
  explainSizes: string;
  /** For the model: the line above a picture, with what it needs to know to give positions. */
  label: (name: string, picture: PictureSize) => string;
  /** The place of a point as shares of the picture's width and height. */
  place: (point: Pair, picture: PictureSize) => { across: number; down: number };
  /** A radius or line width as a share of the picture's width. */
  share: (size: number, picture: PictureSize) => number;
  /** The other way round, to show the model a drawing in its own positions. */
  point: (place: { across: number; down: number }, picture: PictureSize) => Pair;
  size: (share: number, picture: PictureSize) => number;
};

const GEMINI_SCALE = 1000;

/** In a test, Gemini placed shapes clearly better this way than with rulers beside the nails. */
export const geminiPositions: Positions = {
  explainPoints: (picture) => `Points are [y, x], normalized to 0-1000 over ${picture}.`,
  explainSizes: "Sizes (radius, width, extent) are normalized to 0-1000 of the picture's WIDTH.",
  label: (name) => `${name}:`,
  place: ([y, x]) => ({ across: x / GEMINI_SCALE, down: y / GEMINI_SCALE }),
  share: (size) => size / GEMINI_SCALE,
  point: ({ across, down }) => [Math.round(down * GEMINI_SCALE), Math.round(across * GEMINI_SCALE)],
  size: (share) => Math.round(share * GEMINI_SCALE),
};

/** Thin lines are only a few pixels wide, so whole pixels would change them. */
const toTenths = (pixels: number) => Math.round(pixels * 10) / 10;

/** What Anthropic advises: https://platform.claude.com/docs/en/build-with-claude/vision-coordinates */
export const pixelPositions: Positions = {
  explainPoints: (picture) =>
    `Points are [x, y] in pixels of ${picture}, counted from its top left corner.`,
  explainSizes: 'Sizes (radius, width, extent) are in pixels too.',
  label: (name, { width, height }) => `${name}, ${width} x ${height} pixels:`,
  place: ([x, y], { width, height }) => ({ across: x / width, down: y / height }),
  share: (size, { width }) => size / width,
  point: ({ across, down }, { width, height }) => [
    Math.round(across * width),
    Math.round(down * height),
  ],
  size: (share, { width }) => toTenths(share * width),
};

/** The app reads positions and sizes from 0 to 10. */
const RULER = 10;

export const isPair: Guard<Pair> = (value): value is Pair =>
  Array.isArray(value) && value.length === 2 && value.every(isNumber);
const isPoints = arrayOf(isPair);
const SIZES = ['radius', 'width', 'extent'];
const POINTS = ['at', 'points'];

type Conversion = {
  point: (point: Pair, picture: PictureSize) => Pair;
  size: (size: number, picture: PictureSize) => number;
};

function convertShape(shape: unknown, { point, size }: Conversion, picture: PictureSize): unknown {
  if (!isRecord(shape)) return shape;
  const convert = (key: string, value: unknown): unknown => {
    if (SIZES.includes(key) && isNumber(value)) return size(value, picture);
    if (POINTS.includes(key) && isPoints(value)) return value.map((pair) => point(pair, picture));
    return value;
  };
  return Object.fromEntries(
    Object.entries(shape).map(([key, value]) => [key, convert(key, value)]),
  );
}

/** Anything unexpected stays as it is, for `parseNailDrawing` to refuse. */
function convertDrawing(
  drawing: unknown,
  conversion: Conversion,
  pictures: readonly NailPicture[],
): unknown {
  if (!isRecord(drawing) || !Array.isArray(drawing.nails)) return drawing;
  const nails = drawing.nails.map((nail: unknown) => {
    if (!isRecord(nail) || !Array.isArray(nail.shapes)) return nail;
    const picture = pictures.find(({ finger }) => finger === nail.finger);
    if (!picture) return nail;
    return {
      ...nail,
      shapes: nail.shapes.map((shape) => convertShape(shape, conversion, picture)),
    };
  });
  return { ...drawing, nails };
}

/** Turns a model's answer into what `parseNailDrawing` reads. */
export const toRulers = (
  answer: unknown,
  { place, share }: Positions,
  pictures: readonly NailPicture[],
): unknown =>
  convertDrawing(
    answer,
    {
      point: (pair, picture) => {
        const { across, down } = place(pair, picture);
        return [across * RULER, down * RULER];
      },
      size: (size, picture) => share(size, picture) * RULER,
    },
    pictures,
  );

/** Turns a drawing that the app has back into the positions of a model. */
export const fromRulers = (
  drawing: unknown,
  { point, size }: Positions,
  pictures: readonly NailPicture[],
): unknown =>
  convertDrawing(
    drawing,
    {
      point: ([across, down], picture) =>
        point({ across: across / RULER, down: down / RULER }, picture),
      size: (width, picture) => size(width / RULER, picture),
    },
    pictures,
  );
