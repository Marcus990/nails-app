import { render, screen, userEvent } from '@testing-library/react-native';

import { AppText, Card } from '@/components';

describe('Card', () => {
  it('is not a button without an action', async () => {
    await render(
      <Card>
        <AppText>Cherry bows</AppText>
      </Card>,
    );
    expect(screen.getByText('Cherry bows')).toBeOnTheScreen();
    expect(screen.queryByRole('button')).not.toBeOnTheScreen();
  });

  it('is a labelled button when it has an action', async () => {
    const onPress = jest.fn();
    await render(
      <Card label="Cherry bows, easy, 40 minutes" onPress={onPress}>
        <AppText>Cherry bows</AppText>
      </Card>,
    );
    await userEvent.press(screen.getByRole('button', { name: 'Cherry bows, easy, 40 minutes' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
