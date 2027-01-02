import { render, screen } from '@testing-library/react-native';

import { AppText } from '@/components';
import { lightColors, typography } from '@/theme';

describe('AppText', () => {
  it('defaults to body text in the main text colour', async () => {
    await render(<AppText>Apply two thin coats</AppText>);
    expect(screen.getByText('Apply two thin coats')).toHaveStyle({
      ...typography.body,
      color: lightColors.text,
    });
  });

  it.each([
    ['muted', lightColors.textMuted],
    ['accent', lightColors.accent],
    ['onAccent', lightColors.onAccent],
  ] as const)('uses the %s colour', async (tone, color) => {
    await render(<AppText tone={tone}>Text</AppText>);
    expect(screen.getByText('Text')).toHaveStyle({ color });
  });

  it.each(['display', 'title', 'heading'] as const)(
    'announces %s as a heading',
    async (variant) => {
      await render(<AppText variant={variant}>My sets</AppText>);
      expect(screen.getByRole('header', { name: 'My sets' })).toBeOnTheScreen();
    },
  );

  it('does not announce body text as a heading', async () => {
    await render(<AppText>My sets</AppText>);
    expect(screen.queryByRole('header')).not.toBeOnTheScreen();
  });

  it('lets a caller override the role', async () => {
    await render(
      <AppText variant="heading" accessibilityRole="text">
        12 mm
      </AppText>,
    );
    expect(screen.queryByRole('header')).not.toBeOnTheScreen();
  });

  it('lets body text grow without a limit, but not titles, whose words would break', async () => {
    await render(
      <>
        <AppText>Instruction</AppText>
        <AppText variant="display">Strawberry Fields</AppText>
      </>,
    );
    expect(screen.getByText('Instruction').props.maxFontSizeMultiplier).toBeUndefined();
    expect(screen.getByText('Strawberry Fields').props.maxFontSizeMultiplier).toBeGreaterThan(1);
  });
});
