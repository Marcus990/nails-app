/** Hue in degrees from 0 to 360; saturation and brightness in percent from 0 to 100. */
export type Hsb = { hue: number; saturation: number; brightness: number };

const FULL_TURN = 360;
const SECTOR = 60;

function clamp(value: number, max: number): number {
  return Math.min(max, Math.max(0, value));
}

/** Reads a #RRGGBB colour. Greys have no hue, so theirs is 0. */
export function hexToHsb(hex: string): Hsb {
  const value = parseInt(hex.slice(1), 16);
  const [red, green, blue] = [value >> 16, (value >> 8) & 255, value & 255].map(
    (channel) => channel / 255,
  ) as [number, number, number];
  const max = Math.max(red, green, blue);
  const range = max - Math.min(red, green, blue);

  return {
    hue: range === 0 ? 0 : (hueSector(red, green, blue, max, range) * SECTOR + FULL_TURN) % 360,
    saturation: max === 0 ? 0 : (range / max) * 100,
    brightness: max * 100,
  };
}

/** Position on the colour wheel in sixths of a turn, from -1 to 5. Needs a `range` above 0. */
function hueSector(red: number, green: number, blue: number, max: number, range: number): number {
  if (max === red) return (green - blue) / range;
  if (max === green) return (blue - red) / range + 2;
  return (red - green) / range + 4;
}

/** Writes a colour as #RRGGBB. Values outside their range are clamped. */
export function hsbToHex({ hue, saturation, brightness }: Hsb): string {
  const sector = clamp(hue, FULL_TURN) / SECTOR;
  const strength = clamp(saturation, 100) / 100;
  const value = clamp(brightness, 100) / 100;
  // https://en.wikipedia.org/wiki/HSL_and_HSV#HSV_to_RGB_alternative
  const channel = (offset: number) => {
    const position = (offset + sector) % 6;
    const dip = Math.max(0, Math.min(position, 4 - position, 1));
    return Math.round((value - value * strength * dip) * 255);
  };
  return `#${[channel(5), channel(3), channel(1)]
    .map((level) => level.toString(16).padStart(2, '0'))
    .join('')}`.toUpperCase();
}
