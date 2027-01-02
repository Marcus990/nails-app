import { stepText } from '@/domain/stepText';
import { FINGERS, type Finger } from '@/domain/types';
import { validateGuide } from '@/domain/validateGuide';

import {
  analyzeDrawing,
  buildPhotoGuide,
  mergeColors,
  parseNailDrawing,
  removeColor,
  type NailFrame,
  type PhotoAnalysis,
} from './index';

type Pair = [number, number];
const dot = (color: string, at: Pair[], radius = 0.5) => ({ kind: 'dot', color, radius, at });
const line = (color: string, points: Pair[], width = 0.4) => ({
  kind: 'line',
  color,
  width,
  points,
});
const area = (color: string, points: Pair[]) => ({ kind: 'area', color, points, sharp: true });
const block = (color: string, left: number, top: number, right: number, bottom: number) =>
  area(color, [
    [left, top],
    [right, top],
    [right, bottom],
    [left, bottom],
  ]);

const HEXES = { cream: '#E6E0D2', pink: '#E3A6AE', black: '#15100D', red: '#B3122D' };
const fade = (color: string, from: string, extent: number) => ({
  kind: 'fade',
  color,
  from,
  extent,
});
type Nail = { base: string; shapes?: object[] };

const frameFor = (finger: Finger): NailFrame => ({
  id: `frame-${finger}`,
  finger,
  center: { x: 0.5, y: 0.5 },
  width: 0.2,
  aspect: 1.5,
  rotation: 0,
});

/** Draws nails on the thumb, index finger and so on. */
function analyze(...nails: Nail[]): PhotoAnalysis {
  const drawing = parseNailDrawing({
    colors: Object.entries(HEXES).map(([name, hex]) => ({ name, hex })),
    nails: nails.map(({ base, shapes = [] }, index) => ({ finger: FINGERS[index], base, shapes })),
  })!;
  return analyzeDrawing({
    drawing,
    frames: nails.map((_, index) => frameFor(FINGERS[index]!)),
    shape: 'square',
  })!;
}

const nameOf = ({ palette }: PhotoAnalysis, id: string) =>
  palette.find((color) => color.id === id)?.name.toLowerCase();
/** Each step as the colours and techniques in it, such as "black lines, black dots". */
const outline = (analysis: PhotoAnalysis) =>
  analysis.steps.map(({ regions }) => {
    const work = regions.map(
      ({ swatchId, technique }) => `${nameOf(analysis, swatchId)} ${technique}`,
    );
    return [...new Set(work)].join(', ');
  });
const idOf = ({ palette }: PhotoAnalysis, name: string) =>
  palette.find((color) => color.name.toLowerCase() === name)!.id;
const build = (analysis: PhotoAnalysis) =>
  buildPhotoGuide({ analysis, id: 'x', title: 'x', shape: 'square', length: 'medium' });

describe('analyzeDrawing', () => {
  it('chooses the tool from the kind and size of each shape', () => {
    const shapes = [
      block('red', -1, -1, 11, 2.5),
      dot('black', [
        [3, 5],
        [5, 5],
      ]),
      line('pink', [
        [2, 7],
        [8, 7],
      ]),
    ];
    expect(outline(analyze({ base: 'cream', shapes }))).toEqual([
      'cream base',
      'red french-tip',
      'pink lines',
      'black dots',
    ]);
  });

  it('paints a roundish area with a brush instead of dotting it on', () => {
    const shapes = [block('red', 4, 5, 6, 6.4)];
    expect(outline(analyze({ base: 'cream', shapes }))).toEqual(['cream base', 'red details']);
  });

  it('paints a colour in one step on all nails', () => {
    const shapes = [dot('black', [[3, 5]]), dot('black', [[6, 6]])];
    const analysis = analyze({ base: 'cream', shapes }, { base: 'cream', shapes });
    expect(outline(analysis)).toEqual(['cream base', 'black dots']);
    expect(analysis.steps[1]?.regions).toHaveLength(4);
  });

  it('paints a colour in one step, whatever tools it needs', () => {
    const stripe = line('black', [
      [1, 2],
      [9, 2],
    ]);
    const analysis = analyze(
      { base: 'cream', shapes: [stripe, dot('red', [[5, 5]]), dot('black', [[5, 8]])] },
      { base: 'cream', shapes: [block('black', -1, 6, 11, 11)] },
    );
    expect(outline(analysis)).toEqual([
      'cream base',
      'black lines, black dots, black large-area',
      'red dots',
    ]);
  });

  it('paints all base coats in one step, as they are on different nails', () => {
    const analysis = analyze({ base: 'cream' }, { base: 'pink' }, { base: 'cream' });
    expect(outline(analysis)).toEqual(['cream base, pink base']);
    expect(analysis.steps[0]?.regions.map(({ finger }) => finger)).toEqual([
      'thumb',
      'index',
      'middle',
    ]);
  });

  it('paints what lies underneath first, however small it is', () => {
    const shapes = [
      dot('red', [[5, 5]], 1),
      line('black', [
        [1, 5],
        [9, 5],
      ]),
      line('black', [
        [1, 7],
        [9, 7],
      ]),
    ];
    expect(outline(analyze({ base: 'cream', shapes }))).toEqual([
      'cream base',
      'red dots',
      'black lines',
    ]);
  });

  it('comes back to a colour that lies both under and over another', () => {
    const shapes = [
      dot('black', [[5, 5]], 1.5),
      dot('red', [[5, 5]], 1),
      dot('black', [[5, 5]], 0.4),
    ];
    const analysis = analyze({ base: 'cream', shapes });
    expect(outline(analysis)).toEqual(['cream base', 'black dots', 'red dots', 'black dots']);
    expect(new Set(analysis.steps.map(({ id }) => id)).size).toBe(4);
    expect(validateGuide(build(analysis))).toEqual([]);
  });

  it('leaves out shapes that nobody would see', () => {
    const shapes = [dot('cream', [[5, 5]]), dot('red', [[-1.9, -1.9]], 0.2)];
    const analysis = analyze({ base: 'cream', shapes });
    expect(outline(analysis)).toEqual(['cream base']);
    expect(analysis.palette.map(({ name }) => name)).toEqual(['Cream']);
  });

  it('measures how much of the design each colour covers', () => {
    const analysis = analyze({ base: 'cream', shapes: [block('red', -1, 4, 11, 6)] });
    const [cream, red] = analysis.palette;
    expect(cream!.share + red!.share).toBeCloseTo(1);
    // A fifth of the height, and more of the area as the cuticle is rounded.
    expect(red!.share).toBeGreaterThan(0.2);
    expect(red!.share).toBeLessThan(0.25);
  });

  it('sponges on fades, and paints what lies on them afterwards', () => {
    // The dot lies where little is left of the red, but still has to wait for it.
    const shapes = [fade('red', 'tip', 15), dot('black', [[5, 8]])];
    const analysis = analyze({ base: 'cream', shapes }, { base: 'cream', shapes });
    expect(outline(analysis)).toEqual(['cream base', 'red fade', 'black dots']);
    const guide = build(analysis);
    expect(validateGuide(guide)).toEqual([]);
    expect(guide.steps[1]?.tools).toEqual(['sponge']);
    expect(guide.nails[0]?.layers[1]).toMatchObject({
      mark: { kind: 'fill' },
      fade: { from: 'tip', extent: 1.5 },
    });
  });

  it.each(['tip', 'cuticle'])('counts a fade from the %s as its colour up to halfway', (from) => {
    // The nails are 1.5 times as long as wide, so the fade is half gone in the middle.
    const analysis = analyze({ base: 'cream', shapes: [fade('red', from, 15)] });
    const red = analysis.palette.find(({ name }) => name === 'Red')!;
    expect(red.share).toBeGreaterThan(0.45);
    expect(red.share).toBeLessThan(0.55);
  });

  it('counts a glow in the middle as less than what is around it', () => {
    const analysis = analyze({ base: 'cream', shapes: [fade('red', 'center', 6)] });
    expect(analysis.palette.map(({ name }) => name)).toEqual(['Cream', 'Red']);
  });

  it('builds a valid guide that keeps the drawn shapes', () => {
    const shapes = [
      line('black', [
        [1, 2],
        [4, 5],
      ]),
    ];
    const guide = build(analyze({ base: 'cream', shapes }, { base: 'pink' }));
    expect(validateGuide(guide)).toEqual([]);
    expect(guide.nails[0]?.layers.map(({ mark }) => mark.kind)).toEqual(['fill', 'stroke']);
    expect(stepText(guide.steps[1]!.title, guide.swatches)).toBe('Draw the black lines');
  });

  it('counts the time for a nail once, however many shapes it has', () => {
    const at: Pair[] = [
      [2, 3],
      [5, 3],
      [8, 3],
      [2, 6],
      [5, 6],
      [8, 6],
    ];
    const together = build(analyze({ base: 'cream', shapes: [dot('red', at)] }));
    const apart = build(analyze({ base: 'cream', shapes: at.map((place) => dot('red', [place])) }));
    expect(apart.minutes).toBe(together.minutes);
  });

  it('gives nothing when a framed nail is not in the drawing', () => {
    const drawing = parseNailDrawing({
      colors: [{ name: 'red', hex: HEXES.red }],
      nails: [{ finger: 'index', base: 'red', shapes: [] }],
    })!;
    const shape = 'round';
    expect(analyzeDrawing({ drawing, frames: [frameFor('ring')], shape })).toBeUndefined();
    expect(analyzeDrawing({ drawing, frames: [frameFor('index')], shape })).toBeDefined();
  });

  it('reports outlines that cannot be used', () => {
    const drawing = { colors: [], nails: [] };
    expect(() => analyzeDrawing({ drawing, frames: [], shape: 'round' })).toThrow(
      expect.objectContaining({ code: 'no-frames' }),
    );
  });
});

describe('changing the colours of a drawing', () => {
  const shapes = [dot('black', [[3, 5]]), dot('red', [[6, 6]])];
  const analysis = analyze({ base: 'cream', shapes }, { base: 'red', shapes: [shapes[0]!] });

  it('merges a colour into another everywhere', () => {
    const merged = mergeColors(analysis, idOf(analysis, 'red'), idOf(analysis, 'black'));
    expect(outline(merged)).toEqual(['cream base, black base', 'black dots']);
    expect(validateGuide(build(merged))).toEqual([]);
  });

  it('removes the shapes of a colour and replaces it where it is the base', () => {
    const fewer = removeColor(analysis, idOf(analysis, 'red'));
    expect(outline(fewer)).not.toContain('red dots');
    expect(fewer.palette.map(({ name }) => name).sort()).toEqual(['Black', 'Cream']);
    expect(validateGuide(build(fewer))).toEqual([]);
  });

  it('keeps the last colour', () => {
    const plain = analyze({ base: 'red' });
    expect(() => removeColor(plain, idOf(plain, 'red'))).toThrow(
      expect.objectContaining({ code: 'last-color' }),
    );
  });
});
