import { render, screen } from '@testing-library/react-native';

import { AppText, Button, IconButton, Screen } from '@/components';

describe.each([true, false])('Screen with scroll %s', (scroll) => {
  it('shows its title as a heading above the content', async () => {
    await render(
      <Screen title="My sets" scroll={scroll}>
        <AppText>Cherry bows</AppText>
      </Screen>,
    );
    expect(screen.getByRole('header', { name: 'My sets' })).toBeOnTheScreen();
    expect(screen.getByText('Cherry bows')).toBeOnTheScreen();
  });

  it('has no heading without a title', async () => {
    await render(
      <Screen scroll={scroll}>
        <AppText>Cherry bows</AppText>
      </Screen>,
    );
    expect(screen.queryByRole('header')).not.toBeOnTheScreen();
  });

  it('shows the title action and the footer', async () => {
    await render(
      <Screen
        title="Guides"
        scroll={scroll}
        titleAction={<IconButton icon="settings" label="Settings" onPress={jest.fn()} />}
        footer={<Button label="Start painting" onPress={jest.fn()} />}
      >
        <AppText>Cherry bows</AppText>
      </Screen>,
    );
    expect(screen.getByRole('button', { name: 'Settings' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Start painting' })).toBeOnTheScreen();
  });
});
