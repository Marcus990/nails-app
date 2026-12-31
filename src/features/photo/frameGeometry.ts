import type { Point } from '@/domain/types';
import type { NailFrame } from '@/photo-analysis';
import { touchTarget } from '@/theme';

type Size = { width: number; height: number };

/**
 * The area of the screen that shows the photo. Positions on it are in points from its top left
 * corner; `left` and `top` say where the photo starts and `scale` how many points a pixel takes.
 */
export type Stage = { size: Size; photo: Size; scale: number; left: number; top: number };

/** A nail frame in points on the stage. */
export type StageFrame = Size & { center: Point; rotation: number };

export const FRAME_HANDLES = ['turn', 'width', 'length'] as const;
export type FrameHandle = (typeof FRAME_HANDLES)[number];
/** What a drag changes: the whole frame moves, or one of its handles is pulled. */
export type DragTarget = 'move' | FrameHandle;

/** Makes a nail about as wide as a thumb, so that its edge can be followed. */
const ZOOM = 2.5;
/** Width of the round button drawn for a handle. */
export const HANDLE_SIZE = 28;
/** From the frame's edge to the middle of a handle. Half a handle, so it never covers the nail. */
const HANDLE_DISTANCE = 22;
const FULL_TURN = 2 * Math.PI;

/** The sizes a frame can have: a fraction of the photo's width, and height divided by width. */
export const FRAME_LIMITS = {
  width: { min: 0.03, max: 0.8 },
  aspect: { min: 0.8, max: 3.5 },
} as const;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Turns a direction clockwise, as angles run on a screen where y points down. */
function rotate({ x, y }: Point, angle: number): Point {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return { x: x * cos - y * sin, y: x * sin + y * cos };
}

/** Shows the whole photo, or enlarges the part around `focus`, a point in photo fractions. */
export function createStage(photo: Size, size: Size, focus?: Point): Stage {
  const fit = Math.min(size.width / photo.width, size.height / photo.height);
  const scale = focus ? fit * ZOOM : fit;

  /** Centres a photo that is smaller than the stage; otherwise leaves no gap at its edges. */
  const start = (stageLength: number, photoLength: number, focused: number) => {
    const spare = stageLength - photoLength * scale;
    return spare >= 0
      ? spare / 2
      : clamp(stageLength / 2 - focused * photoLength * scale, spare, 0);
  };
  return {
    size,
    photo,
    scale,
    left: start(size.width, photo.width, focus?.x ?? 0),
    top: start(size.height, photo.height, focus?.y ?? 0),
  };
}

export function toStage({ x, y }: Point, { photo, scale, left, top }: Stage): Point {
  return { x: left + x * photo.width * scale, y: top + y * photo.height * scale };
}

export function toPhoto({ x, y }: Point, { photo, scale, left, top }: Stage): Point {
  return { x: (x - left) / (photo.width * scale), y: (y - top) / (photo.height * scale) };
}

export function frameOnStage(frame: NailFrame, stage: Stage): StageFrame {
  const width = frame.width * stage.photo.width * stage.scale;
  return {
    center: toStage(frame.center, stage),
    width,
    height: width * frame.aspect,
    rotation: frame.rotation,
  };
}

/** Where a handle sits: beyond the tip, the right side or the cuticle, but always in reach. */
export function handlePosition(frame: NailFrame, handle: FrameHandle, stage: Stage): Point {
  const { center, width, height, rotation } = frameOnStage(frame, stage);
  const fromCenter: Record<FrameHandle, Point> = {
    turn: { x: 0, y: -height / 2 - HANDLE_DISTANCE },
    width: { x: width / 2 + HANDLE_DISTANCE, y: 0 },
    length: { x: 0, y: height / 2 + HANDLE_DISTANCE },
  };
  const offset = rotate(fromCenter[handle], rotation);
  const inReach = (position: number, length: number) =>
    clamp(position, HANDLE_DISTANCE, length - HANDLE_DISTANCE);
  return {
    x: inReach(center.x + offset.x, stage.size.width),
    y: inReach(center.y + offset.y, stage.size.height),
  };
}

/** Whether a point lies on a frame, which counts as at least `minimum` points on each side. */
function isOnFrame(point: Point, frame: NailFrame, stage: Stage, minimum = 0): boolean {
  const { center, width, height, rotation } = frameOnStage(frame, stage);
  const offset = rotate({ x: point.x - center.x, y: point.y - center.y }, -rotation);
  return (
    Math.abs(offset.x) <= Math.max(width, minimum) / 2 &&
    Math.abs(offset.y) <= Math.max(height, minimum) / 2
  );
}

export type Grab = { frame: NailFrame; target: DragTarget };

/**
 * What a finger at a point takes hold of. Whatever is visibly under it wins. Only then do the
 * larger touch areas count, so that a handle never takes a touch meant for the nail beside it.
 */
export function grabAt(
  point: Point,
  { frames, selectedFrameId }: { frames: readonly NailFrame[]; selectedFrameId: string },
  stage: Stage,
): Grab | undefined {
  const selected = frames.find(({ id }) => id === selectedFrameId);
  // The selected frame is drawn on top.
  const topFirst = selected ? [selected, ...frames.filter((other) => other !== selected)] : frames;
  const handleWithin = (reach: number): Grab | undefined => {
    if (!selected) return undefined;
    const [nearest] = FRAME_HANDLES.map((target) => {
      const { x, y } = handlePosition(selected, target, stage);
      return { target, distance: Math.hypot(point.x - x, point.y - y) };
    }).sort((a, b) => a.distance - b.distance);
    return nearest && nearest.distance <= reach
      ? { frame: selected, target: nearest.target }
      : undefined;
  };
  const frameWithin = (minimum?: number): Grab | undefined => {
    const frame = topFirst.find((candidate) => isOnFrame(point, candidate, stage, minimum));
    return frame && { frame, target: 'move' };
  };
  return (
    handleWithin(HANDLE_SIZE / 2) ??
    frameWithin() ??
    handleWithin(touchTarget.minimum / 2) ??
    frameWithin(touchTarget.minimum)
  );
}

/** Keeps the middle of a frame on the photo, its size usable and its rotation within half a turn. */
export function limitFrame(frame: NailFrame): NailFrame {
  const { width, aspect } = FRAME_LIMITS;
  return {
    ...frame,
    center: { x: clamp(frame.center.x, 0, 1), y: clamp(frame.center.y, 0, 1) },
    width: clamp(frame.width, width.min, width.max),
    aspect: clamp(frame.aspect, aspect.min, aspect.max),
    rotation: frame.rotation - FULL_TURN * Math.round(frame.rotation / FULL_TURN),
  };
}

/** Changes the width and height by a factor each, around the middle of the frame. */
export function scaleFrame(frame: NailFrame, { width = 1, height = 1 }: Partial<Size>): NailFrame {
  const limited = limitFrame({ ...frame, width: frame.width * width });
  const widened = limited.width / frame.width;
  return limitFrame({ ...limited, aspect: (frame.aspect * height) / widened });
}

export function turnFrame(frame: NailFrame, angle: number): NailFrame {
  return limitFrame({ ...frame, rotation: frame.rotation + angle });
}

/** Moves a frame by a number of points on the stage. */
export function moveFrame(frame: NailFrame, by: Point, stage: Stage): NailFrame {
  const { x, y } = toStage(frame.center, stage);
  return limitFrame({ ...frame, center: toPhoto({ x: x + by.x, y: y + by.y }, stage) });
}

/** How much larger a side gets when one end is pulled and the other end moves the same way. */
function stretch(length: number, pull: number): number {
  return Math.max(0, length + 2 * pull) / length;
}

/** The frame after a finger went `by` points across the stage, from where `frame` was then. */
export function dragFrame(
  frame: NailFrame,
  target: DragTarget,
  by: Point,
  stage: Stage,
): NailFrame {
  const { center, width, height, rotation } = frameOnStage(frame, stage);
  /** The same movement as seen by the nail: x to its right side, y to its cuticle. */
  const along = rotate(by, -rotation);

  switch (target) {
    case 'move':
      return moveFrame(frame, by, stage);
    case 'width':
      return scaleFrame(frame, { width: stretch(width, along.x) });
    case 'length':
      return scaleFrame(frame, { height: stretch(height, along.y) });
    case 'turn': {
      const from = handlePosition(frame, 'turn', stage);
      const angleTo = (point: Point) => Math.atan2(point.y - center.y, point.x - center.x);
      return turnFrame(frame, angleTo({ x: from.x + by.x, y: from.y + by.y }) - angleTo(from));
    }
  }
}
