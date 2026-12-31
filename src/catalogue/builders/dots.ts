import type { Mark, Point } from '@/domain/types';

type StaggeredDots = {
  /** Dots in each full row. Every second row sits in the gaps and has one dot fewer. */
  columns: number;
  rows: number;
  radius: number;
  /** Rows start and end at these y positions. */
  from?: number;
  to?: number;
};

export function dots(centers: Point[], radius: number): Mark {
  return { kind: 'dots', centers, radius };
}

/** An even polka-dot pattern in which alternate rows are shifted by half a gap. */
export function staggeredDots({
  columns,
  rows,
  radius,
  from = 0.1,
  to = 0.9,
}: StaggeredDots): Mark {
  const rowGap = rows > 1 ? (to - from) / (rows - 1) : 0;
  const centers = Array.from({ length: rows }, (_, row) => {
    const isShifted = row % 2 === 1;
    const count = isShifted ? columns - 1 : columns;
    const firstX = (isShifted ? 1 : 0.5) / columns;
    return Array.from({ length: count }, (_, column) => ({
      x: firstX + column / columns,
      y: from + row * rowGap,
    }));
  }).flat();
  return dots(centers, radius);
}
