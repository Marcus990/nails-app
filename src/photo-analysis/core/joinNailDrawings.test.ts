import { joinNailDrawings, parseNailDrawing } from './index';

type Colors = Record<string, string>;
const fingers = ['index', 'middle', 'ring', 'pinky', 'thumb'];

/** One nail with the first colour as its base and a dot in each of the others. */
function nail(colors: Colors, index: number) {
  const [base, ...others] = Object.keys(colors);
  return {
    colors: Object.entries(colors).map(([name, hex]) => ({ name, hex })),
    nails: [
      {
        finger: fingers[index],
        base,
        shapes: others.map((color) => ({ kind: 'dot', color, radius: 1, at: [[5, 5]] })),
      },
    ],
  };
}
const join = (...nails: Colors[]) => parseNailDrawing(joinNailDrawings(nails.map(nail)));
const paletteOf = (...nails: Colors[]) => join(...nails)?.colors;

describe('joinNailDrawings', () => {
  it('makes one polish of a name that was read slightly differently', () => {
    const drawing = join({ red: '#B3122D' }, { Red: '#C01A30' }, { red: '#B8152E' });
    expect(drawing?.colors).toEqual([{ name: 'red', hex: '#B8152E' }]);
    expect(drawing?.nails.map(({ finger, base }) => [finger, base])).toEqual([
      ['index', 'red'],
      ['middle', 'red'],
      ['ring', 'red'],
    ]);
  });

  it('makes one polish of two names for nearly the same colour', () => {
    const drawing = join({ cream: '#F4F0E6' }, { black: '#111111', 'off white': '#F3EFE8' });
    expect(drawing?.colors.map(({ name }) => name)).toEqual(['cream', 'black']);
    expect(drawing?.nails[1]?.shapes[0]?.color).toBe('cream');
  });

  it('still knows a name after another name joined it', () => {
    const palette = paletteOf({ white: '#FFFFFF' }, { snow: '#FDFDFD' }, { white: '#DDE3EA' });
    expect(palette).toHaveLength(1);
  });

  it('keeps similar colours with different names apart', () => {
    expect(paletteOf({ white: '#F5F3EE' }, { 'pale pink': '#EFCAD0' })).toHaveLength(2);
  });

  it('never joins colours that one nail shows side by side, not even through another nail', () => {
    const two = { 'sky blue': '#55C2EB', blue: '#50BEE8' };
    expect(paletteOf(two)).toHaveLength(2);
    expect(paletteOf(two, { 'light blue': '#53C0EA' })).toHaveLength(2);
  });

  it('gives different colours of the same name their own names', () => {
    const drawing = join({ blue: '#1B2D62' }, { blue: '#8AD6F5' });
    expect(drawing?.colors.map(({ name }) => name)).toEqual(['blue', 'blue 2']);
    expect(drawing?.nails.map(({ base }) => base)).toEqual(['blue', 'blue 2']);
  });

  it('reads colours without a #', () => {
    expect(paletteOf({ red: 'B3122D' }, { red: '#B3122D' })).toEqual([
      { name: 'red', hex: '#B3122D' },
    ]);
  });

  it('has no drawing when one nail is unusable', () => {
    expect(joinNailDrawings([nail({ red: '#B3122D' }, 0), { colors: [] }])).toBeUndefined();
  });
});
