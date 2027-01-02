import { render, screen, userEvent } from '@testing-library/react-native';

import { Button } from '@/components';
import { lightColors, touchTarget } from '@/theme';

describe('Button', () => {
  it('is a labelled button that responds to presses', async () => {
    const onPress = jest.fn();
    await render(<Button label="Start painting" onPress={onPress} />);
    await userEvent.press(screen.getByRole('button', { name: 'Start painting' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('ignores presses and says so when disabled', async () => {
    const onPress = jest.fn();
    await render(<Button label="Save" onPress={onPress} disabled />);
    const button = screen.getByRole('button', { name: 'Save' });
    await userEvent.press(button);
    expect(button).toBeDisabled();
    expect(onPress).not.toHaveBeenCalled();
  });

  it('is busy, keeps its label and ignores presses while loading', async () => {
    const onPress = jest.fn();
    await render(<Button label="Save" onPress={onPress} loading />);
    const button = screen.getByRole('button', { name: 'Save' });
    await userEvent.press(button);
    expect(button).toBeBusy();
    expect(button).toBeDisabled();
    expect(screen.getByText('Save')).toBeOnTheScreen();
    expect(onPress).not.toHaveBeenCalled();
  });

  it.each([
    ['primary', { backgroundColor: lightColors.accent, borderColor: 'transparent' }],
    ['secondary', { backgroundColor: 'transparent', borderColor: lightColors.text }],
    ['quiet', { backgroundColor: 'transparent', borderColor: 'transparent' }],
  ] as const)('gives the %s variant its own look', async (variant, look) => {
    await render(<Button label="Save" onPress={jest.fn()} variant={variant} />);
    expect(screen.getByRole('button')).toHaveStyle(look);
  });

  it('drops the accent colour when disabled', async () => {
    await render(<Button label="Save" onPress={jest.fn()} disabled />);
    expect(screen.getByRole('button')).toHaveStyle({ backgroundColor: lightColors.surfaceStrong });
  });

  it('can grow with larger text from a comfortable minimum height', async () => {
    await render(<Button label="Save" onPress={jest.fn()} />);
    expect(screen.getByRole('button')).toHaveStyle({ minHeight: touchTarget.comfortable });
  });
});
