import { render, screen, userEvent } from '@testing-library/react-native';

import { LoadingState, Notice } from '@/components';

describe('Notice', () => {
  it('announces the problem and offers a way to deal with it', async () => {
    const onPress = jest.fn();
    await render(
      <Notice message="Your changes are not saved." action={{ label: 'Try again', onPress }} />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Your changes are not saved.');
    await userEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});

describe('LoadingState', () => {
  it('says what is loading', async () => {
    await render(<LoadingState label="Loading your sets" />);
    expect(screen.getByRole('progressbar', { name: 'Loading your sets' })).toBeBusy();
  });
});
