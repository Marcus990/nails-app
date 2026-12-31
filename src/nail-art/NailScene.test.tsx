import type { Layer, Mark } from '@/domain/types';
import { contrastRatio, darkColors, lightColors } from '@/theme';

import { nailSize } from './geometry';
import { NailScene, type NailSceneProps } from './NailScene';
import { drawOffscreen, type Pixel } from './testing/drawOffscreen';

const WIDTH = 100;
const size = nailSize('medium', WIDTH);
const swatches = [
  { id: 'blue', name: 'Blue', hex: '#0000FF' },
  { id: 'red', name: 'Red', hex: '#FF0000' },
];
const FILL: Mark = { kind: 'fill' };
const base: Layer = { stepId: 'base', swatchId: 'blue', mark: FILL };
/** Away from the light streak, the darker sides and the middle of the nail. */
const right = { x: 0.65, y: 0.5 };
const dot: Layer = {
  stepId: 'dot',
  swatchId: 'red',
  mark: { kind: 'dots', centers: [right], radius: 0.1 },
};

async function draw(props: Partial<NailSceneProps>) {
  const drawing = await drawOffscreen(
    <NailScene
      shape="round"
      length="medium"
      swatches={swatches}
      width={WIDTH}
      layers={[base, dot]}
      {...props}
    />,
    size,
  );
  return (x: number, y: number) => drawing.pixelAt(x * size.width, y * size.height);
}

function toHex({ red, green, blue }: Pixel): string {
  return `#${[red, green, blue].map((value) => value.toString(16).padStart(2, '0')).join('')}`;
}

const BLUE: Pixel = { red: 0, green: 0, blue: 255, alpha: 255 };
const RED: Pixel = { red: 255, green: 0, blue: 0, alpha: 255 };

describe('NailScene', () => {
  it('paints layers in order and clips them to the nail', async () => {
    const at = await draw({});
    expect(at(right.x, right.y)).toEqual(RED);
    expect(at(0.65, 0.8)).toEqual(BLUE);
    expect(at(0.01, 0.01).alpha).toBe(0);
  });

  it('stops at the given step', async () => {
    const at = await draw({ throughStepId: 'base', stepIds: ['base', 'dot'] });
    expect(at(right.x, right.y)).toEqual(BLUE);
  });

  it('shows a bare nail before the first coat', async () => {
    const at = await draw({ layers: [] });
    expect(at(right.x, right.y).alpha).toBe(255);
  });

  it('mixes a translucent layer with the one below', async () => {
    const at = await draw({ layers: [base, { ...dot, opacity: 0.5 }] });
    const { red, blue } = at(right.x, right.y);
    expect(red).toBeGreaterThan(100);
    expect(blue).toBeGreaterThan(100);
  });

  it.each([
    ['tip', { x: 0.65, y: 0.05 }, { x: 0.65, y: 0.8 }],
    ['cuticle', { x: 0.65, y: 0.95 }, { x: 0.65, y: 0.2 }],
    ['center', { x: 0.52, y: 0.5 }, { x: 0.65, y: 0.9 }],
  ] as const)('fades a layer out from the %s', async (from, strong, faint) => {
    const at = await draw({
      layers: [base, { ...dot, mark: FILL, fade: { from, extent: 0.6 } }],
    });
    expect(at(strong.x, strong.y).red).toBeGreaterThan(200);
    expect(at(faint.x, faint.y).red).toBe(0);
  });

  it('cuts holes in traced contours', async () => {
    const square = (inset: number) => [
      { x: 0.65 - inset, y: 0.5 - inset },
      { x: 0.65 + inset, y: 0.5 - inset },
      { x: 0.65 + inset, y: 0.5 + inset },
      { x: 0.65 - inset, y: 0.5 + inset },
    ];
    const mark: Mark = { kind: 'contour', loops: [square(0.12), square(0.04)] };
    const at = await draw({ layers: [base, { ...dot, mark }] });
    expect(at(0.65, 0.5)).toEqual(BLUE);
    expect(at(0.65, 0.42)).toEqual(RED);
  });

  it('leaves no gap where a fan of leaves meets', async () => {
    const center = { x: 0.5, y: 0.5 };
    const leaves = [-75, -37.5, 0, 37.5, 75].map((angle): Layer => ({
      ...dot,
      mark: { kind: 'leaf', base: center, length: 0.4, angle },
    }));
    const at = await draw({ layers: [base, ...leaves] });
    // From just past the point where they meet to the middle of the leaf that points to the tip.
    [0.01, 0, -0.02, -0.05, -0.1].forEach((y) => expect(at(center.x, center.y + y)).toEqual(RED));
  });

  it('flips left and right when mirrored', async () => {
    const at = await draw({ mode: 'outline', mirrored: true, outlineColor: '#FF0000' });
    expect(at(1 - right.x - 0.1, right.y).alpha).toBeGreaterThan(0);
    expect(at(right.x + 0.1, right.y).alpha).toBe(0);
  });

  it('draws only lines in outline mode', async () => {
    const at = await draw({ mode: 'outline', outlineColor: '#FF0000' });
    expect(at(right.x, right.y).alpha).toBe(0);
    expect(at(right.x + 0.1, right.y).alpha).toBeGreaterThan(0);
    expect(at(0.005, 0.5)).toEqual(RED);
  });

  it('traces the marks of the highlighted step', async () => {
    const edge = { x: right.x + 0.1, y: right.y };
    const plain = await draw({ highlightColor: '#00FF00' });
    const highlighted = await draw({ highlightColor: '#00FF00', highlightStepId: 'dot' });
    expect(plain(edge.x, edge.y).green).toBe(0);
    expect(highlighted(edge.x, edge.y).green).toBe(255);
    expect(highlighted(right.x, right.y)).toEqual(RED);
  });

  describe.each([
    ['pale', '#FFF8E7'],
    ['dark', '#1F1330'],
  ])('on %s polish', (_tone, polish) => {
    const sameColour = [
      { id: 'blue', name: 'Base', hex: polish },
      { id: 'red', name: 'Mark', hex: polish },
    ];
    /** The strongest contrast with the polish on a line across the edge of the mark. */
    async function edgeContrast(props: Partial<NailSceneProps>) {
      const at = await draw({ swatches: sameColour, ...props });
      const across = Array.from({ length: 11 }, (_, index) => right.x + 0.05 + index * 0.01);
      return Math.max(...across.map((x) => contrastRatio(toHex(at(x, right.y)), polish)));
    }

    it.each([
      ['by default', {}],
      ['with a pale theme outline', { outlineColor: '#F6F2FC' }],
      ['in a pale colour', { highlightColor: '#F6F2FC' }],
      ['in a dark colour', { highlightColor: '#1F1330' }],
    ])('keeps the highlight visible %s', async (_case, props) => {
      expect(await edgeContrast(props)).toBeLessThan(1.2);
      expect(await edgeContrast({ ...props, highlightStepId: 'dot' })).toBeGreaterThan(4.5);
    });
  });

  it.each([
    ['dark', '#140D1F', darkColors, 3],
    ['light', '#FFFFFF', lightColors, 1.25],
  ])(
    'separates %s polish from a surface of the same tone',
    async (_tone, polish, colors, contrast) => {
      const at = await draw({
        swatches: [{ id: 'blue', name: 'Base', hex: polish }],
        outlineColor: colors.text,
      });
      expect(contrastRatio(polish, colors.surface)).toBeLessThan(1.2);
      expect(contrastRatio(toHex(at(0.005, 0.5)), colors.surface)).toBeGreaterThan(contrast);
    },
  );

  it('skips a layer whose colour is missing', async () => {
    const at = await draw({ layers: [base, { ...dot, swatchId: 'missing' }] });
    expect(at(right.x, right.y)).toEqual(BLUE);
  });
});
