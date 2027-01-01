import { analyzeNails, mergeColors, removeColor, type PhotoAnalysis } from './index';
import { dots, frenchTip, paintNails } from './testing/paintNails';

const spots = [
  { x: 0.3, y: 0.6 },
  { x: 0.7, y: 0.7 },
];
const analysis = analyzeNails({
  ...paintNails([
    { base: '#F3C6CF', paints: [frenchTip('#FAFAFA', 0.3), dots('#1B2A4A', spots, 0.07)] },
    { base: '#B3122D' },
  ]),
  shape: 'square',
  detail: 'balanced',
});

const names = ({ palette }: PhotoAnalysis) => palette.map(({ name }) => name).sort();
const idOf = (name: string) => analysis.palette.find((color) => color.name === name)!.id;
const colorsIn = ({ steps }: PhotoAnalysis) =>
  steps.flatMap(({ regions }) => [...new Set(regions.map(({ swatchId }) => swatchId))]);
const [pink, white, navy, red] = ['Milky pink', 'White', 'Navy', 'Cherry red'].map(idOf) as [
  string,
  string,
  string,
  string,
];

describe('removeColor', () => {
  it('grows the surrounding colour into the gap and drops the step', () => {
    const edited = removeColor(analysis, navy);
    expect(names(edited)).toEqual(['Cherry red', 'Milky pink', 'White']);
    expect(colorsIn(edited)).not.toContain(navy);
    expect(edited.palette.reduce((sum, { share }) => sum + share, 0)).toBeCloseTo(1);
  });

  it('repaints a nail that had no other colour in the most similar one', () => {
    const edited = removeColor(analysis, red);
    const bases = edited.steps.flatMap(({ regions }) =>
      regions.filter(({ technique }) => technique === 'base'),
    );
    expect(bases).toHaveLength(2);
    expect(names(edited)).not.toContain('Cherry red');
  });

  it('refuses to remove the last colour', () => {
    const single = [navy, white, red].reduce(removeColor, analysis);
    expect(() => removeColor(single, pink)).toThrow(
      expect.objectContaining({ code: 'last-color' }),
    );
  });
});

describe('mergeColors', () => {
  it('turns one colour into the other', () => {
    const edited = mergeColors(analysis, navy, white);
    expect(names(edited)).toEqual(['Cherry red', 'Milky pink', 'White']);
    expect(colorsIn(edited).filter((color) => color === white)).toHaveLength(1);
  });

  it('changes nothing when both colours are the same', () => {
    expect(mergeColors(analysis, navy, navy)).toEqual(analysis);
  });
});

it('never changes the analysis it is given', () => {
  const before = structuredClone(analysis);
  removeColor(analysis, navy);
  mergeColors(analysis, navy, white);
  expect(analysis).toEqual(before);
});

it('rejects a colour that is not in use', () => {
  const edited = removeColor(analysis, navy);
  const unknown = expect.objectContaining({ code: 'unknown-color' });
  expect(() => removeColor(edited, navy)).toThrow(unknown);
  expect(() => mergeColors(edited, pink, 'missing')).toThrow(unknown);
});
