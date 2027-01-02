import { markProblems } from '@/domain/markProblems';
import { parseNailDrawing } from './index';

const snowman = {
  finger: 'index',
  base: 'cream',
  shapes: [
    {
      kind: 'dot',
      color: 'black',
      radius: 0.4,
      at: [
        [5, 1],
        [5, 2],
      ],
    },
    {
      kind: 'line',
      color: 'twig brown',
      width: 0.3,
      points: [
        [1, 2],
        [2, 3],
        [3, 5],
      ],
    },
    {
      kind: 'area',
      color: 'black',
      points: [
        [2, 5],
        [6, 5],
        [6, 6],
      ],
      sharp: true,
    },
  ],
};
const drawing = {
  colors: [
    { name: 'cream', hex: '#e6e0d2' },
    { name: 'black', hex: '#15100D' },
    { name: 'twig brown', hex: '#7A5C3A' },
  ],
  nails: [snowman, { finger: 'ring', base: 'black', shapes: [] }],
};

/** The drawing with other shapes on its first nail. */
const withShapes = (...shapes: unknown[]) => ({ ...drawing, nails: [{ ...snowman, shapes }] });
const manyPoints = (count: number) => Array.from({ length: count }, () => [5, 5]);

describe('parseNailDrawing', () => {
  it('reads colours without a #, as some models write them', () => {
    const colors = drawing.colors.map(({ name, hex }) => ({ name, hex: hex.slice(1) }));
    expect(parseNailDrawing({ ...drawing, colors })).toEqual(parseNailDrawing(drawing));
  });

  it('turns rulers into nail space and shapes into marks', () => {
    expect(parseNailDrawing(JSON.parse(JSON.stringify(drawing)))).toEqual({
      colors: [
        { name: 'cream', hex: '#E6E0D2' },
        { name: 'black', hex: '#15100D' },
        { name: 'twig brown', hex: '#7A5C3A' },
      ],
      nails: [
        {
          finger: 'index',
          base: 'cream',
          shapes: [
            {
              color: 'black',
              mark: {
                kind: 'dots',
                radius: 0.04,
                centers: [
                  { x: 0.5, y: 0.1 },
                  { x: 0.5, y: 0.2 },
                ],
              },
            },
            {
              color: 'twig brown',
              mark: {
                kind: 'stroke',
                width: 0.03,
                sharp: false,
                points: [
                  { x: 0.1, y: 0.2 },
                  { x: 0.2, y: 0.3 },
                  { x: 0.3, y: 0.5 },
                ],
              },
            },
            {
              color: 'black',
              mark: {
                kind: 'contour',
                loops: [
                  [
                    { x: 0.2, y: 0.5 },
                    { x: 0.6, y: 0.5 },
                    { x: 0.6, y: 0.6 },
                  ],
                ],
              },
            },
          ],
        },
        { finger: 'ring', base: 'black', shapes: [] },
      ],
    });
  });

  it('draws an area with a smooth edge unless it is sharp', () => {
    const area = {
      kind: 'area',
      color: 'black',
      points: [
        [2, 5],
        [6, 5],
        [6, 6],
      ],
    };
    expect(parseNailDrawing(withShapes(area))?.nails[0]?.shapes[0]?.mark.kind).toBe('blob');
  });

  it('reads a fade as a full coat that melts away', () => {
    const fade = { kind: 'fade', color: 'black', from: 'tip', extent: 12 };
    expect(parseNailDrawing(withShapes(fade))?.nails[0]?.shapes).toEqual([
      { color: 'black', mark: { kind: 'fill' }, fade: { from: 'tip', extent: 1.2 } },
    ]);
  });

  it('pulls points that are far off the nail back to where the app can paint', () => {
    const line = {
      kind: 'line',
      color: 'black',
      width: 1,
      points: [
        [-9, 5],
        [40, 5],
      ],
    };
    const mark = parseNailDrawing(withShapes(line))!.nails[0]!.shapes[0]!.mark;
    expect(mark).toMatchObject({ points: [{ x: -0.2 }, { x: 1.2 }] });
    expect(markProblems(mark)).toEqual([]);
  });

  it('ignores extra properties', () => {
    expect(parseNailDrawing({ ...drawing, title: 'Snowman' })).toEqual(parseNailDrawing(drawing));
  });

  it.each([
    ['nothing', undefined],
    ['text', 'a snowman'],
    ['a missing part', { ...drawing, colors: undefined }],
    ['no nails', { ...drawing, nails: [] }],
    ['a finger twice', { ...drawing, nails: [snowman, snowman] }],
    ['two colours with one name', { ...drawing, colors: [...drawing.colors, drawing.colors[0]] }],
    ['a base that is not in the colours', { ...drawing, nails: [{ ...snowman, base: 'teal' }] }],
    ['a colour without a name', { ...drawing, colors: [{ name: ' ', hex: '#000000' }] }],
    [
      'a name that would break step text',
      { ...drawing, colors: [{ name: '{a}', hex: '#000000' }] },
    ],
    ['a colour that is not a hex code', { ...drawing, colors: [{ name: 'cream', hex: 'cream' }] }],
    [
      'a shape in an unknown colour',
      withShapes({ kind: 'dot', color: 'teal', radius: 1, at: [[5, 5]] }),
    ],
    ['an unknown shape', withShapes({ kind: 'star', color: 'black', radius: 1, at: [[5, 5]] })],
    ['a fade from nowhere', withShapes({ kind: 'fade', color: 'black', from: 'left', extent: 5 })],
    [
      'a fade without a length',
      withShapes({ kind: 'fade', color: 'black', from: 'tip', extent: 0 }),
    ],
    ['a dot without a place', withShapes({ kind: 'dot', color: 'black', radius: 1, at: [] })],
    ['a dot without a size', withShapes({ kind: 'dot', color: 'black', radius: 0, at: [[5, 5]] })],
    [
      'a point that is not a number',
      withShapes({ kind: 'dot', color: 'black', radius: 1, at: [[5, NaN]] }),
    ],
    [
      'an area of two points',
      withShapes({
        kind: 'area',
        color: 'black',
        points: [
          [1, 1],
          [2, 2],
        ],
      }),
    ],
    ['far too many points', withShapes({ kind: 'area', color: 'black', points: manyPoints(5000) })],
    [
      'far too many shapes',
      withShapes(
        ...Array.from({ length: 500 }, () => ({
          kind: 'dot',
          color: 'black',
          radius: 1,
          at: [[5, 5]],
        })),
      ),
    ],
  ])('rejects %s', (_, value) => {
    expect(parseNailDrawing(value)).toBeUndefined();
  });
});
