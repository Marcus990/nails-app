import { hexToLab, labDistance, labToHex, polishDistance, rgbToLab, shineDistance } from './color';

describe('Lab conversion', () => {
  // Reference values for D65, from Bruce Lindbloom's colour calculator.
  it.each([
    ['#FFFFFF', [100, 0, 0]],
    ['#000000', [0, 0, 0]],
    ['#FF0000', [53.24, 80.09, 67.2]],
    ['#0000FF', [32.3, 79.19, -107.86]],
  ] as const)('converts %s', (hex, expected) => {
    expect(labDistance(hexToLab(hex), expected)).toBeLessThan(0.1);
  });

  it.each(['#F6CFD8', '#B3122D', '#1B2A4A', '#010203', '#FEFDFC'])('round-trips %s', (hex) => {
    expect(labToHex(hexToLab(hex))).toBe(hex);
  });

  it('clamps colours that a screen cannot show', () => {
    expect(labToHex([50, 200, 200])).toMatch(/^#[0-9A-F]{6}$/);
  });
});

describe('polishDistance', () => {
  /** Exposure scales linear light, so encode and decode around the factor. */
  function dimmed(channels: [number, number, number], exposure: number) {
    const scale = exposure ** (1 / 2.2);
    return rgbToLab(channels[0] * scale, channels[1] * scale, channels[2] * scale);
  }

  it('treats a shaded polish as closer than a different polish', () => {
    const red: [number, number, number] = [190, 30, 50];
    const shaded = polishDistance(rgbToLab(...red), dimmed(red, 0.7));
    expect(shaded).toBeLessThan(6);
    expect(shaded).toBeLessThan(labDistance(rgbToLab(...red), dimmed(red, 0.7)) / 2);
  });

  it('keeps white and milky pink apart', () => {
    expect(polishDistance(hexToLab('#FAFAFA'), hexToLab('#F3D9D4'))).toBeGreaterThan(9);
  });

  it('keeps black, grey and white apart', () => {
    const [black, grey, white] = ['#101010', '#808080', '#FAFAFA'].map(hexToLab);
    expect(polishDistance(black!, grey!)).toBeGreaterThan(15);
    expect(polishDistance(grey!, white!)).toBeGreaterThan(15);
  });
});

describe('shineDistance', () => {
  const distance = (color: string, polish: string) =>
    shineDistance(hexToLab(color), hexToLab(polish));

  // Colours measured on real photos.
  it.each([
    { name: 'white light on teal', color: '#B5E3E5', polish: '#5A9A8D' },
    { name: 'a metal shining in its own colour', color: '#F8EE76', polish: '#CDA63F' },
    { name: 'a very bright reflection', color: '#FEFFFE', polish: '#FB6836' },
  ])('is small for $name', ({ color, polish }) => {
    expect(distance(color, polish)).toBeLessThan(8);
  });

  it.each([
    { name: 'blue polish on black', color: '#4B9FC7', polish: '#261F27' },
    { name: 'pink polish on black', color: '#FCA5D0', polish: '#1F2524' },
    { name: 'yellow polish on brown', color: '#F6D98D', polish: '#341B1C' },
  ])('is large for $name', ({ color, polish }) => {
    expect(distance(color, polish)).toBeGreaterThan(16);
  });
});
