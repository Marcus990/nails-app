import { topCoat, withSafetyAdvice } from '@/domain/sharedSteps';
import type { Difficulty, Guide, NailArt, NailLength, NailShape, Step } from '@/domain/types';
import { describeStep, techniquesIn } from './describeStep';
import { TECHNIQUE_GUIDES } from './techniques';
import type { PaintedRegion, PaintingStep, PhotoAnalysis, Technique } from './types';

/** Typical time for one coat to cure or become touch dry, across gel and regular polish. */
const SETTING_MINUTES = 3;
const MINUTES_ROUNDING = 5;
const TOP_COAT_MINUTES_PER_NAIL = 0.5;

const FINISH = topCoat(
  'Brush a thin glossy top coat over every nail with light strokes, and seal the free edge. Make sure the colours have set fully first, so that they do not smear.',
);

/** How much careful brushwork one shape takes, next to a single line. */
const CARE_PER_PIECE: Record<Technique, number> = {
  base: 0,
  fade: 1,
  dots: 0.2,
  lines: 1,
  details: 1,
  'large-area': 1,
  // The curve has to be smooth, and match on every nail.
  'french-tip': 3,
};
/**
 * Checked on AI drawings of 16 photos and easier versions of 8. Single stripes and a few dots stay
 * under the first limit. The second lies in a gap between simplified sets and crowded prints.
 */
const DIFFICULTY_LIMITS: readonly { difficulty: Difficulty; maxCare: number }[] = [
  { difficulty: 'easy', maxCare: 2 },
  { difficulty: 'medium', maxCare: 8 },
];

const countPieces = (regions: readonly PaintedRegion[]) =>
  regions.reduce((sum, { pieceCount }) => sum + pieceCount, 0);

const careFor = (regions: readonly PaintedRegion[]) =>
  regions.reduce(
    (sum, { technique, pieceCount }) => sum + CARE_PER_PIECE[technique] * pieceCount,
    0,
  );

/** A set is as hard as its hardest nail. More nails or colours take time, not skill. */
function rateDifficulty(steps: PaintingStep[], frameIds: readonly string[]): Difficulty {
  const regions = steps.flatMap((step) => step.regions);
  const hardest = Math.max(
    ...frameIds.map((id) => careFor(regions.filter(({ frameId }) => frameId === id))),
  );
  return DIFFICULTY_LIMITS.find(({ maxCare }) => hardest <= maxCare)?.difficulty ?? 'advanced';
}

/** Without the time to set. */
function paintingMinutes(step: PaintingStep): number {
  return techniquesIn(step).reduce((sum, technique) => {
    const { minutesPerNail, minutesPerPiece } = TECHNIQUE_GUIDES[technique];
    const regions = step.regions.filter((region) => region.technique === technique);
    const nails = new Set(regions.map(({ frameId }) => frameId)).size;
    return sum + nails * minutesPerNail + countPieces(regions) * minutesPerPiece;
  }, 0);
}

function estimateMinutes(steps: PaintingStep[], nailCount: number): number {
  const minutes = steps.reduce(
    (sum, step) => sum + paintingMinutes(step) + SETTING_MINUTES,
    nailCount * TOP_COAT_MINUTES_PER_NAIL + SETTING_MINUTES,
  );
  return Math.ceil(minutes / MINUTES_ROUNDING) * MINUTES_ROUNDING;
}

/** The painting steps, with the advice and the finish that every guide has. */
function describeSteps(steps: PaintingStep[]): Step[] {
  const painting = steps
    .map(describeStep)
    .map((step, index) => (index === 0 ? { ...step, tip: withSafetyAdvice(step.tip) } : step));
  return [...painting, FINISH];
}

function layersFor(steps: PaintingStep[], frameId: string): NailArt['layers'] {
  return steps.flatMap(({ id, regions }) =>
    regions
      .filter((region) => region.frameId === frameId)
      .map(({ swatchId, mark, fade }) => ({ stepId: id, swatchId, mark, ...(fade && { fade }) })),
  );
}

export type PhotoGuideInput = {
  analysis: PhotoAnalysis;
  id: string;
  title: string;
  shape: NailShape;
  length: NailLength;
};

/** Turns an analysed photo into a guide that the rest of the app can show and save. */
export function buildPhotoGuide({ analysis, id, title, shape, length }: PhotoGuideInput): Guide {
  const { nails, palette, steps } = analysis;
  const used = new Set(steps.flatMap(({ regions }) => regions.map(({ swatchId }) => swatchId)));
  const swatches = palette
    .filter((color) => used.has(color.id))
    .map((color) => ({ id: color.id, name: color.name, hex: color.hex }));
  return {
    id,
    title,
    source: 'photo',
    difficulty: rateDifficulty(
      steps,
      nails.map(({ frameId }) => frameId),
    ),
    minutes: estimateMinutes(steps, nails.length),
    shape,
    length,
    swatches,
    steps: describeSteps(steps),
    nails: nails.map(({ frameId, finger }) => ({ finger, layers: layersFor(steps, frameId) })),
  };
}
