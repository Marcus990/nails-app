import type { Lab } from './types';

/** D65 reference white. */
const WHITE_X = 0.95047;
const WHITE_Z = 1.08883;
/** CIE constants for the linear part of the Lab curve near black. */
const EPSILON = 216 / 24389;
const KAPPA = 24389 / 27;
const LIGHTNESS_OFFSET = 16;

const CHANNEL_MAX = 255;
/** sRGB transfer function, IEC 61966-2-1. */
const LINEAR_BY_BYTE = Float64Array.from({ length: CHANNEL_MAX + 1 }, (_, byte) => {
  const value = byte / CHANNEL_MAX;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
});

/** Interpolates the byte table, so averaged (fractional) channels stay accurate. */
function toLinear(channel: number): number {
  const lower = Math.floor(channel);
  const start = LINEAR_BY_BYTE[lower] ?? 0;
  const end = LINEAR_BY_BYTE[lower + 1] ?? start;
  return start + (end - start) * (channel - lower);
}

function fromLinear(value: number): number {
  const encoded = value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055;
  return Math.round(Math.min(1, Math.max(0, encoded)) * CHANNEL_MAX);
}

function labCurve(value: number): number {
  return value > EPSILON ? Math.cbrt(value) : (KAPPA * value + LIGHTNESS_OFFSET) / 116;
}

function inverseLabCurve(value: number): number {
  const cube = value ** 3;
  return cube > EPSILON ? cube : (116 * value - LIGHTNESS_OFFSET) / KAPPA;
}

/** Amounts of red, green and blue light, 0-1. Light adds up on this scale. */
type LinearRgb = readonly [red: number, green: number, blue: number];

function linearToLab([r, g, b]: LinearRgb): Lab {
  const x = labCurve((0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / WHITE_X);
  const y = labCurve(0.2126729 * r + 0.7151522 * g + 0.072175 * b);
  const z = labCurve((0.0193339 * r + 0.119192 * g + 0.9503041 * b) / WHITE_Z);
  return [116 * y - LIGHTNESS_OFFSET, 500 * (x - y), 200 * (y - z)];
}

/** Values lie outside 0-1 for colours that a screen cannot show. */
function labToLinear([lightness, a, b]: Lab): LinearRgb {
  const fy = (lightness + LIGHTNESS_OFFSET) / 116;
  const x = inverseLabCurve(fy + a / 500) * WHITE_X;
  const y = inverseLabCurve(fy);
  const z = inverseLabCurve(fy - b / 200) * WHITE_Z;
  return [
    3.2404542 * x - 1.5371385 * y - 0.4985314 * z,
    -0.969266 * x + 1.8760108 * y + 0.041556 * z,
    0.0556434 * x - 0.2040259 * y + 1.0572252 * z,
  ];
}

/** Channels run 0-255 and may be fractional. */
export function rgbToLab(red: number, green: number, blue: number): Lab {
  return linearToLab([toLinear(red), toLinear(green), toLinear(blue)]);
}

/** `#RRGGBB`. Colours outside sRGB are clamped. */
export function labToHex(lab: Lab): string {
  return `#${labToLinear(lab)
    .map((channel) => fromLinear(channel).toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()}`;
}

/** Expects `#RRGGBB`. */
export function hexToLab(hex: string): Lab {
  const value = Number.parseInt(hex.slice(1), 16);
  return rgbToLab((value >> 16) & CHANNEL_MAX, (value >> 8) & CHANNEL_MAX, value & CHANNEL_MAX);
}

/** Plain colour difference (CIE76). About 2 is just noticeable. */
export function labDistance(first: Lab, second: Lab): number {
  return Math.hypot(first[0] - second[0], first[1] - second[1], first[2] - second[2]);
}

/** How far a mix may sit from the straight line between two colours, as a share of their gap. */
const MAX_MIX_OFFSET = 0.3;

/** Whether a colour could be the camera's mix of two others. */
export function isMixOf(color: Lab, first: Lab, second: Lab): boolean {
  const gap = labDistance(first, second);
  const detour = labDistance(color, first) + labDistance(color, second) - gap;
  return detour < gap * MAX_MIX_OFFSET;
}

/** How much a pure change of exposure counts, compared with a change of hue or saturation. */
const SHADING_WEIGHT = 0.4;

/**
 * Difference between two polishes, mostly ignoring how brightly each is lit.
 *
 * Dimming the light scales linear RGB, which scales (L + 16, a, b) by one common factor. So the
 * part of the difference that points along the two colours is shading, and only the part across it
 * is certain to be a different polish. Black, grey and white still differ along that direction.
 */
export function polishDistance(first: Lab, second: Lab): number {
  const light1 = first[0] + LIGHTNESS_OFFSET;
  const light2 = second[0] + LIGHTNESS_OFFSET;
  const meanL = light1 + light2;
  const meanA = first[1] + second[1];
  const meanB = first[2] + second[2];
  const deltaL = light1 - light2;
  const deltaA = first[1] - second[1];
  const deltaB = first[2] - second[2];
  const meanSquared = meanL * meanL + meanA * meanA + meanB * meanB;
  const projection = deltaL * meanL + deltaA * meanA + deltaB * meanB;
  const shadingSquared = (projection * projection) / meanSquared;
  const totalSquared = deltaL * deltaL + deltaA * deltaA + deltaB * deltaB;
  // Rounding can push the shading part just above the total.
  const acrossSquared = totalSquared > shadingSquared ? totalSquared - shadingSquared : 0;
  return Math.sqrt(acrossSquared + SHADING_WEIGHT * SHADING_WEIGHT * shadingSquared);
}

/**
 * How brightly the polish under a reflection may be lit, compared with the rest of it. Metallic
 * polish reflects light in its own colour, so it can look several times as bright.
 */
const LIGHT_UNDER_SHINE = [0.6, 0.8, 1, 1.2, 1.4, 1.7, 2, 2.4, 2.8];
/** White light that a reflection adds, as a share of the brightest the camera records. */
const ADDED_LIGHT_STEP = 0.02;

/**
 * How far a colour is from the best match for a polish with white light reflected on it. A camera
 * cuts off light that is too bright, which is why strong reflections lose their tint.
 */
export function shineDistance(color: Lab, polish: Lab): number {
  const under = labToLinear(polish);
  const lit = (channel: number, light: number, added: number) =>
    Math.min(1, Math.max(0, channel * light + added));
  let shortest = Infinity;
  LIGHT_UNDER_SHINE.forEach((light) => {
    for (let added = ADDED_LIGHT_STEP; added <= 1; added += ADDED_LIGHT_STEP) {
      const shine = linearToLab([
        lit(under[0], light, added),
        lit(under[1], light, added),
        lit(under[2], light, added),
      ]);
      shortest = Math.min(shortest, labDistance(color, shine));
    }
  });
  return shortest;
}
