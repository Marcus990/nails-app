import { render, screen } from '@testing-library/react-native';

import { AppText, IconButton, ListScreen } from '@/components';

const frame = {
  title: 'My sets',
  titleAction: <IconButton icon="settings" label="Settings" onPress={jest.fn()} />,
  header: <AppText>Newest first</AppText>,
  empty: <AppText>No saved sets</AppText>,
  keyExtractor: (item: string) => item,
  renderItem: ({ item }: { item: string }) => <AppText>{item}</AppText>,
};

describe('ListScreen', () => {
  it('shows the title, its action and the header above the items', async () => {
    await render(<ListScreen {...frame} data={['Cherry bows']} />);
    expect(screen.getByRole('header', { name: 'My sets' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Settings' })).toBeOnTheScreen();
    expect(screen.getByText('Newest first')).toBeOnTheScreen();
    expect(screen.getByText('Cherry bows')).toBeOnTheScreen();
    expect(screen.queryByText('No saved sets')).not.toBeOnTheScreen();
  });

  it('keeps the title and header when there are no items', async () => {
    await render(<ListScreen {...frame} data={[]} />);
    expect(screen.getByRole('header', { name: 'My sets' })).toBeOnTheScreen();
    expect(screen.getByText('Newest first')).toBeOnTheScreen();
    expect(screen.getByText('No saved sets')).toBeOnTheScreen();
  });
});
