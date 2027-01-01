import type { FrenchStyle, Mark, Point } from '@/domain/types';

import {
  circle,
  closeContour,
  mapContour,
  placeContour,
  polygon,
  rectangle,
  toSvgPath,
  type Contour,
  type Segment,
} from './contour';
import { toPixels, type Size } from './coordinates';
import { BOW, flower, HEART, LEAF, star } from './motifs';
import { smoothContour } from './smoothCurve';
import { strokeOutline } from './strokeOutline';

type MarkKind = Mark['kind'];
type MarkByKind = { [K in MarkKind]: Extract<Mark, { kind: K }> };
type MarkOf<K extends MarkKind> = MarkByKind[K];
type BandDirection = MarkOf<'bands'>['direction'];

/** How much further a smile line reaches down the side walls than in the middle, in nail widths. */
const SMILE_DROP = 0.3;
/** Where a V tip starts on the side walls, as a share of its depth in the middle. */
const V_SIDE_SHARE = 0.35;
/** Where a side sweep starts on its shallow side, as a share of its full depth. */
const SWEEP_START_SHARE = 0.1;

/** Everything between the tip and a lower edge that runs from the right side wall to the left. */
function tipAbove(rightDepth: number, edge: readonly Segment[], width: number): Contour {
  return closeContour({
    start: { x: 0, y: 0 },
    segments: [{ to: { x: width, y: 0 } }, { to: { x: width, y: rightDepth } }, ...edge],
  });
}

function smileTip(depth: number, width: number): Contour {
  const side = depth + SMILE_DROP * width;
  // A cubic with level controls passes three quarters of the way from its ends to them.
  const control = side - (SMILE_DROP * width) / 0.75;
  const edge: Segment = {
    via: [
      { x: width * 0.78, y: control },
      { x: width * 0.22, y: control },
    ],
    to: { x: 0, y: side },
  };
  return tipAbove(side, [edge], width);
}

function vTip(depth: number, width: number): Contour {
  const side = depth * V_SIDE_SHARE;
  return tipAbove(side, [{ to: { x: width / 2, y: depth } }, { to: { x: 0, y: side } }], width);
}

function rightSweepTip(depth: number, width: number): Contour {
  const edge: Segment = {
    via: [
      { x: width * 0.72, y: depth * 0.5 },
      { x: width * 0.38, y: depth * 0.42 },
    ],
    to: { x: 0, y: depth * SWEEP_START_SHARE },
  };
  return tipAbove(depth, [edge], width);
}

const FRENCH_TIPS: Record<FrenchStyle, (depth: number, width: number) => Contour> = {
  smile: smileTip,
  v: vTip,
  'side-right': rightSweepTip,
  'side-left': (depth, width) =>
    mapContour(rightSweepTip(depth, width), ({ x, y }) => ({ x: width - x, y })),
};

function frenchTip({ depth, style }: MarkOf<'french'>, { width }: Size): Contour {
  return FRENCH_TIPS[style](depth * width, width);
}

function checkerboard({ columns }: MarkOf<'checks'>, { width, height }: Size): Contour[] {
  const count = Math.max(1, Math.round(columns));
  const cell = width / count;
  const rows = Math.ceil(height / cell);
  return Array.from({ length: rows * count }, (_, index) => ({
    row: Math.floor(index / count),
    column: index % count,
  }))
    .filter(({ row, column }) => (row + column) % 2 === 0)
    .map(({ row, column }) =>
      rectangle(column * cell, row * cell, cell, Math.min(cell, height - row * cell)),
    );
}

const BANDS: Record<
  BandDirection,
  { span: (size: Size) => number; band: (at: number, thickness: number, size: Size) => Contour }
> = {
  horizontal: {
    span: ({ height }) => height,
    band: (at, thickness, { width }) => rectangle(0, at, width, thickness),
  },
  vertical: {
    span: ({ width }) => width,
    band: (at, thickness, { height }) => rectangle(at, 0, thickness, height),
  },
};

/** Bands are spread evenly, with half a gap before the first and after the last. */
function bands({ direction, count, width }: MarkOf<'bands'>, size: Size): Contour[] {
  const { span, band } = BANDS[direction];
  const total = Math.max(0, Math.round(count));
  const pitch = span(size) / total;
  const thickness = Math.min(width * size.width, pitch);
  return Array.from({ length: total }, (_, index) =>
    band((index + 0.5) * pitch - thickness / 2, thickness, size),
  );
}

function present(contour: Contour | undefined): Contour[] {
  return contour ? [contour] : [];
}

function inPixels(points: readonly Point[], size: Size): Point[] {
  return points.map((point) => toPixels(point, size));
}

function motif(
  contours: readonly Contour[],
  { center, radius }: { center: Point; radius: number },
  size: Size,
): Contour[] {
  const placement = { center: toPixels(center, size), scale: radius * size.width };
  return contours.map((contour) => placeContour(contour, placement));
}

const MARK_CONTOURS: { [K in MarkKind]: (mark: MarkOf<K>, size: Size) => Contour[] } = {
  fill: (_, { width, height }) => [rectangle(0, 0, width, height)],
  french: (mark, size) => [frenchTip(mark, size)],
  dots: ({ centers, radius }, size) =>
    inPixels(centers, size).map((center) => circle(center, radius * size.width)),
  stroke: ({ points, width, sharp }, size) =>
    present(strokeOutline(inPixels(points, size), width * size.width, sharp)),
  flower: (mark, size) => motif([flower(mark.petals)], mark, size),
  heart: (mark, size) => motif([HEART], mark, size),
  star: (mark, size) => motif(present(star(mark.points)), mark, size),
  bow: (mark, size) => motif(BOW, mark, size),
  leaf: ({ base, length, angle }, size) => [
    placeContour(LEAF, {
      center: toPixels(base, size),
      scale: length * size.width,
      rotation: angle,
    }),
  ],
  checks: checkerboard,
  bands,
  blob: ({ points }, size) => present(smoothContour(inPixels(points, size))),
  contour: ({ loops }, size) =>
    loops
      .filter((loop) => loop.length >= 3)
      .flatMap((loop) => present(polygon(inPixels(loop, size)))),
};

function contoursOf<K extends MarkKind>(kind: K, mark: MarkOf<K>, size: Size): Contour[] {
  return MARK_CONTOURS[kind](mark, size);
}

/**
 * Closed SVG path data for a mark, ready to be filled or traced. Marks may reach past the size box;
 * clip them to `nailOutlinePath`.
 */
export function markPath(mark: Mark, size: Size): string {
  return toSvgPath(contoursOf(mark.kind, mark, size));
}

export type FillRule = 'winding' | 'evenOdd';

/** Traced loops may contain holes, so they need the even-odd rule. */
export function markFillRule(mark: Mark): FillRule {
  return mark.kind === 'contour' ? 'evenOdd' : 'winding';
}
