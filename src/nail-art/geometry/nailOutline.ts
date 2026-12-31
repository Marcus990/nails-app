import type { NailShape } from '@/domain/types';

import {
  mirrorToContour,
  placeContour,
  toSvgPath,
  type Contour,
  type OpenPath,
  type Segment,
} from './contour';
import type { Size } from './coordinates';

/**
 * Right half of a nail tip in nail widths, from the centre of the free edge at (0, 0) to the point
 * at `sideStart` where it meets the straight side wall at x = 0.5.
 */
type TipProfile = {
  /** How far down the tip shaping reaches when the nail is long enough. */
  reach: number;
  draw: (sideStart: number) => OpenPath;
};

const HALF_WIDTH = 0.5;
/** Height of the curved cuticle end. */
const CUTICLE_DEPTH = 0.5;

/** How far the controls of a corner sit towards the point where its two edges would meet. */
const CORNER_CONTROL = 0.62;

/** A nearly flat free edge that turns into the side wall with the given corner radius. */
function flatTip(cornerRadius: number, crown: number): TipProfile {
  const cornerStart = HALF_WIDTH - cornerRadius;
  // The free edge is a parabola. The corner leaves it at the same slope, so no angle shows.
  const slope = (2 * crown) / cornerStart;
  const edgeEnd = crown + slope * cornerRadius;
  return {
    reach: cornerRadius + crown,
    draw: (sideStart) => ({
      start: { x: 0, y: 0 },
      segments: [
        {
          via: [
            { x: cornerStart / 3, y: 0 },
            { x: (cornerStart * 2) / 3, y: crown / 3 },
          ],
          to: { x: cornerStart, y: crown },
        },
        {
          via: [
            {
              x: cornerStart + cornerRadius * CORNER_CONTROL,
              y: crown + slope * cornerRadius * CORNER_CONTROL,
            },
            { x: HALF_WIDTH, y: sideStart - (sideStart - edgeEnd) * CORNER_CONTROL },
          ],
          to: { x: HALF_WIDTH, y: sideStart },
        },
      ],
    }),
  };
}

const TIP_PROFILES: Record<NailShape, TipProfile> = {
  square: flatTip(0.07, 0.015),
  squoval: flatTip(0.21, 0.02),
  round: {
    reach: 0.55,
    draw: (sideStart) => ({
      start: { x: 0, y: 0 },
      segments: [
        {
          via: [
            { x: 0.3, y: 0 },
            { x: HALF_WIDTH, y: sideStart * 0.42 },
          ],
          to: { x: HALF_WIDTH, y: sideStart },
        },
      ],
    }),
  },
  almond: {
    reach: 1.05,
    draw: (sideStart) => ({
      start: { x: 0, y: 0 },
      segments: [
        {
          via: [
            { x: 0.08, y: 0 },
            { x: 0.135, y: sideStart * 0.05 },
          ],
          to: { x: 0.18, y: sideStart * 0.12 },
        },
        {
          via: [
            { x: 0.342, y: sideStart * 0.372 },
            { x: HALF_WIDTH, y: sideStart * 0.67 },
          ],
          to: { x: HALF_WIDTH, y: sideStart },
        },
      ],
    }),
  },
  coffin: {
    reach: 1.15,
    draw: (sideStart) => ({
      start: { x: 0, y: 0 },
      segments: [
        { to: { x: 0.23, y: 0 } },
        {
          via: [
            { x: 0.255, y: 0 },
            { x: 0.27, y: sideStart * 0.012 },
          ],
          to: { x: 0.278, y: sideStart * 0.045 },
        },
        {
          via: [
            { x: 0.42, y: sideStart * 0.655 },
            { x: HALF_WIDTH, y: sideStart * 0.72 },
          ],
          to: { x: HALF_WIDTH, y: sideStart },
        },
      ],
    }),
  },
  stiletto: {
    reach: 1.4,
    draw: (sideStart) => ({
      start: { x: 0, y: 0 },
      segments: [
        {
          via: [
            { x: 0.2, y: sideStart * 0.34 },
            { x: HALF_WIDTH, y: sideStart * 0.62 },
          ],
          to: { x: HALF_WIDTH, y: sideStart },
        },
      ],
    }),
  },
};

function cuticle(aspect: number): Segment {
  return {
    via: [
      { x: HALF_WIDTH, y: aspect - CUTICLE_DEPTH * 0.36 },
      { x: 0.31, y: aspect },
    ],
    to: { x: 0, y: aspect },
  };
}

export function nailOutline(shape: NailShape, size: Size): Contour {
  const aspect = size.height / size.width;
  const sideEnd = aspect - CUTICLE_DEPTH;
  const { reach, draw } = TIP_PROFILES[shape];
  const sideStart = Math.min(reach, sideEnd);
  const tip = draw(sideStart);
  const right: OpenPath = {
    start: tip.start,
    segments: [...tip.segments, { to: { x: HALF_WIDTH, y: sideEnd } }, cuticle(aspect)],
  };
  return placeContour(mirrorToContour(right), {
    center: { x: size.width / 2, y: 0 },
    scale: size.width,
  });
}

/** Closed outline of a nail that fills the size box, tip at the top and cuticle at the bottom. */
export function nailOutlinePath(shape: NailShape, size: Size): string {
  return toSvgPath([nailOutline(shape, size)]);
}
