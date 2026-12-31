import { FINGERS, NAIL_ASPECT, type Finger, type NailLength, type Point } from '@/domain/types';
import type { NailFrame } from '@/photo-analysis';

/** Of the shorter side of the photo, so nails start the same size in tall and wide photos. */
const NAIL_WIDTH = 0.1;

type Spot = { center: Point; rotation: number };

/** Where the nails of a right hand are when it fills a photo with its fingers pointing up. */
const SPOTS: Record<Finger, Spot> = {
  thumb: { center: { x: 0.12, y: 0.66 }, rotation: -0.6 },
  index: { center: { x: 0.3, y: 0.38 }, rotation: -0.15 },
  middle: { center: { x: 0.49, y: 0.3 }, rotation: 0 },
  ring: { center: { x: 0.67, y: 0.36 }, rotation: 0.12 },
  pinky: { center: { x: 0.85, y: 0.5 }, rotation: 0.3 },
};

/** Most photos of a hand show these; the thumb is often tucked away. */
const STARTING_FINGERS: readonly Finger[] = ['index', 'middle', 'ring', 'pinky'];

type NewFrame = {
  id: string;
  photo: { width: number; height: number };
  length: NailLength;
};

function frameAt(spot: Spot, finger: Finger, { id, photo, length }: NewFrame): NailFrame {
  return {
    id,
    finger,
    ...spot,
    width: (NAIL_WIDTH * Math.min(photo.width, photo.height)) / photo.width,
    aspect: NAIL_ASPECT[length],
  };
}

/** Frames for a new photo, close enough to a hand that they only need small changes. */
export function startingFrames(nail: Omit<NewFrame, 'id'>): NailFrame[] {
  return STARTING_FINGERS.map((finger) => frameAt(SPOTS[finger], finger, { ...nail, id: finger }));
}

/**
 * One more frame, for the first finger that has none, on the emptiest of the starting spots so that
 * it never hides under another frame. Undefined when every finger has a frame.
 */
export function extraFrame(frames: readonly NailFrame[], nail: NewFrame): NailFrame | undefined {
  const finger = FINGERS.find((candidate) => frames.every((frame) => frame.finger !== candidate));
  if (!finger) return undefined;

  const room = ({ center }: Spot) =>
    Math.min(
      ...frames.map((frame) => Math.hypot(frame.center.x - center.x, frame.center.y - center.y)),
    );
  const spot = [SPOTS[finger], ...Object.values(SPOTS)].reduce((best, candidate) =>
    room(candidate) > room(best) ? candidate : best,
  );
  return frameAt(spot, finger, nail);
}
