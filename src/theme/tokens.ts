export type ColorTokens = {
  background: string;
  surface: string;
  surfaceStrong: string;
  border: string;
  text: string;
  textMuted: string;
  accent: string;
  onAccent: string;
};

export const lightColors: ColorTokens = {
  background: '#F4F3F8',
  surface: '#FFFFFF',
  surfaceStrong: '#E6E3EF',
  border: '#D5D1E0',
  text: '#1F1330',
  textMuted: '#5F5670',
  accent: '#C4124F',
  onAccent: '#FFFFFF',
};

export const darkColors: ColorTokens = {
  background: '#140D1F',
  surface: '#21182F',
  surfaceStrong: '#332743',
  border: '#443757',
  text: '#F6F2FC',
  textMuted: '#B5A9C6',
  accent: '#FF6B9A',
  onAccent: '#2B0214',
};

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48 } as const;

export const radius = { sm: 10, md: 16, lg: 24, pill: 999 } as const;

/** Minimum heights for anything that can be pressed, in points. */
export const touchTarget = {
  /** Smallest size allowed by Apple's Human Interface Guidelines. */
  minimum: 44,
  /** For main actions, which people may press with wet polish on their hands. */
  comfortable: 52,
} as const;

export const typography = {
  display: { fontSize: 34, lineHeight: 38, fontWeight: '800', letterSpacing: -0.8 },
  title: { fontSize: 24, lineHeight: 29, fontWeight: '700', letterSpacing: -0.4 },
  heading: { fontSize: 18, lineHeight: 24, fontWeight: '700' },
  body: { fontSize: 16, lineHeight: 23, fontWeight: '400' },
  label: { fontSize: 15, lineHeight: 20, fontWeight: '600' },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '500' },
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
