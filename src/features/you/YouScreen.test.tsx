import AsyncStorage from '@react-native-async-storage/async-storage';
import { userEvent } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';

import { buildSet, storeSets } from '@/library/testing/storeSets';

/** The first test also compiles every screen of the app, which is slow without a cache. */
jest.setTimeout(30_000);

const openYou = () => renderRouter('src/app', { initialUrl: '/you' });

beforeEach(() => AsyncStorage.clear());

describe('You', () => {
  it('counts the sets that are finished and in progress', async () => {
    await storeSets([
      buildSet({ id: 'a', completedStepIds: ['base', 'dots'] }),
      buildSet({ id: 'b', completedStepIds: ['base'] }),
      buildSet({ id: 'c', completedStepIds: ['base'] }),
      buildSet({ id: 'd', completedStepIds: [] }),
    ]);
    await openYou();
    expect(await screen.findByLabelText('1 set finished')).toBeOnTheScreen();
    expect(screen.getByLabelText('2 sets in progress')).toBeOnTheScreen();
  });

  it('keeps the links when the sets cannot be read', async () => {
    jest.mocked(AsyncStorage.getItem).mockRejectedValueOnce(new Error('Cannot read'));
    await openYou();
    expect(screen.getByRole('button', { name: 'Screen size' })).toBeOnTheScreen();
    expect(screen.queryByLabelText(/finished$/)).toBeNull();
  });

  it.each([
    ['Polish and nail sizes', '/settings'],
    ['Screen size', '/calibrate'],
  ])('leads to %s', async (name, pathname) => {
    await openYou();
    await userEvent.press(screen.getByRole('button', { name }));
    expect(screen).toHavePathname(pathname);
  });
});
