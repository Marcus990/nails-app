import { findComponents, forEachNeighbor, UNKNOWN } from './grid';
import type { SampledNail } from './sampleNail';

/** Reflections of a lamp or window are close to white. */
const MIN_LIGHTNESS = 88;
const MAX_CHROMA = 14;
/** Larger light areas are far more likely to be white polish. */
const MAX_SHARE = 0.06;
/** A nail has one or two reflections. More light spots than this are a pattern. */
const MAX_SPOTS = 3;
/** How much lighter than its surroundings a reflection is, in Lab lightness. */
const MIN_CONTRAST = 5;
/** How far, in cells, a reflection fades into the polish around it. */
const FADE_REACH = 14;
/** Share of the contrast that marks the bright core of a spot. */
const CORE_LEVEL = 0.75;
/** Cells from the core where a painted edge has ended but a reflection is still fading. */
const EDGE_DISTANCE = 3;
/** Share of the contrast left at `EDGE_DISTANCE`. Painted edges measure about 0. */
const MIN_SOFTNESS = 0.3;
/** Share of the contrast that still counts as part of the reflection. */
const FADED_OUT = 0.12;
/** Cells added around a reflection, where a last trace of it still tints the polish. */
const FADE_MARGIN = 3;

type Ring = number[];

/** Trusted cells around a spot, grouped by their distance from it, up to `reach` cells away. */
function ringsAround(
  nail: SampledNail,
  spot: number[],
  reach: number,
  accepts: (cell: number) => boolean = () => true,
): Ring[] {
  const seen = new Set(spot);
  const rings: Ring[] = [];
  let edge: Ring = spot;
  for (let distance = 1; distance <= reach; distance++) {
    const ring: Ring = [];
    edge.forEach((cell) =>
      forEachNeighbor(cell, nail.width, nail.mask.length, (neighbor) => {
        if (seen.has(neighbor) || nail.trusted[neighbor] !== 1 || !accepts(neighbor)) return;
        seen.add(neighbor);
        ring.push(neighbor);
      }),
    );
    rings.push(ring);
    edge = ring;
  }
  return rings;
}

function medianLightness(nail: SampledNail, cells: number[]): number {
  const values = cells.map((cell) => nail.lab[cell * 3] ?? 0).sort((a, b) => a - b);
  return values[Math.floor(values.length / 2)] ?? 0;
}

/** The cells of a reflection with its fading edge, or nothing if the spot looks painted. */
function measureReflection(nail: SampledNail, spot: number[]): number[] {
  const lightnessOf = (cell: number) => nail.lab[cell * 3] ?? 0;
  const surroundings = ringsAround(nail, spot, FADE_REACH).at(-1) ?? [];
  if (surroundings.length === 0) return [];
  const polish = medianLightness(nail, surroundings);
  const contrast = Math.max(...spot.map(lightnessOf)) - polish;
  if (contrast < MIN_CONTRAST) return [];

  // Measured from the bright core, because the spot's own edge depends on how pale the polish is.
  const core = spot.filter((cell) => lightnessOf(cell) >= polish + contrast * CORE_LEVEL);
  const nearby = ringsAround(nail, core, EDGE_DISTANCE).at(-1) ?? [];
  if (nearby.length === 0) return [];
  const softness = (medianLightness(nail, nearby) - polish) / contrast;
  if (softness < MIN_SOFTNESS) return [];

  const limit = polish + contrast * FADED_OUT;
  const isLit = (cell: number) => lightnessOf(cell) > limit;
  const reflection = [...core, ...ringsAround(nail, core, FADE_REACH, isLit).flat()];
  return [...reflection, ...ringsAround(nail, reflection, FADE_MARGIN).flat()];
}

/**
 * Stops trusting soft light spots, so that the polish around them fills them in. Spots with a
 * crisp edge look the same as white dots, so they are kept and the user can remove them.
 */
export function distrustGlare(nail: SampledNail): SampledNail {
  const isLight = nail.trusted.map((trusted, cell) => {
    const chroma = Math.hypot(nail.lab[cell * 3 + 1] ?? 0, nail.lab[cell * 3 + 2] ?? 0);
    const lightness = nail.lab[cell * 3] ?? 0;
    return trusted === 1 && lightness >= MIN_LIGHTNESS && chroma <= MAX_CHROMA ? 1 : UNKNOWN;
  });
  const area = nail.mask.reduce((sum, inside) => sum + inside, 0);
  const reflections = findComponents(isLight, nail.width)
    .list.filter((spot) => spot.cells.length <= area * MAX_SHARE)
    .map((spot) => measureReflection(nail, spot.cells))
    .filter((cells) => cells.length > 0);
  if (reflections.length === 0 || reflections.length > MAX_SPOTS) return nail;

  const trusted = nail.trusted.slice();
  reflections.flat().forEach((cell) => {
    trusted[cell] = 0;
  });
  return { ...nail, trusted };
}
