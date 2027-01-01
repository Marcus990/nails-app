import { stepText } from '@/domain/stepText';
import { validateGuide } from '@/domain/validateGuide';
import { NAIL_SHAPES, type Difficulty } from '@/domain/types';
import { analyzeNails, buildPhotoGuide, DETAILS, removeColor, type PhotoAnalysis } from './index';
import { dots, frenchTip, horizontalStripe, paintNails, type FakeNail } from './testing/paintNails';

const spots = [
  { x: 0.3, y: 0.6 },
  { x: 0.7, y: 0.7 },
];

const analyze = (nails: FakeNail[]) =>
  analyzeNails({ ...paintNails(nails, { noise: 5 }), shape: 'square', detail: 'balanced' });
const build = (analysis: PhotoAnalysis) =>
  buildPhotoGuide({ analysis, id: 'photo-1', title: 'My nails', shape: 'almond', length: 'long' });

const plain = analyze([{ base: '#B3122D' }]);
const busy = analyze([
  { base: '#F3C6CF', paints: [frenchTip('#FAFAFA', 0.3), dots('#1B2A4A', spots, 0.07)] },
  { base: '#1B2A4A', paints: [dots('#F3C6CF', spots, 0.07)] },
  { base: '#FAFAFA', paints: [horizontalStripe('#1B2A4A', 0.5, 0.06)] },
]);

describe('buildPhotoGuide', () => {
  it.each([
    ['a plain nail', plain],
    ['a busy set', busy],
    ['an edited set', removeColor(busy, busy.palette[1]!.id)],
  ])('builds a valid guide for %s', (_name, analysis) => {
    const guide = build(analysis);
    expect(validateGuide(guide)).toEqual([]);
    expect(guide).toMatchObject({ source: 'photo', shape: 'almond', length: 'long' });
  });

  it.each(NAIL_SHAPES.flatMap((shape) => DETAILS.map((detail) => [shape, detail] as const)))(
    'builds a valid guide from a rough photo of %s nails at %s detail',
    (shape, detail) => {
      const photo = paintNails(
        [
          // A crowded print in two colours, where shapes are small and run off the nail.
          {
            base: '#D8A979',
            rotation: 0.4,
            paints: [
              { hex: '#3A2218', covers: (x, y) => Math.sin(25 * x) * Math.sin(21 * y) > 0.3 },
              { hex: '#FAFAFA', covers: (x, y) => Math.sin(40 * x + 9 * y) > 0.8 },
            ],
          },
          // A fade, which has no painted edges at all.
          { base: '#2B6BD0', glare: ({ y }) => Math.max(0, 0.9 - y) },
        ],
        { noise: 20, blurRadius: 1, nailWidth: 70 },
      );
      const analysis = analyzeNails({ ...photo, shape, detail });
      expect(validateGuide(build(analysis))).toEqual([]);
    },
  );

  it('starts every nail with a full base coat', () => {
    build(busy).nails.forEach(({ layers }) => expect(layers[0]?.mark).toEqual({ kind: 'fill' }));
  });

  it('gives every step a tool, and text that names its current colour', () => {
    const { steps, swatches } = build(plain);
    const [step] = steps;
    expect(steps).toHaveLength(2);
    expect(step).toMatchObject({ tools: ['polish-brush'], needsSetting: true });
    expect(stepText(step!.title, swatches)).toBe('Paint the cherry red base');
    expect(stepText(step!.instruction, swatches)).toContain('two thin coats of cherry red');

    const recoloured = swatches.map((swatch) => ({ ...swatch, name: 'Navy' }));
    expect(stepText(step!.title, recoloured)).toBe('Paint the navy base');
  });

  it('names every base colour and every tool of a step', () => {
    const nails = analyze([
      { base: '#F3C6CF', paints: [frenchTip('#1B2A4A', 0.3)] },
      { base: '#FAFAFA', paints: [dots('#1B2A4A', spots, 0.07)] },
      { base: '#B3122D' },
    ]);
    const { steps, swatches } = build(nails);
    const text = steps.map(({ title, instruction }) => [
      stepText(title, swatches),
      stepText(instruction, swatches),
    ]);
    expect(steps.map(({ tools }) => tools)).toEqual([
      ['polish-brush'],
      ['liner-brush', 'dotting-tool'],
      ['polish-brush'],
    ]);
    expect(text[0]).toEqual([
      'Paint the base colours',
      expect.stringContaining('as in the picture: milky pink, white and cherry red.'),
    ]);
    expect(text[1]).toEqual([
      'Paint the navy shapes',
      'Do all of this in navy before you let it set: paint the tips with a thin liner brush, then add the dots with a dotting tool.',
    ]);
  });

  it('takes less time in one step than in two', () => {
    const tip = frenchTip('#1B2A4A', 0.3);
    const [one, two] = [dots('#1B2A4A', spots, 0.07), dots('#B3122D', spots, 0.07)].map((paint) =>
      build(
        analyze([
          { base: '#F3C6CF', paints: [tip] },
          { base: '#F3C6CF', paints: [paint] },
        ]),
      ),
    );
    expect(one!.steps.length).toBe(two!.steps.length - 1);
    expect(one!.minutes).toBeLessThanOrEqual(two!.minutes);
  });

  it('opens with the safety advice and ends with a top coat', () => {
    const { steps } = build(busy);
    expect(steps.filter(({ tip }) => tip?.includes('lamp time'))).toEqual([steps[0]]);
    expect(steps.at(-1)?.id).toBe('top-coat');
  });

  it('uses each colour name once', () => {
    const names = build(busy).swatches.map(({ name }) => name);
    expect(new Set(names).size).toBe(names.length);
  });

  it('takes longer for a busy set than for a plain nail', () => {
    expect(build(busy).minutes).toBeGreaterThan(build(plain).minutes);
  });
});

describe('difficulty', () => {
  const grid = (columns: readonly number[], rows: readonly number[]) =>
    rows.flatMap((y) => columns.map((x) => ({ x, y })));
  const bars = (hex: string, heights: readonly number[]) =>
    heights.map((y) => horizontalStripe(hex, y, 0.06));
  const rate = (...nails: FakeNail[]) => build(analyze(nails)).difficulty;
  const striped: FakeNail = {
    base: '#FAFAFA',
    paints: bars('#1B2A4A', [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9]),
  };

  it.each<[string, FakeNail, Difficulty]>([
    ['one colour', { base: '#B3122D' }, 'easy'],
    ['one stripe', { base: '#FAFAFA', paints: bars('#1B2A4A', [0.5]) }, 'easy'],
    ['a few dots', { base: '#1B2A4A', paints: [dots('#F3C6CF', spots, 0.07)] }, 'easy'],
    ['a French tip', { base: '#F3C6CF', paints: [frenchTip('#FAFAFA', 0.3)] }, 'medium'],
    ['many stripes', striped, 'advanced'],
  ])('rates %s by its brushwork', (_, nail, difficulty) => {
    expect(rate(nail)).toBe(difficulty);
  });

  it('does not rise with the number of colours', () => {
    const places = grid([0.3, 0.7], [0.25, 0.5, 0.75]);
    const dotted = (colors: readonly string[]): FakeNail => ({
      base: '#FAFAFA',
      paints: places.map((place, index) => dots(colors[index % colors.length]!, [place], 0.08)),
    });
    expect(rate(dotted(['#1B2A4A']))).toBe('easy');
    expect(rate(dotted(['#1B2A4A', '#B3122D', '#E8B04A']))).toBe('easy');
  });

  it('is that of the hardest nail, however plain the others are', () => {
    const plainNail: FakeNail = { base: '#FAFAFA' };
    expect(rate(plainNail, plainNail, striped, plainNail)).toBe('advanced');
  });
});
