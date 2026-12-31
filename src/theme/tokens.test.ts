import { contrastRatio, darkColors, lightColors } from './tokens';

describe.each([
  ['light', lightColors],
  ['dark', darkColors],
])('%s colours', (_name, colors) => {
  it.each([
    ['text on background', colors.text, colors.background],
    ['muted text on background', colors.textMuted, colors.background],
    ['muted text on surface', colors.textMuted, colors.surface],
    ['text on accent', colors.onAccent, colors.accent],
  ])('keeps %s readable (WCAG AA)', (_pair, foreground, background) => {
    expect(contrastRatio(foreground, background)).toBeGreaterThanOrEqual(4.5);
  });
});
