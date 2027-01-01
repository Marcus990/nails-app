import { arrayOf, isNumber, isRecord, type Guard } from '@/domain/guards';

/** Gemini's 0 to 1000, in steps of the 0 to 10 that the app reads. */
const STEPS = 100;

type GeminiPoint = [down: number, across: number];
const isPoints: Guard<GeminiPoint[]> = arrayOf(
  (value): value is GeminiPoint =>
    Array.isArray(value) && value.length === 2 && value.every(isNumber),
);

const SIZES = ['radius', 'width'];
const POINTS = ['at', 'points'];

function convertValue(key: string, value: unknown): unknown {
  if (SIZES.includes(key) && isNumber(value)) return value / STEPS;
  if (POINTS.includes(key) && isPoints(value))
    return value.map(([down, across]) => [across / STEPS, down / STEPS]);
  return value;
}

const convertShape = (shape: unknown) =>
  isRecord(shape)
    ? Object.fromEntries(
        Object.entries(shape).map(([key, value]) => [key, convertValue(key, value)]),
      )
    : shape;

const convertNail = (nail: unknown) =>
  isRecord(nail) && Array.isArray(nail.shapes)
    ? { ...nail, shapes: nail.shapes.map(convertShape) }
    : nail;

/**
 * Turns an answer on Gemini's scale into what `parseNailDrawing` reads. Anything unexpected stays
 * as it is, for that check to refuse.
 */
export function fromGeminiScale(answer: unknown): unknown {
  return isRecord(answer) && Array.isArray(answer.nails)
    ? { ...answer, nails: answer.nails.map(convertNail) }
    : answer;
}
