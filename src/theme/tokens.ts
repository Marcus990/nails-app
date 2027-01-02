import { fontFamilies } from './fonts';

export type ColorTokens = {
  background: string;
  surface: string;
  surfaceStrong: string;
  border: string;
  text: string;
  textMuted: string;
  /** The main action of a screen. */
  accent: string;
  onAccent: string;
  /** A dark field that shows off a design, with its own action on it. */
  feature: string;
  onFeature: string;
  highlight: string;
  onHighlight: string;
};

const wine = '#4A0719';
const coral = '#FF7A5C';
const onCoral = '#3A0412';
const white = '#FFFFFF';

const featureColors = {
  feature: wine,
  onFeature: white,
  highlight: coral,
  onHighlight: onCoral,
};

export const lightColors: ColorTokens = {
  ...featureColors,
  background: '#CFE2F3',
  surface: white,
  surfaceStrong: '#B7D1E8',
  border: '#A4A5B8',
  text: wine,
  textMuted: '#6B4250',
  accent: wine,
  onAccent: white,
};

export const darkColors: ColorTokens = {
  ...featureColors,
  background: '#22040C',
  surface: '#360A16',
  surfaceStrong: '#54202E',
  border: '#74404D',
  text: '#E3EFFA',
  textMuted: '#CDB0BA',
  accent: coral,
  onAccent: onCoral,
};

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48 } as const;

export const radius = { sm: 2, md: 4, lg: 8, pill: 999 } as const;

/** Minimum heights for anything that can be pressed, in points. */
export const touchTarget = {
  /** Smallest size allowed by Apple's Human Interface Guidelines. */
  minimum: 44,
  /** For main actions, which people may press with wet polish on their hands. */
  comfortable: 52,
} as const;

export const typography = {
  display: { fontFamily: fontFamilies.display, fontSize: 38, lineHeight: 42 },
  title: { fontFamily: fontFamilies.display, fontSize: 26, lineHeight: 31 },
  /** The name of a design in a list. */
  name: { fontFamily: fontFamilies.display, fontSize: 21, lineHeight: 26 },
  heading: { fontFamily: fontFamilies.strong, fontSize: 18, lineHeight: 24 },
  body: { fontFamily: fontFamilies.regular, fontSize: 16, lineHeight: 23 },
  label: { fontFamily: fontFamilies.strong, fontSize: 15, lineHeight: 20 },
  caption: { fontFamily: fontFamilies.medium, fontSize: 13, lineHeight: 18 },
} as const;

function channelLuminance(value: number): number {
  const channel = value / 255;
  return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}

function relativeLuminance(hex: string): number {
  const value = parseInt(hex.slice(1), 16);
  return (
    0.2126 * channelLuminance((value >> 16) & 255) +
    0.7152 * channelLuminance((value >> 8) & 255) +
    0.0722 * channelLuminance(value & 255)
  );
}

export function contrastRatio(first: string, second: string): number {
  const luminances = [relativeLuminance(first), relativeLuminance(second)];
  return (Math.max(...luminances) + 0.05) / (Math.min(...luminances) + 0.05);
}
