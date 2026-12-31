import AsyncStorage from '@react-native-async-storage/async-storage';
import { userEvent } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';

import { buildGuide } from '@/domain/testing/buildGuide';
import { buildSet, storeDamagedSets, storeSets } from '@/library/testing/storeSets';

import { orderSets } from './orderSets';

const named = (id: string, title: string, day: number, completedStepIds: string[] = []) =>
  buildSet({
    id,
    guide: buildGuide({ title }),
    completedStepIds,
    createdAt: `2026-01-0${day}T00:00:00.000Z`,
  });

const openSets = () => renderRouter('src/app', { initialUrl: '/sets' });

beforeEach(() => AsyncStorage.clear());

describe('orderSets', () => {
  it('puts unfinished sets first, then the newest', () => {
    const done = ['base', 'dots'];
    const sets = [
      named('a', 'A', 1),
      named('b', 'B', 4, done),
      named('c', 'C', 3, ['base']),
      named('d', 'D', 2, done),
    ];
    expect(orderSets(sets).map(({ id }) => id)).toEqual(['c', 'a', 'b', 'd']);
  });
});

describe('My sets', () => {
  it('lists every set with its progress and opens one', async () => {
    await storeSets([
      named('a', 'Cherry', 1, ['base', 'dots']),
      named('b', 'Bows', 2, ['base']),
      named('c', 'Webs', 3),
    ]);
    await openSets();
    expect(await screen.findByRole('button', { name: 'Webs, Not started' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Cherry, Finished' })).toBeOnTheScreen();
    await userEvent.press(screen.getByRole('button', { name: 'Bows, Step 2 of 2' }));
    expect(screen).toHavePathname('/set/b');
  });

  it.each([
    ['Browse guides', '/'],
    ['Use a photo', '/photo'],
  ])('offers "%s" when nothing is saved', async (name, pathname) => {
    await openSets();
    expect(await screen.findByText('No saved sets yet')).toBeOnTheScreen();
    await userEvent.press(screen.getByRole('button', { name }));
    expect(screen).toHavePathname(pathname);
  });

  it('says when it is loading', async () => {
    jest.mocked(AsyncStorage.getItem).mockReturnValueOnce(new Promise(() => {}));
    await openSets();
    expect(screen.getByRole('progressbar', { name: 'Loading your sets' })).toBeOnTheScreen();
  });

  it('loads again after a failure', async () => {
    await storeSets([named('a', 'Cherry', 1)]);
    jest.mocked(AsyncStorage.getItem).mockRejectedValueOnce(new Error('Cannot read'));
    await openSets();
    expect(await screen.findByText('Your sets could not be opened')).toBeOnTheScreen();
    await userEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('button', { name: 'Cherry, Not started' })).toBeOnTheScreen();
  });

  it('says when saved sets were damaged until dismissed', async () => {
    await storeDamagedSets();
    await openSets();
    expect(await screen.findByRole('alert')).toHaveTextContent(/were damaged/);
    await userEvent.press(screen.getByRole('button', { name: 'Dismiss' }));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByText('No saved sets yet')).toBeOnTheScreen();
  });
});
