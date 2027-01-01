import { arrayOf, isNumber, oneOf, shapeOf } from '@/domain/guards';
import { FINGERS, NAIL_SHAPES, type Finger, type NailShape, type Point } from '@/domain/types';

import type { NailFrame } from './types';

/** What a model sends: places on the edge of each nail, as fractions of the photo. */
type SentNail = { finger: Finger; tip: Point; cuticle: Point; left: Point; right: Point };
type SentNails = { shape: NailShape; nails: SentNail[] };

/** Outlines that someone, or an AI model, placed on a photo. Each has a different finger. */
export type FoundNails = { shape: NailShape; frames: NailFrame[] };

const isPoint = shapeOf<Point>({ x: isNumber, y: isNumber });
const isSentNails = shapeOf<SentNails>({
  shape: oneOf(NAIL_SHAPES),
  nails: arrayOf(
    shapeOf<SentNail>({
      finger: oneOf(FINGERS),
      tip: isPoint,
      cuticle: isPoint,
      left: isPoint,
      right: isPoint,
    }),
  ),
});

type Size = { width: number; height: number };

const middle = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

/**
 * The frame that touches all four points. Worked out in pixels, because a fraction of the width and
 * one of the height are different lengths. Undefined when the points do not enclose anything.
 */
function toFrame({ finger, ...sent }: SentNail, photo: Size): NailFrame | undefined {
  const toPixels = ({ x, y }: Point): Point => ({ x: x * photo.width, y: y * photo.height });
  const [tip, cuticle] = [toPixels(sent.tip), toPixels(sent.cuticle)];
  const [left, right] = [toPixels(sent.left), toPixels(sent.right)];

  const height = Math.hypot(tip.x - cuticle.x, tip.y - cuticle.y);
  const rotation = Math.atan2(tip.x - cuticle.x, cuticle.y - tip.y);
  /** Points from one side of the nail to the other. */
  const across: Point = { x: Math.cos(rotation), y: Math.sin(rotation) };
  const distanceAcross = ({ x, y }: Point) => x * across.x + y * across.y;
  const width = Math.abs(distanceAcross(right) - distanceAcross(left));
  if (!(width > 0 && height > 0)) return undefined;

  const between = middle(tip, cuticle);
  const shift = distanceAcross(middle(left, right)) - distanceAcross(between);
  return {
    id: finger,
    finger,
    center: {
      x: (between.x + shift * across.x) / photo.width,
      y: (between.y + shift * across.y) / photo.height,
    },
    width: width / photo.width,
    aspect: height / width,
    rotation,
  };
}

/** A model can find a nail and still misname its finger, so a repeated one gets a free finger. */
function withOwnFingers(nails: readonly SentNail[]): SentNail[] {
  const free = new Set<Finger>(FINGERS);
  const named = nails.map((nail) => ({ nail, keeps: free.delete(nail.finger) }));
  return named.flatMap(({ nail, keeps }) => {
    if (keeps) return [nail];
    const [finger] = free;
    if (!finger) return [];
    free.delete(finger);
    return [{ ...nail, finger }];
  });
}

/** Checks a model's answer. Undefined when it is not usable or holds no nails. */
export function parseFoundNails(answer: unknown, photo: Size): FoundNails | undefined {
  if (!isSentNails(answer)) return undefined;
  const frames = withOwnFingers(answer.nails).flatMap((nail) => toFrame(nail, photo) ?? []);
  return frames.length > 0 ? { shape: answer.shape, frames } : undefined;
}
