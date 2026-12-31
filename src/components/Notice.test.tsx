import { render, screen, userEvent } from '@testing-library/react-native';

import { Notice } from '@/components';

describe('Notice', () => {
  it('shows its message and runs its actions', async () => {
    const onDismiss = jest.fn();
    await render(
      <Notice
        message="Your last change is not saved."
        actions={[
          { label: 'Try again', onPress: jest.fn() },
          { label: 'Dismiss', onPress: onDismiss },
        ]}
      />,
    );
    expect(screen.getByText('Your last change is not saved.')).toBeOnTheScreen();
    await userEvent.press(screen.getByRole('button', { name: 'Dismiss' }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('needs no actions', async () => {
    await render(<Notice message="Turn the brightness up." />);
    expect(screen.queryByRole('button')).toBeNull();
  });
});
