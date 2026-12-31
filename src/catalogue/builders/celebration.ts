import type { Mark, Point } from '@/domain/types';

import { dots } from './dots';
import { anglesAround, polar } from './nailSpace';
import { line } from './strokes';

/** A firework of straight rays, alternating long and short, with a spark beyond each long ray. */
export function firework(center: Point, radius: number, rays: number, width: number) {
  const angles = anglesAround(rays);
  const isLong = (index: number) => index % 2 === 0;
  return {
    rays: angles.map((angle, index) =>
      line(
        polar(center, angle, radius * 0.22),
        polar(center, angle, radius * (isLong(index) ? 0.82 : 0.55)),
        width,
      ),
    ),
    sparks: dots(
      angles.filter((_, index) => isLong(index)).map((angle) => polar(center, angle, radius)),
      width * 0.9,
    ),
  };
}

const HOURS = 12;
const DEGREES_PER_MINUTE = 6;

/** A clock face whose hands show `minutesToMidnight`. */
export function clock(center: Point, radius: number, minutesToMidnight: number) {
  const minuteAngle = -minutesToMidnight * DEGREES_PER_MINUTE;
  const hourAngle = minuteAngle / HOURS;
  const isQuarter = (index: number) => index % 3 === 0;
  const face = (scale: number): Mark => dots([center], radius * scale);
  return {
    rim: face(1),
    face: face(0.9),
    ticks: anglesAround(HOURS).map((angle, index) =>
      line(
        polar(center, angle, radius * (isQuarter(index) ? 0.62 : 0.7)),
        polar(center, angle, radius * 0.78),
        radius * (isQuarter(index) ? 0.09 : 0.05),
      ),
    ),
    hands: [
      line(center, polar(center, hourAngle, radius * 0.4), radius * 0.1),
      line(center, polar(center, minuteAngle, radius * 0.6), radius * 0.07),
      dots([center], radius * 0.09),
    ],
  };
}
