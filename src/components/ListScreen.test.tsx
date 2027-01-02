import { fireEvent } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';
import type { ComponentProps } from 'react';

import { AppText, IconButton, ListScreen } from '@/components';

jest.mock('expo-status-bar', () => {
  const { Text } = jest.requireActual('react-native');
  return { StatusBar: ({ style }: { style: string }) => <Text>{`Clock: ${style}`}</Text> };
});

const frame = {
  title: 'My sets',
  titleAction: <IconButton icon="settings" label="Settings" onPress={jest.fn()} />,
  header: <AppText>Newest first</AppText>,
  empty: <AppText>No saved sets</AppText>,
  keyExtractor: (item: string) => item,
  renderItem: ({ item }: { item: string }) => <AppText>{item}</AppText>,
};

const open = (props: Partial<ComponentProps<typeof ListScreen<string>>>) =>
  renderRouter({ index: () => <ListScreen {...frame} data={[]} {...props} /> });

describe('ListScreen', () => {
  it('shows the title, its action and the header above the items', async () => {
    await open({ data: ['Cherry bows'] });
    expect(screen.getByRole('header', { name: 'My sets' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Settings' })).toBeOnTheScreen();
    expect(screen.getByText('Newest first')).toBeOnTheScreen();
    expect(screen.getByText('Cherry bows')).toBeOnTheScreen();
    expect(screen.queryByText('No saved sets')).not.toBeOnTheScreen();
  });

  it('keeps the title and header when there are no items', async () => {
    await open({});
    expect(screen.getByRole('header', { name: 'My sets' })).toBeOnTheScreen();
    expect(screen.getByText('Newest first')).toBeOnTheScreen();
    expect(screen.getByText('No saved sets')).toBeOnTheScreen();
  });

  it('keeps the clock light only while a hero is behind it', async () => {
    await open({ hero: <AppText>Design of the week</AppText>, data: ['Cherry bows'] });
    expect(screen.getByText('Clock: light')).toBeOnTheScreen();
    const hero = screen.getByText('Design of the week');
    await fireEvent(hero, 'layout', { nativeEvent: { layout: { height: 400 } } });

    const scrollTo = (y: number) =>
      fireEvent.scroll(screen.getByText('Cherry bows'), {
        nativeEvent: { contentOffset: { x: 0, y } },
      });
    await scrollTo(600);
    expect(screen.queryByText('Clock: light')).toBeNull();
    await scrollTo(0);
    expect(screen.getByText('Clock: light')).toBeOnTheScreen();
  });

  it('leaves the clock alone without a hero', async () => {
    await open({});
    expect(screen.queryByText('Clock: light')).toBeNull();
  });
});
