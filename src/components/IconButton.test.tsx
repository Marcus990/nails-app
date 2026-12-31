import { render, screen, userEvent } from '@testing-library/react-native';

import { IconButton } from '@/components';
import { touchTarget } from '@/theme';

describe('IconButton', () => {
  it('is found by its label and responds to presses', async () => {
    const onPress = jest.fn();
    await render(<IconButton icon="settings" label="Settings" onPress={onPress} />);
    await userEvent.press(screen.getByRole('button', { name: 'Settings' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('ignores presses when disabled', async () => {
    const onPress = jest.fn();
    await render(<IconButton icon="next" label="Next step" onPress={onPress} disabled />);
    const button = screen.getByRole('button', { name: 'Next step' });
    await userEvent.press(button);
    expect(button).toBeDisabled();
    expect(onPress).not.toHaveBeenCalled();
  });

  it('has a touch target of at least 44 points', async () => {
    await render(<IconButton icon="close" label="Close" onPress={jest.fn()} />);
    expect(screen.getByRole('button')).toHaveStyle({
      width: touchTarget.minimum,
      height: touchTarget.minimum,
    });
  });
});
