import { guides } from '@/catalogue';

import { hexToHsb, hsbToHex } from './hsb';
import { nameColour } from './nameColour';
import { closestFamily, findPolish, POLISH_FAMILIES } from './polishes';

const shades = POLISH_FAMILIES.flatMap(({ polishes }) => polishes);

describe('hue, saturation and brightness', () => {
  it.each([
    ['#FF0000', { hue: 0, saturation: 100, brightness: 100 }],
    ['#FFFF00', { hue: 60, saturation: 100, brightness: 100 }],
    ['#00FF00', { hue: 120, saturation: 100, brightness: 100 }],
    ['#0000FF', { hue: 240, saturation: 100, brightness: 100 }],
    ['#FF00FF', { hue: 300, saturation: 100, brightness: 100 }],
    ['#FFFFFF', { hue: 0, saturation: 0, brightness: 100 }],
    ['#000000', { hue: 0, saturation: 0, brightness: 0 }],
  ])('converts %s both ways', (hex, hsb) => {
    expect(hexToHsb(hex)).toEqual(hsb);
    expect(hsbToHex(hsb)).toBe(hex);
  });

  it('returns every catalogue and palette colour unchanged', () => {
    const swatches = guides.flatMap((guide) => guide.swatches);
    [...shades, ...swatches].forEach(({ hex }) =>
      expect(hsbToHex(hexToHsb(hex))).toBe(hex.toUpperCase()),
    );
  });

  it('reads lower case and clamps values outside the range', () => {
    expect(hsbToHex(hexToHsb('#b3122d'))).toBe('#B3122D');
    expect(hsbToHex({ hue: 400, saturation: 140, brightness: 120 })).toBe('#FF0000');
    expect(hsbToHex({ hue: -5, saturation: -1, brightness: -1 })).toBe('#000000');
  });
});

describe('polishes', () => {
  it('are valid colours without repeats', () => {
    shades.forEach(({ hex }) => expect(hex).toMatch(/^#[0-9A-F]{6}$/));
    expect(new Set(shades.map(({ hex }) => hex)).size).toBe(shades.length);
    expect(new Set(shades.map(({ name }) => name)).size).toBe(shades.length);
  });

  it('are found by colour', () => {
    expect(findPolish('#c8102e')?.name).toBe('Classic red');
    expect(findPolish('#C8102F')).toBeUndefined();
  });

  it.each([
    ['#C3122F', 'Reds'],
    ['#24425F', 'Blues'],
    ['#FFFFFF', 'Neutrals'],
    ['#4F8A45', 'Greens'],
  ])('opens %s in %s', (hex, family) => expect(closestFamily(hex)).toBe(family));
});

describe('nameColour', () => {
  it.each([
    ['#C8102E', 'Classic red'],
    ['#FE0000', 'Red'],
    ['#FFCCD2', 'Pale pink'],
    ['#8A5A2B', 'Brown'],
    ['#3A2412', 'Dark brown'],
    ['#102A66', 'Dark blue'],
    ['#BBDDEE', 'Pale blue'],
    ['#777777', 'Grey'],
    ['#FEFEFE', 'White'],
    ['#050005', 'Black'],
  ])('calls %s %s', (hex, name) => expect(nameColour(hex)).toBe(name));
});
