import { isMixOf, labDistance } from './color';
import { labAt, type SampledNail } from './sampleNail';

/** Cells to either side at which a slightly soft photo has reached the two painted colours. */
const REACH = 3;
/** Smaller changes over that distance are shading. */
const MIN_GAP = 12;
/** A cell closer than this share of the gap to one side shows that side's polish, not a mix. */
const MIN_MIX = 0.2;

/** Whether a cell only shows the change from the colour on one side of it to that on the other. */
function isBlurred(nail: SampledNail, cell: number, stride: number): boolean {
  const before = cell - stride * REACH;
  const after = cell + stride * REACH;
  if (nail.trusted[before] !== 1 || nail.trusted[after] !== 1) return false;
  const [first, own, second] = [labAt(nail, before), labAt(nail, cell), labAt(nail, after)];
  const gap = labDistance(first, second);
  return (
    gap >= MIN_GAP &&
    labDistance(own, first) > gap * MIN_MIX &&
    labDistance(own, second) > gap * MIN_MIX &&
    isMixOf(own, first, second)
  );
}

/**
 * Stops trusting cells where the camera mixes two painted colours, so that the colours on either
 * side grow together. Otherwise the mixes link a small dark detail to the polish around it, step by
 * step, until both look like one polish in changing light.
 */
export function distrustBlur(nail: SampledNail): SampledNail {
  const { trusted, width } = nail;
  return {
    ...nail,
    trusted: trusted.map((value, cell) =>
      value === 1 && (isBlurred(nail, cell, 1) || isBlurred(nail, cell, width)) ? 0 : value,
    ),
  };
}
