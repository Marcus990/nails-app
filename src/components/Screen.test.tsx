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

  it('shows pinned content together with the rest', async () => {
    await render(
      <Screen scroll={scroll} pinned={<AppText>Preview</AppText>}>
        <AppText>Cherry bows</AppText>
      </Screen>,
    );
    expect(screen.getByText('Preview')).toBeOnTheScreen();
    expect(screen.getByText('Cherry bows')).toBeOnTheScreen();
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

it('puts a sheet below the content of a scrolling screen, in one piece with the footer', async () => {
  await render(
    <Screen
      scroll
      sheet={<AppText>Instructions</AppText>}
      footer={<Button label="Next" onPress={jest.fn()} />}
    >
      <AppText>Picture</AppText>
    </Screen>,
  );
  expect(screen.getByText('Picture')).toBeOnTheScreen();
  expect(screen.getByText('Instructions')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Next' })).toBeOnTheScreen();
});
