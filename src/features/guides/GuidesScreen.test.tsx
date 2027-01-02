import { userEvent, within } from '@testing-library/react-native';
import { renderRouter, screen, testRouter } from 'expo-router/testing-library';

import * as catalogue from '@/catalogue';

jest.mock('@/catalogue', () => {
  const actual = jest.requireActual<typeof catalogue>('@/catalogue');
  return {
    ...actual,
    filterGuides: jest.fn(actual.filterGuides),
    featuredGuide: () => actual.getGuide('bow-season'),
  };
});

const press = (name: string | RegExp) =>
  userEvent.press(screen.getByRole('button', { name, hidden: false }));

describe('GuidesScreen', () => {
  beforeEach(async () => {
    await renderRouter('src/app');
  });

  it('describes each guide with its title, difficulty and time', () => {
    const card = screen.getByRole('button', { name: 'Cherry Milk, Easy, 50 minutes' });
    expect(within(card).getByText('Cherry Milk')).toBeOnTheScreen();
    expect(within(card).getByText('Easy, 50 min')).toBeOnTheScreen();
  });

  it('mounts only the first few sets', () => {
    const cards = screen.getAllByRole('button', { name: /minutes?$|hours?$/ });
    expect(cards.length).toBeGreaterThan(0);
    expect(cards.length).toBeLessThan(catalogue.guides.length);
  });

  it('opens a guide once, even on a double tap', async () => {
    const card = screen.getByRole('button', { name: /^Cherry Milk/ });
    await userEvent.press(card);
    await userEvent.press(card);
    expect(screen).toHavePathname('/guide/cherry-milk');
    await testRouter.back();
    expect(screen).toHavePathname('/');
  });

  it('opens with the design of the week, which is not in the list again', async () => {
    const all = screen.getAllByRole('button', { name: /Bow Season/ });
    expect(all).toHaveLength(1);
    await userEvent.press(
      screen.getByRole('button', {
        name: 'Design of the week: Bow Season, Medium, 1 hour 15 minutes',
      }),
    );
    expect(screen).toHavePathname('/guide/bow-season');
  });

  it('lists the design of the week with the others of its theme', async () => {
    await press('Sweet');
    expect(screen.getByRole('button', { name: /^Bow Season/ })).toBeOnTheScreen();
  });

  it('opens the photo tab', async () => {
    await press('Turn a photo into steps');
    expect(screen).toHavePathname('/photo');
  });

  it('filters by theme and back to all', async () => {
    expect(screen.getByRole('button', { name: 'All' })).toBeSelected();

    await press('Dark');
    expect(screen.getByRole('button', { name: 'Dark' })).toBeSelected();
    expect(screen.getByRole('button', { name: 'All' })).not.toBeSelected();
    expect(screen.queryByRole('button', { name: /^Cherry Milk/ })).toBeNull();
    expect(screen.getByRole('button', { name: /^Midnight Web/ })).toBeOnTheScreen();

    await press('All');
    expect(screen.getByRole('button', { name: /^Cherry Milk/ })).toBeOnTheScreen();
  });

  it('offers every guide when a theme has none', async () => {
    jest.mocked(catalogue.filterGuides).mockReturnValueOnce([]);
    await press('Party');
    expect(screen.getByRole('header', { name: 'No guides in this theme yet' })).toBeOnTheScreen();

    await press('Show all guides');
    expect(screen.getByRole('button', { name: 'All' })).toBeSelected();
    expect(screen.getByRole('button', { name: /^Cherry Milk/ })).toBeOnTheScreen();
  });
});
