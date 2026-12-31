import { render, screen, userEvent } from '@testing-library/react-native';

import { EmptyState } from '@/components';

describe('EmptyState', () => {
  it('explains the empty screen without an action', async () => {
    await render(<EmptyState title="No saved sets" message="Sets you save appear here." />);
    expect(screen.getByRole('header', { name: 'No saved sets' })).toBeOnTheScreen();
    expect(screen.getByText('Sets you save appear here.')).toBeOnTheScreen();
    expect(screen.queryByRole('button')).not.toBeOnTheScreen();
  });

  it('offers an action', async () => {
    const onPress = jest.fn();
    await render(
      <EmptyState
        title="No saved sets"
        message="Sets you save appear here."
        action={{ label: 'Browse guides', onPress }}
      />,
    );
    await userEvent.press(screen.getByRole('button', { name: 'Browse guides' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('offers a second action', async () => {
    const onPress = jest.fn();
    await render(
      <EmptyState
        title="No saved sets"
        message="Sets you save appear here."
        action={{ label: 'Browse guides', onPress: jest.fn() }}
        secondaryAction={{ label: 'Use a photo', onPress }}
      />,
    );
    await userEvent.press(screen.getByRole('button', { name: 'Use a photo' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
