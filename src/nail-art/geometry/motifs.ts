import type { Mark } from '@/domain/types';

import {
  closeContour,
  mapContour,
  mirrorToContour,
  polygon,
  type Contour,
  type Segment,
} from './contour';

/**
 * Decorative shapes drawn around the origin within a circle of radius 1, upright when the tip of
 * the nail is at the top. Place them with `placeContour`.
 */

type StarPoints = Extract<Mark, { kind: 'star' }>['points'];

const MIN_PETALS = 3;
/** Distance from the flower's centre to the dip between two petals. */
const PETAL_DIP = 0.42;
/** How far around its share of the flower each petal bulges; close to 1 gives full petals. */
const PETAL_FULLNESS = 0.92;
/** Keeps the petals of a three or four petal flower round instead of flat. */
const MAX_PETAL_SPREAD = 40;

function polar(radius: number, degrees: number) {
  const radians = (degrees * Math.PI) / 180;
  // Zero degrees points to the tip and angles run clockwise.
  return { x: Math.sin(radians) * radius, y: -Math.cos(radians) * radius };
}

export const HEART: Contour = mirrorToContour({
  start: { x: 0, y: -0.42 },
  segments: [
    {
      via: [
        { x: 0.12, y: -0.78 },
        { x: 0.42, y: -0.86 },
      ],
      to: { x: 0.6, y: -0.78 },
    },
    {
      via: [
        { x: 0.92, y: -0.64 },
        { x: 0.98, y: -0.22 },
      ],
      to: { x: 0.76, y: 0.1 },
    },
    {
      via: [
        { x: 0.56, y: 0.4 },
        { x: 0.22, y: 0.62 },
      ],
      to: { x: 0, y: 0.92 },
    },
  ],
});

/** Two loops, a knot and two tails, with small gaps so the parts stay readable in one colour. */
const BOW_KNOT: Contour = mirrorToContour({
  start: { x: 0, y: -0.36 },
  segments: [
    {
      via: [
        { x: 0.12, y: -0.36 },
        { x: 0.17, y: -0.3 },
      ],
      to: { x: 0.17, y: -0.14 },
    },
    {
      via: [
        { x: 0.17, y: 0.02 },
        { x: 0.12, y: 0.08 },
      ],
      to: { x: 0, y: 0.08 },
    },
  ],
});

const BOW_LOOP: Contour = closeContour({
  start: { x: 0.24, y: -0.26 },
  segments: [
    {
      via: [
        { x: 0.42, y: -0.48 },
        { x: 0.66, y: -0.68 },
      ],
      to: { x: 0.82, y: -0.56 },
    },
    {
      via: [
        { x: 0.97, y: -0.44 },
        { x: 0.96, y: 0.08 },
      ],
      to: { x: 0.8, y: 0.2 },
    },
    {
      via: [
        { x: 0.64, y: 0.32 },
        { x: 0.42, y: 0.12 },
      ],
      to: { x: 0.24, y: -0.02 },
    },
  ],
});

const BOW_TAIL: Contour = closeContour({
  start: { x: 0.06, y: 0.15 },
  segments: [
    { to: { x: 0.22, y: 0.08 } },
    {
      via: [
        { x: 0.34, y: 0.34 },
        { x: 0.46, y: 0.52 },
      ],
      to: { x: 0.62, y: 0.68 },
    },
    { to: { x: 0.42, y: 0.68 } },
    { to: { x: 0.34, y: 0.86 } },
    {
      via: [
        { x: 0.2, y: 0.64 },
        { x: 0.1, y: 0.42 },
      ],
      to: { x: 0.06, y: 0.15 },
    },
  ],
});

function reflected(contour: Contour): Contour {
  return mapContour(contour, ({ x, y }) => ({ x: -x, y }));
}

export const BOW: readonly Contour[] = [
  BOW_LOOP,
  reflected(BOW_LOOP),
  BOW_TAIL,
  reflected(BOW_TAIL),
  BOW_KNOT,
];

/**
 * A leaf of length 1 growing from the origin towards the tip, painted in one press of the brush. Its
 * end is rounded and reaches just past the origin, so leaves that fan out from one point leave no
 * gap where they meet.
 */
export const LEAF: Contour = mirrorToContour({
  start: { x: 0, y: -1 },
  segments: [
    {
      via: [
        { x: 0.1, y: -0.84 },
        { x: 0.27, y: -0.66 },
      ],
      to: { x: 0.27, y: -0.42 },
    },
    {
      via: [
        { x: 0.27, y: -0.14 },
        { x: 0.16, y: 0.06 },
      ],
      to: { x: 0, y: 0.06 },
    },
  ],
});

/** A flower with one petal pointing to the tip. */
export function flower(petals: number): Contour {
  const count = Math.max(MIN_PETALS, Math.round(petals));
  const share = 360 / count;
  const half = share / 2;
  const spread = Math.min(MAX_PETAL_SPREAD, half * PETAL_FULLNESS);
  const cos = (degrees: number) => Math.cos((degrees * Math.PI) / 180);
  // Chosen so that the middle of each petal's curve reaches radius 1.
  const reach = (1 - 0.25 * PETAL_DIP * cos(half)) / (0.75 * cos(spread));
  return closeContour({
    start: polar(PETAL_DIP, -half),
    segments: Array.from({ length: count }, (_, index): Segment => {
      const middle = index * share;
      return {
        via: [polar(reach, middle - spread), polar(reach, middle + spread)],
        to: polar(PETAL_DIP, middle + half),
      };
    }),
  });
}

const FIVE_POINT_INNER_RADIUS = 0.45;
/** Pulls the sides of the sparkle towards its centre. */
const SPARKLE_WAIST = 0.12;

function fivePointStar(): Contour | undefined {
  return polygon(
    Array.from({ length: 10 }, (_, index) =>
      polar(index % 2 === 0 ? 1 : FIVE_POINT_INNER_RADIUS, index * 36),
    ),
  );
}

function sparkle(): Contour {
  return closeContour({
    start: polar(1, 0),
    segments: [90, 180, 270, 360].map((degrees): Segment => ({
      via: [polar(SPARKLE_WAIST, degrees - 90), polar(SPARKLE_WAIST, degrees)],
      to: polar(1, degrees),
    })),
  });
}

const STARS: Record<StarPoints, () => Contour | undefined> = { 4: sparkle, 5: fivePointStar };

export function star(points: StarPoints): Contour | undefined {
  return STARS[points]();
}
