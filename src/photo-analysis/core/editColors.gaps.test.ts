import { hexToLab } from './color';
import { UNKNOWN } from './grid';
import { removeColor } from './index';
import { assembleAnalysis } from './planSteps';
import type { PhotoAnalysis } from './types';

const WIDTH = 40;
const HEIGHT = 60;

/** Colour of a cell, by its position in cells. */
type Drawing = (x: number, y: number) => string;

/** An analysis of nails drawn cell by cell, so that every cell has a known right answer. */
function analysisOf(colors: Record<string, string>, drawings: Drawing[]): PhotoAnalysis {
  const names = Object.keys(colors);
  const fingers = ['index', 'middle', 'ring'] as const;
  return assembleAnalysis(
    names.map((name) => {
      const hex = colors[name] ?? '';
      return { id: name, name, hex, lab: hexToLab(hex) };
    }),
    drawings.map((draw, nail) => ({
      frameId: `frame-${nail}`,
      finger: fingers[nail] ?? 'thumb',
      gridWidth: WIDTH,
      labels: Uint8Array.from({ length: WIDTH * HEIGHT }, (_, cell) =>
        names.indexOf(draw(cell % WIDTH, Math.floor(cell / WIDTH))),
      ),
    })),
  );
}

/** Share of a nail showing each colour. */
function sharesOn(analysis: PhotoAnalysis, nail: number): Record<string, number> {
  if (analysis.source !== 'traced') throw new Error('Expected a traced analysis');
  const { colors, nails } = analysis;
  const labels = nails[nail]?.labels ?? new Uint8Array();
  const shares: Record<string, number> = {};
  labels.forEach((label) => {
    const id = label === UNKNOWN ? 'none' : (colors[label]?.id ?? 'none');
    shares[id] = (shares[id] ?? 0) + 1 / labels.length;
  });
  return shares;
}

const isInDot = (x: number, y: number) => (x % 14) - 7 > -4 && (x % 14) - 7 < 4 && y % 20 < 7;

describe('removing a misread background', () => {
  const COLORS = { red: '#96211F', white: '#CDBCAB', tan: '#A78D6E' };
  const analysis = analysisOf(COLORS, [
    (x, y) => (isInDot(x, y) ? 'red' : 'white'),
    (x, y) => (isInDot(x, y) ? 'red' : 'tan'),
  ]);

  it('takes the most similar colour and leaves the dots on it alone', () => {
    const edited = removeColor(analysis, 'tan');
    expect(sharesOn(edited, 1)).toEqual(sharesOn(analysis, 0));
  });
});

describe('removing a patch', () => {
  it('is filled mostly by the neighbour that looks like it, not by a dark shape', () => {
    // Shaded skin beside bare nail, with a black shape along the edge between them.
    const analysis = analysisOf({ tan: '#AF9080', brown: '#744533', black: '#0F0D0B' }, [
      (x, y) => {
        if (y >= 25 && y < 35 && x >= 8 && x < 32) return 'black';
        return x < 16 ? 'brown' : 'tan';
      },
    ]);
    const before = sharesOn(analysis, 0);
    const after = sharesOn(removeColor(analysis, 'brown'), 0);
    const gainOfTan = (after.tan ?? 0) - (before.tan ?? 0);
    expect(gainOfTan).toBeGreaterThan(0.75 * (before.brown ?? 0));
  });

  it('keeps small shapes beside shine from spreading into it', () => {
    const analysis = analysisOf({ orange: '#F23F27', purple: '#A00030', shine: '#F5866D' }, [
      (x, y) => {
        if (x >= 10 && x < 16 && y % 20 >= 8 && y % 20 < 14) return 'purple';
        return x < 12 ? 'shine' : 'orange';
      },
    ]);
    const purple = sharesOn(analysis, 0).purple ?? 0;
    const edited = removeColor(analysis, 'shine');
    expect(sharesOn(edited, 0).purple).toBeLessThan(purple * 1.5);
  });

  it('does not bring in a colour from another nail', () => {
    const analysis = analysisOf({ red: '#B61D4C', white: '#FAFAFA', shine: '#E9DDE0' }, [
      (x) => (x >= 18 && x < 23 ? 'shine' : 'red'),
      () => 'white',
    ]);
    expect(sharesOn(removeColor(analysis, 'shine'), 0)).toEqual({ red: expect.closeTo(1) });
  });

  it('is shared evenly by equally similar neighbours', () => {
    const analysis = analysisOf({ left: '#808080', right: '#808080', gap: '#C02020' }, [
      (x) => (x < 15 ? 'left' : x < 25 ? 'gap' : 'right'),
    ]);
    const shares = sharesOn(removeColor(analysis, 'gap'), 0);
    expect(shares.left).toBeCloseTo(0.5);
    expect(shares.right).toBeCloseTo(0.5);
  });
});
