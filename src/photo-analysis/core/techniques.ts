import type { Tool } from '@/domain/types';
import type { ShapeFeatures } from './shapeFeatures';
import type { Technique } from './types';

type TechniqueGuide = {
  tool: Tool;
  /** `color` is a swatch reference that `stepText` turns into a name. */
  title: (color: string) => string;
  instruction: (color: string) => string;
  /** The same work in a few words, for a step that uses several techniques. */
  task: string;
  tip: string;
  /** Working time per nail and per separate shape, without setting time. */
  minutesPerNail: number;
  minutesPerPiece: number;
};

export const TECHNIQUE_GUIDES: Record<Technique, TechniqueGuide> = {
  base: {
    tool: 'polish-brush',
    title: (color) => `Paint the ${color} base`,
    instruction: (color) =>
      `Cover the whole nail with two thin coats of ${color}. Let the first coat set before you add the second.`,
    task: 'cover the whole nail with the polish bottle brush',
    tip: 'Leave a hair-thin gap at the cuticle so the polish does not touch the skin.',
    minutesPerNail: 2,
    minutesPerPiece: 0,
  },
  fade: {
    tool: 'sponge',
    title: (color) => `Fade in the ${color}`,
    instruction: (color) =>
      `Dab ${color} onto a small makeup sponge and blot it on paper. Start where the colour is strongest in the picture, and tap towards where it ends with less and less pressure. Build it up in two or three sheer layers.`,
    task: 'tap on the soft fade with a small sponge',
    tip: 'Hard edge? Tap over it with a clean corner of the sponge while it is still wet.',
    minutesPerNail: 2,
    minutesPerPiece: 0,
  },
  'french-tip': {
    tool: 'liner-brush',
    title: (color) => `Paint the ${color} tips`,
    instruction: (color) =>
      `Draw the edge of the tip in ${color} with a thin brush, from one side to the other. Then fill in up to the free edge with a thin coat.`,
    task: 'paint the tips with a thin liner brush',
    tip: 'Clean the line with a flat brush dipped in remover before the polish sets.',
    minutesPerNail: 2,
    minutesPerPiece: 0,
  },
  dots: {
    tool: 'dotting-tool',
    title: (color) => `Add the ${color} dots`,
    instruction: (color) =>
      `Dip a dotting tool in ${color} and touch it straight down for each dot. Pick up fresh polish often to keep the dots the same size.`,
    task: 'add the dots with a dotting tool',
    tip: 'Let dots set for longer than a flat coat, because they are thicker.',
    minutesPerNail: 0.5,
    minutesPerPiece: 0.2,
  },
  lines: {
    tool: 'liner-brush',
    title: (color) => `Draw the ${color} lines`,
    instruction: (color) =>
      `Load a liner brush lightly with ${color}. Pull each line in one slow stroke, resting your hand on the table.`,
    task: 'draw the lines with a thin liner brush',
    tip: 'If a line wobbles, straighten its edge with a clean brush dipped in remover.',
    minutesPerNail: 1,
    minutesPerPiece: 0.75,
  },
  'large-area': {
    tool: 'polish-brush',
    title: (color) => `Fill in the ${color} areas`,
    instruction: (color) =>
      `Trace the edge of each area in ${color}, then fill it with a thin coat. Add a second thin coat if the colour below shows through.`,
    task: 'fill in the large areas with the polish bottle brush',
    tip: 'Work from the edge inwards, so polish does not pool along the line.',
    minutesPerNail: 1,
    minutesPerPiece: 1,
  },
  details: {
    tool: 'detail-brush',
    title: (color) => `Add the ${color} details`,
    instruction: (color) =>
      `Use the tip of a detail brush to paint the small shapes in ${color}. Outline each one first, then fill it in thinly.`,
    task: 'paint the small shapes with a small detail brush',
    tip: 'Wipe the brush between shapes to keep the edges clean.',
    minutesPerNail: 0.5,
    minutesPerPiece: 0.75,
  },
};

type Requirement = { [Feature in keyof ShapeFeatures]?: { min?: number; max?: number } };

/** Checked in order; the first technique whose requirements are all met is used. */
const RULES: readonly { technique: Technique; needs: Requirement }[] = [
  {
    technique: 'french-tip',
    needs: { tipCoverage: { min: 0.75 }, tipHalfShare: { min: 0.8 }, areaShare: { max: 0.5 } },
  },
  { technique: 'dots', needs: { dotShare: { min: 0.7 } } },
  { technique: 'lines', needs: { lineShare: { min: 0.6 } } },
  { technique: 'large-area', needs: { areaShare: { min: 0.12 } } },
  { technique: 'details', needs: {} },
];

const FEATURES = [
  'areaShare',
  'pieceCount',
  'dotShare',
  'lineShare',
  'tipCoverage',
  'tipHalfShare',
] as const satisfies readonly (keyof ShapeFeatures)[];

function meets(features: ShapeFeatures, needs: Requirement): boolean {
  return FEATURES.every((feature) => {
    const { min = -Infinity, max = Infinity } = needs[feature] ?? {};
    return features[feature] >= min && features[feature] <= max;
  });
}

export function chooseTechnique(features: ShapeFeatures): Technique {
  return RULES.find(({ needs }) => meets(features, needs))?.technique ?? 'details';
}
