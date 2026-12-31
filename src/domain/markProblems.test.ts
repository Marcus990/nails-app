import { EDGE_TOLERANCE, fadeProblems, markProblems, opacityProblems } from './markProblems';
import { FRENCH_STYLES, type Mark } from './types';

const center = { x: 0.5, y: 0.5 };
const triangle = [
  { x: 0, y: 0 },
  { x: 1, y: 0 },
  { x: 0.5, y: 1 },
];
const offNail = { x: 0.5, y: 1 + EDGE_TOLERANCE + 0.01 };

const VALID: { [K in Mark['kind']]: Extract<Mark, { kind: K }> } = {
  fill: { kind: 'fill' },
  french: { kind: 'french', depth: 0.3, style: 'smile' },
  dots: { kind: 'dots', centers: [center], radius: 0.1 },
  stroke: { kind: 'stroke', points: [center], width: 0.1 },
  flower: { kind: 'flower', center, radius: 0.2, petals: 3 },
  heart: { kind: 'heart', center, radius: 0.2 },
  star: { kind: 'star', center, radius: 0.2, points: 5 },
  bow: { kind: 'bow', center, radius: 0.2 },
  leaf: { kind: 'leaf', base: center, length: 0.3, angle: -45 },
  checks: { kind: 'checks', columns: 1 },
  bands: { kind: 'bands', direction: 'vertical', count: 1, width: 0.1 },
  blob: { kind: 'blob', points: triangle },
  contour: { kind: 'contour', loops: [triangle] },
};

describe('markProblems', () => {
  it.each(Object.values(VALID))('accepts a valid $kind', (mark) => {
    expect(markProblems(mark)).toEqual([]);
  });

  it.each(FRENCH_STYLES)('accepts the %s french style', (style) => {
    expect(markProblems({ ...VALID.french, style })).toEqual([]);
  });

  it.each<[Mark, string]>([
    [{ ...VALID.french, depth: 0 }, 'depth must be more than 0'],
    [{ ...VALID.dots, radius: -0.1 }, 'radius must be more than 0'],
    [{ ...VALID.dots, centers: [] }, 'number of centers must be at least 1'],
    [{ ...VALID.dots, centers: [center, offNail] }, 'some centers are off the nail'],
    [{ ...VALID.stroke, width: 0 }, 'width must be more than 0'],
    [{ ...VALID.stroke, points: [] }, 'number of points must be at least 1'],
    [{ ...VALID.stroke, points: [offNail] }, 'some points are off the nail'],
    [{ ...VALID.flower, petals: 2 }, 'petals must be at least 3'],
    [{ ...VALID.flower, radius: 0 }, 'radius must be more than 0'],
    [{ ...VALID.heart, radius: 0 }, 'radius must be more than 0'],
    [{ ...VALID.heart, center: offNail }, 'center is off the nail'],
    [{ ...VALID.star, radius: 0 }, 'radius must be more than 0'],
    [{ ...VALID.bow, radius: 0 }, 'radius must be more than 0'],
    [{ ...VALID.leaf, length: 0 }, 'length must be more than 0'],
    [{ ...VALID.leaf, base: offNail }, 'base is off the nail'],
    [{ ...VALID.leaf, angle: NaN }, 'angle must be a number'],
    [{ ...VALID.checks, columns: 0 }, 'columns must be at least 1'],
    [{ ...VALID.bands, count: 0 }, 'count must be at least 1'],
    [{ ...VALID.bands, width: 0 }, 'width must be more than 0'],
    [{ ...VALID.blob, points: triangle.slice(1) }, 'number of points must be at least 3'],
    [{ ...VALID.contour, loops: [] }, 'number of loops must be at least 1'],
    [
      { ...VALID.contour, loops: [triangle, triangle.slice(1)] },
      'number of loop points must be at least 3',
    ],
  ])('rejects %j', (mark, problem) => {
    expect(markProblems(mark)).toEqual([problem]);
  });

  it.each([NaN, Infinity, -Infinity])('rejects %p as a size, count or position', (value) => {
    expect(markProblems({ ...VALID.french, depth: value })).toHaveLength(1);
    expect(markProblems({ ...VALID.checks, columns: value })).toHaveLength(1);
    expect(markProblems({ ...VALID.heart, center: { x: value, y: 0.5 } })).toHaveLength(1);
  });

  it('lets points run off the nail up to the tolerance', () => {
    const edge = { x: -EDGE_TOLERANCE, y: 1 + EDGE_TOLERANCE };
    expect(markProblems({ ...VALID.stroke, points: [edge] })).toEqual([]);
  });
});

describe('opacityProblems', () => {
  it('accepts 0 to 1', () => {
    expect([0, 0.5, 1].flatMap(opacityProblems)).toEqual([]);
  });

  it.each([-0.1, 1.1, NaN])('rejects %p', (opacity) => {
    expect(opacityProblems(opacity)).toEqual(['opacity must be from 0 to 1']);
  });
});

describe('fadeProblems', () => {
  it('needs a positive extent', () => {
    expect(fadeProblems({ from: 'tip', extent: 0.5 })).toEqual([]);
    expect(fadeProblems({ from: 'tip', extent: 0 })).toEqual(['fade extent must be more than 0']);
    expect(fadeProblems({ from: 'tip', extent: NaN })).toHaveLength(1);
  });
});
