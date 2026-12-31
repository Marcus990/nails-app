import AsyncStorage from '@react-native-async-storage/async-storage';
import { userEvent } from '@testing-library/react-native';
import { renderRouter, screen, testRouter } from 'expo-router/testing-library';

import { getGuide } from '@/catalogue';
import { stepText } from '@/domain/stepText';
import type { SavedSet } from '@/domain/types';

const SETS_KEY = 'coat-by-coat/sets';
const guide = getGuide('cherry-milk')!;
const allStepIds = guide.steps.map(({ id }) => id);

function savedSet(id: string, completedStepIds: string[]): SavedSet {
  const time = '2026-01-01T00:00:00.000Z';
  return { id, guide, completedStepIds, createdAt: time, updatedAt: time };
}

const store = (sets: SavedSet[]) =>
  AsyncStorage.setItem(SETS_KEY, JSON.stringify({ version: 1, data: sets }));

async function storedSets(): Promise<SavedSet[]> {
  const raw = await AsyncStorage.getItem(SETS_KEY);
  return raw ? JSON.parse(raw).data : [];
}

const openGuide = (id = guide.id) => renderRouter('src/app', { initialUrl: `/guide/${id}` });
const button = (name: string | RegExp) => screen.getByRole('button', { name });

/** Saved sets are the first document the app reads. */
const nextRead = (read: () => Promise<string | null>) =>
  jest.mocked(AsyncStorage.getItem).mockImplementationOnce(read);

beforeEach(() => AsyncStorage.clear());

describe('GuideScreen', () => {
  it('shows what the design needs', async () => {
    await openGuide();
    expect(screen.getByRole('header', { name: 'Cherry Milk' })).toBeOnTheScreen();
    expect(screen.getByLabelText('Easy, 50 minutes')).toHaveTextContent('Easy, 50 min');
    guide.swatches.forEach(({ name }) => expect(screen.getByText(name)).toBeOnTheScreen());
    // Once under tools, and once for each step that uses it.
    expect(screen.getAllByText('Dotting tool')).toHaveLength(3);
    guide.steps.forEach(({ title }) =>
      expect(screen.getByText(stepText(title, guide.swatches))).toBeOnTheScreen(),
    );
  });

  it('previews the set up to a step and returns to the finished set', async () => {
    await openGuide();
    expect(screen.getByRole('image', { name: 'Cherry Milk, finished set' })).toBeOnTheScreen();

    await userEvent.press(button(/^Step 2/));
    expect(button(/^Step 2/)).toBeSelected();
    expect(
      screen.getByRole('image', { name: 'Cherry Milk after step 2 of 6, Add the cherry red tips' }),
    ).toBeOnTheScreen();

    await userEvent.press(button(/^Step 2/));
    expect(button(/^Step 2/)).not.toBeSelected();
    expect(screen.getByRole('image', { name: 'Cherry Milk, finished set' })).toBeOnTheScreen();
  });

  it('saves the guide as a set and opens it', async () => {
    await openGuide();
    await userEvent.press(
      await screen.findByRole('button', { name: 'Start painting', busy: false }),
    );
    expect(await storedSets()).toHaveLength(1);
    const [set] = await storedSets();
    expect(set?.guide).toEqual(guide);
    expect(screen).toHavePathname(`/paint/${set?.id}`);
  });

  it('continues an unfinished set', async () => {
    await store([savedSet('done', allStepIds), savedSet('started', ['base'])]);
    await openGuide();
    await userEvent.press(await screen.findByRole('button', { name: 'Continue painting' }));
    expect(screen).toHavePathname('/paint/started');
    // The paint screen opens at the first step that is not done.
    expect(screen.getByRole('header', { name: 'Add the cherry red tips' })).toBeOnTheScreen();
    expect(await storedSets()).toHaveLength(2);
  });

  it('can start a new set next to an unfinished one, and again after coming back', async () => {
    await store([savedSet('started', ['base'])]);
    await openGuide();
    await userEvent.press(await screen.findByRole('button', { name: 'Start a new set' }));
    expect(screen).not.toHavePathname('/paint/started');
    expect(await storedSets()).toHaveLength(2);

    await testRouter.back();
    await userEvent.press(button('Start a new set'));
    expect(await storedSets()).toHaveLength(3);
  });

  it('starts afresh when every saved set of the guide is finished', async () => {
    await store([savedSet('done', allStepIds)]);
    await openGuide();
    expect(
      await screen.findByRole('button', { name: 'Start painting', busy: false }),
    ).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Continue painting' })).toBeNull();
  });

  it('waits for saved sets to load, with the guide already readable', async () => {
    nextRead(() => new Promise(() => {}));
    await openGuide();
    expect(screen.getByRole('header', { name: 'Cherry Milk' })).toBeOnTheScreen();
    expect(button('Start painting')).toBeBusy();
    expect(button('Start painting')).toBeDisabled();
  });

  it('explains a failed load and tries again', async () => {
    nextRead(() => Promise.reject(new Error('Cannot read')));
    await openGuide();
    expect(await screen.findByRole('alert')).toHaveTextContent(/did not load/);

    await userEvent.press(button('Try again'));
    expect(
      await screen.findByRole('button', { name: 'Start painting', busy: false }),
    ).toBeOnTheScreen();
  });

  it('helps when the guide does not exist', async () => {
    await openGuide('missing');
    expect(screen.getByRole('header', { name: 'This guide is not here' })).toBeOnTheScreen();
    await userEvent.press(button('See all guides'));
    expect(screen).toHavePathname('/');
  });
});
