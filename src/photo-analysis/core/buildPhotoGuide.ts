import type { Difficulty, Guide, NailArt, NailLength, NailShape, Step } from '@/domain/types';
import { TECHNIQUE_GUIDES } from './techniques';
import type { PaintingStep, PhotoAnalysis, Technique } from './types';

/** Typical time for one coat to cure or become touch dry, across gel and regular polish. */
const SETTING_MINUTES = 3;
const MINUTES_ROUNDING = 5;

/** How much each technique adds to the difficulty. */
const SKILL: Record<Technique, number> = {
  base: 0,
  dots: 1,
  'large-area': 1,
  'french-tip': 2,
  lines: 2,
  details: 2,
};
/** This many separate shapes are as demanding as one more level of skill. */
const PIECES_PER_SKILL = 15;
const DIFFICULTY_LIMITS: readonly { difficulty: Difficulty; maxScore: number }[] = [
  { difficulty: 'easy', maxScore: 2 },
  { difficulty: 'medium', maxScore: 6 },
];

const countPieces = ({ regions }: PaintingStep) =>
  regions.reduce((sum, { pieceCount }) => sum + pieceCount, 0);

function rateDifficulty(steps: PaintingStep[]): Difficulty {
  const score = steps
    .filter(({ technique }) => technique !== 'base')
    .reduce((sum, step) => sum + SKILL[step.technique] + countPieces(step) / PIECES_PER_SKILL, 0);
  return DIFFICULTY_LIMITS.find(({ maxScore }) => score <= maxScore)?.difficulty ?? 'advanced';
}

function estimateMinutes(steps: PaintingStep[]): number {
  const minutes = steps.reduce((sum, step) => {
    const { minutesPerNail, minutesPerPiece } = TECHNIQUE_GUIDES[step.technique];
    const painting = step.regions.length * minutesPerNail + countPieces(step) * minutesPerPiece;
    return sum + painting + SETTING_MINUTES;
  }, 0);
  return Math.ceil(minutes / MINUTES_ROUNDING) * MINUTES_ROUNDING;
}

function describeStep({ id, technique }: PaintingStep, colorName: string): Step {
  const guide = TECHNIQUE_GUIDES[technique];
  const color = colorName.toLowerCase();
  return {
    id,
    title: guide.title(color),
    instruction: guide.instruction(color),
    tip: guide.tip,
    tool: guide.tool,
    needsSetting: true,
  };
}

function layersFor(steps: PaintingStep[], frameId: string): NailArt['layers'] {
  return steps.flatMap(({ id, swatchId, regions }) =>
    regions
      .filter((region) => region.frameId === frameId)
      .map(({ mark }) => ({ stepId: id, swatchId, mark })),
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
  const used = new Set(steps.map(({ swatchId }) => swatchId));
  const swatches = palette
    .filter((color) => used.has(color.id))
    .map((color) => ({ id: color.id, name: color.name, hex: color.hex }));
  const names = new Map(swatches.map((swatch) => [swatch.id, swatch.name]));
  return {
    id,
    title,
    source: 'photo',
    difficulty: rateDifficulty(steps),
    minutes: estimateMinutes(steps),
    shape,
    length,
    swatches,
    steps: steps.map((step) => describeStep(step, names.get(step.swatchId) ?? '')),
    nails: nails.map(({ frameId, finger }) => ({ finger, layers: layersFor(steps, frameId) })),
  };
}
