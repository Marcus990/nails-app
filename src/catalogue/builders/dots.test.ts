import { staggeredDots } from './dots';

function centersOf(mark: ReturnType<typeof staggeredDots>) {
  return mark.kind === 'dots' ? mark.centers : [];
}

describe('staggeredDots', () => {
  it('shifts alternate rows into the gaps', () => {
    const centers = centersOf(staggeredDots({ columns: 2, rows: 2, radius: 0.05 }));
    expect(centers.map(({ x }) => x)).toEqual([0.25, 0.75, 0.5]);
  });

  it('spreads rows between the given limits', () => {
    const centers = centersOf(
      staggeredDots({ columns: 1, rows: 3, radius: 0.05, from: 0.2, to: 0.6 }),
    );
    expect(centers.map(({ y }) => y)).toEqual([0.2, 0.6]);
  });

  it('places a single row at the start', () => {
    const centers = centersOf(staggeredDots({ columns: 1, rows: 1, radius: 0.05, from: 0.3 }));
    expect(centers).toEqual([{ x: 0.5, y: 0.3 }]);
  });
});
