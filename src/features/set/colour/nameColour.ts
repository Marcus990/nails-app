import { hexToHsb, type Hsb } from './hsb';
import { findPolish } from './polishes';

/** Hues in order round the colour wheel, each up to and including `until` degrees. */
const HUES = [
  { until: 14, name: 'red' },
  { until: 42, name: 'orange' },
  { until: 68, name: 'yellow' },
  { until: 160, name: 'green' },
  { until: 195, name: 'teal' },
  { until: 252, name: 'blue' },
  { until: 292, name: 'purple' },
  { until: 344, name: 'pink' },
  { until: 360, name: 'red' },
] as const;

/** Greys from dark to light, each up to and including `until` percent brightness. */
const GREYS = [
  { until: 14, name: 'Black' },
  { until: 45, name: 'Dark grey' },
  { until: 72, name: 'Grey' },
  { until: 93, name: 'Light grey' },
  { until: 100, name: 'White' },
] as const;

const BLACK_BRIGHTNESS = 14;
const GREY_SATURATION = 7;
const PALE_SATURATION = 38;
const DARK_BRIGHTNESS = 45;
/** A pale red reads as pink, and a dull orange as brown. */
const PINK_BRIGHTNESS = 70;
const BROWN_BRIGHTNESS = 72;

function hueName({ hue, saturation, brightness }: Hsb): string {
  const name = HUES.find(({ until }) => hue <= until)?.name ?? 'red';
  if (name === 'red' && saturation < PALE_SATURATION && brightness > PINK_BRIGHTNESS) return 'pink';
  if (name === 'orange' && brightness < BROWN_BRIGHTNESS) return 'brown';
  return name;
}

function describe(colour: Hsb): string {
  const { saturation, brightness } = colour;
  if (saturation <= GREY_SATURATION || brightness <= BLACK_BRIGHTNESS)
    return GREYS.find(({ until }) => brightness <= until)?.name ?? 'White';
  const name = hueName(colour);
  if (brightness < DARK_BRIGHTNESS) return `Dark ${name}`;
  if (saturation < PALE_SATURATION) return `Pale ${name}`;
  return name.charAt(0).toUpperCase() + name.slice(1);
}

/** A polish name when the colour is one of ours, or else plain words such as "Pale blue". */
export function nameColour(hex: string): string {
  return findPolish(hex)?.name ?? describe(hexToHsb(hex));
}
