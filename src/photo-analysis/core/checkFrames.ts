import { PhotoAnalysisError } from './errors';
import type { NailFrame } from './types';

const MAX_FRAMES = 5;
/** A nail is never more than this many times longer than wide, or wider than long. */
const MAX_ASPECT = 6;

function isUsableFrame({ center, width, aspect, rotation }: NailFrame): boolean {
  return (
    [center.x, center.y, width, aspect, rotation].every(Number.isFinite) &&
    width > 0 &&
    aspect >= 1 / MAX_ASPECT &&
    aspect <= MAX_ASPECT
  );
}

/** Throws the first problem with the outlines that the user can fix. */
export function checkFrames(frames: readonly NailFrame[]): void {
  if (frames.length === 0) throw new PhotoAnalysisError('no-frames');
  if (frames.length > MAX_FRAMES) throw new PhotoAnalysisError('too-many-frames');
  if (new Set(frames.map(({ finger }) => finger)).size < frames.length)
    throw new PhotoAnalysisError('repeated-finger');
  if (!frames.every(isUsableFrame)) throw new PhotoAnalysisError('invalid-frame');
}
