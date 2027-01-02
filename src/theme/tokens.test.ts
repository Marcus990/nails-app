import { contrastRatio, darkColors, lightColors } from './tokens';

describe.each([
  ['light', lightColors],
  ['dark', darkColors],
])('%s colours', (_name, colors) => {
  it.each([
    ['text on background', colors.text, colors.background],
    ['muted text on background', colors.textMuted, colors.background],
    ['muted text on surface', colors.textMuted, colors.surface],
    ['text on strong surface', colors.text, colors.surfaceStrong],
    ['muted text on strong surface', colors.textMuted, colors.surfaceStrong],
    ['accent text on background', colors.accent, colors.background],
    ['accent text on surface', colors.accent, colors.surface],
    ['text on accent', colors.onAccent, colors.accent],
    ['text on feature', colors.onFeature, colors.feature],
    ['text on highlight', colors.onHighlight, colors.highlight],
    ['inverted text', colors.background, colors.text],
  ])('keeps %s readable (WCAG AA)', (_pair, foreground, background) => {
    expect(contrastRatio(foreground, background)).toBeGreaterThanOrEqual(4.5);
  });
});
