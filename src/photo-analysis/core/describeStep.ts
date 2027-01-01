import type { Step } from '@/domain/types';

import { TECHNIQUE_GUIDES } from './techniques';
import { TECHNIQUES, type PaintingStep, type Technique } from './types';

type StepWords = Pick<Step, 'title' | 'instruction'>;

/** The techniques of a step, in the order to use them. */
export function techniquesIn({ regions }: PaintingStep): Technique[] {
  const used = new Set(regions.map(({ technique }) => technique));
  return TECHNIQUES.filter((technique) => used.has(technique));
}

/** "a", "a and b", or "a, b and c". */
function listWords(words: readonly string[], separator = ', ', last = ' and '): string {
  const start = words.slice(0, -1).join(separator);
  return [start, ...words.slice(-1)].filter(Boolean).join(last);
}

/** Only base coats have several colours in one step. */
const baseColors = (colors: readonly string[]): StepWords => ({
  title: 'Paint the base colours',
  instruction: `Give each nail two thin coats of its own colour, as in the picture: ${listWords(colors)}. Let the first coat set before you add the second.`,
});

const mixedShapes = (color: string, techniques: readonly Technique[]): StepWords => ({
  title: `Paint the ${color} shapes`,
  instruction: `Do all of this in ${color} before you let it set: ${listWords(
    techniques.map((technique) => TECHNIQUE_GUIDES[technique].task),
    ', then ',
    ', then ',
  )}.`,
});

function wordsFor(colors: readonly string[], techniques: readonly Technique[]): StepWords {
  const [color = ''] = colors;
  const [technique = 'details'] = techniques;
  if (colors.length > 1) return baseColors(colors);
  if (techniques.length > 1) return mixedShapes(color, techniques);
  const guide = TECHNIQUE_GUIDES[technique];
  return { title: guide.title(color), instruction: guide.instruction(color) };
}

/** Names colours by their swatch id, so the text still fits after a colour is changed. */
export function describeStep(step: PaintingStep): Step {
  const techniques = techniquesIn(step);
  const guides = techniques.map((technique) => TECHNIQUE_GUIDES[technique]);
  const colors = [...new Set(step.regions.map(({ swatchId }) => `{${swatchId}}`))];
  return {
    id: step.id,
    ...wordsFor(colors, techniques),
    tip: guides[0]?.tip,
    tools: [...new Set(guides.map(({ tool }) => tool))],
    needsSetting: true,
  };
}
