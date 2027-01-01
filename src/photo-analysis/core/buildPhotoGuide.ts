import { topCoat, withSafetyAdvice } from '@/domain/sharedSteps';
import type { Difficulty, Guide, NailArt, NailLength, NailShape, Step } from '@/domain/types';
import { TECHNIQUE_GUIDES } from './techniques';
import type { PaintingStep, PhotoAnalysis, Technique } from './types';

/** Typical time for one coat to cure or become touch dry, across gel and regular polish. */
const SETTING_MINUTES = 3;
const MINUTES_ROUNDING = 5;
const TOP_COAT_MINUTES_PER_NAIL = 0.5;

const FINISH = topCoat(
  'Brush a thin glossy top coat over every nail with light strokes, and seal the free edge. Make sure the colours have set fully first, so that they do not smear.',
);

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

function estimateMinutes(steps: PaintingStep[], nailCount: number): number {
  const minutes = steps.reduce(
    (sum, step) => {
      const { minutesPerNail, minutesPerPiece } = TECHNIQUE_GUIDES[step.technique];
      const nails = new Set(step.regions.map(({ frameId }) => frameId)).size;
      const painting = nails * minutesPerNail + countPieces(step) * minutesPerPiece;
      return sum + painting + SETTING_MINUTES;
    },
    nailCount * TOP_COAT_MINUTES_PER_NAIL + SETTING_MINUTES,
  );
  return Math.ceil(minutes / MINUTES_ROUNDING) * MINUTES_ROUNDING;
}

/** Names the colour by its swatch id, so the text still fits after the colour is changed. */
function describeStep({ id, technique, swatchId }: PaintingStep): Step {
  const guide = TECHNIQUE_GUIDES[technique];
  const color = `{${swatchId}}`;
  return {
    id,
    title: guide.title(color),
    instruction: guide.instruction(color),
    tip: guide.tip,
    tools: [guide.tool],
    needsSetting: true,
  };
}

/** The painting steps, with the advice and the finish that every guide has. */
function describeSteps(steps: PaintingStep[]): Step[] {
  const painting = steps
    .map(describeStep)
    .map((step, index) => (index === 0 ? { ...step, tip: withSafetyAdvice(step.tip) } : step));
  return [...painting, FINISH];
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
  return {
    id,
    title,
    source: 'photo',
    difficulty: rateDifficulty(steps),
    minutes: estimateMinutes(steps, nails.length),
    shape,
    length,
    swatches,
    steps: describeSteps(steps),
    nails: nails.map(({ frameId, finger }) => ({ finger, layers: layersFor(steps, frameId) })),
  };
}
