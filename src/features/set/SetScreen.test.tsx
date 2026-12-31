import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, userEvent, waitFor } from '@testing-library/react-native';
import { renderRouter, screen, testRouter } from 'expo-router/testing-library';
import { Alert } from 'react-native';

import { getGuide } from '@/catalogue';
import type { SavedSet } from '@/domain/types';
import { buildSet, readStoredSets, storeSets } from '@/library/testing/storeSets';

import { shareSet } from './share/shareSet';

jest.mock('./share/shareSet', () => ({ shareSet: jest.fn() }));
const shareSetMock = jest.mocked(shareSet);

const press = (name: string | RegExp) => userEvent.press(screen.getByRole('button', { name }));

async function openSet(overrides: Partial<SavedSet> = {}) {
  await storeSets([buildSet(overrides)]);
  await renderRouter('src/app', { initialUrl: '/set/set-1' });
  await screen.findByRole('header', { name: overrides.guide?.title ?? 'Test guide' });
}

async function editRed() {
  await openSet();
  await press('Change Cherry red');
}

beforeEach(async () => {
  await AsyncStorage.clear();
  shareSetMock.mockReset();
});
afterEach(() => jest.restoreAllMocks());

describe('a saved set', () => {
  it.each([
    [[], 'Not started', 'Start painting'],
    [['base'], 'Step 2 of 2', 'Continue painting'],
  ])('with %j done shows its progress and opens painting', async (done, progress, action) => {
    await openSet({ completedStepIds: done });
    expect(screen.getByText(progress)).toBeOnTheScreen();
    expect(screen.getByRole('image', { name: 'Test guide, finished design' })).toBeOnTheScreen();
    await press(action);
    expect(screen).toHavePathname('/paint/set-1');
  });

  it('starts a finished set again only after confirming', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await openSet({ completedStepIds: ['base', 'dots'] });
    await press('Paint again');
    expect(screen).toHavePathname('/set/set-1');
    expect((await readStoredSets())[0]?.completedStepIds).toHaveLength(2);

    const confirm = alert.mock.calls[0]?.[2]?.find(({ text }) => text === 'Paint again');
    await act(async () => confirm?.onPress?.());
    expect(screen).toHavePathname('/paint/set-1');
    expect((await readStoredSets())[0]?.completedStepIds).toEqual([]);
  });

  it('opens the outlines', async () => {
    await openSet();
    await press('Trace outlines');
    expect(screen).toHavePathname('/trace/set-1');
  });

  it('can be renamed, but not to nothing', async () => {
    await openSet();
    await press('Rename');
    const input = screen.getByLabelText('Set name');
    await userEvent.clear(input);
    expect(screen.getByRole('button', { name: 'Save name' })).toBeDisabled();
    await userEvent.type(input, 'Date night');
    await press('Save name');
    expect(screen.getByRole('header', { name: 'Date night' })).toBeOnTheScreen();
  });

  it('can be deleted and brought back', async () => {
    await openSet({ completedStepIds: ['base'] });
    await press('Delete set');
    expect(screen.getByText('Set deleted')).toBeOnTheScreen();
    expect(await readStoredSets()).toEqual([]);
    await press('Undo');
    expect(screen.getByText('Step 2 of 2')).toBeOnTheScreen();
  });

  it('leads back to My sets when the id is unknown', async () => {
    await renderRouter('src/app', { initialUrl: '/set/missing' });
    expect(await screen.findByText('Set not found')).toBeOnTheScreen();
    await press('Go to My sets');
    expect(screen).toHavePathname('/sets');
  });

  it('offers to save again after a failed save', async () => {
    await openSet();
    jest.mocked(AsyncStorage.setItem).mockRejectedValueOnce(new Error('Disk full'));
    await press('Rename');
    await userEvent.type(screen.getByLabelText('Set name'), ' two');
    await press('Save name');
    expect(await screen.findByRole('alert')).toHaveTextContent(/not saved/);
    await press('Save again');
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
    expect((await readStoredSets())[0]?.guide.title).toBe('Test guide two');
  });
});

describe('changing a colour', () => {
  it('previews a polish and saves it under its own name', async () => {
    await editRed();
    expect(screen.getByRole('button', { name: 'Reds' })).toBeSelected();
    await press('Blues');
    await press('Navy');
    expect(screen.getByRole('image', { name: 'Your nails with Navy' })).toBeOnTheScreen();
    expect((await readStoredSets())[0]?.guide.swatches[1]?.hex).toBe('#B3122D');

    await press('Use this colour');
    expect(screen.getByRole('button', { name: 'Change Navy' })).toBeOnTheScreen();
    expect((await readStoredSets())[0]?.guide.swatches[1]).toEqual({
      id: 'red',
      name: 'Navy',
      hex: '#172549',
    });
  });

  it('leaves the colour alone when cancelled or going back', async () => {
    await editRed();
    await press('Ruby');
    await press('Cancel');
    expect(screen.getByRole('button', { name: 'Change Cherry red' })).toBeOnTheScreen();

    await press('Change Cherry red');
    await press('Ruby');
    await testRouter.back();
    expect(screen).toHavePathname('/set/set-1');
    expect(screen.getByRole('button', { name: 'Change Cherry red' })).toBeOnTheScreen();
  });

  it('fine-tunes with VoiceOver', async () => {
    await editRed();
    const brightness = screen.getByLabelText('Brightness');
    expect(brightness).toHaveAccessibilityValue({ text: '70%' });
    await fireEvent(brightness, 'accessibilityAction', {
      nativeEvent: { actionName: 'decrement' },
    });
    expect(screen.getByLabelText('Brightness')).toHaveAccessibilityValue({ text: '65%' });
  });

  it('fine-tunes by dragging, and stops at the ends', async () => {
    await editRed();
    const hue = () => screen.getByLabelText('Hue');
    await fireEvent(hue(), 'layout', { nativeEvent: { layout: { width: 388 } } });
    await fireEvent(hue(), 'responderGrant', { nativeEvent: { locationX: 134, pageX: 150 } });
    expect(hue()).toHaveAccessibilityValue({ text: '120°' });
    await fireEvent(hue(), 'responderMove', { nativeEvent: { locationX: 5, pageX: 210 } });
    expect(hue()).toHaveAccessibilityValue({ text: '180°' });
    await fireEvent(hue(), 'responderMove', { nativeEvent: { locationX: 5, pageX: 900 } });
    expect(hue()).toHaveAccessibilityValue({ text: '360°' });
  });

  it('restores the colour a built-in design came with', async () => {
    const guide = getGuide('cherry-milk')!;
    const swatches = guide.swatches.map((swatch) =>
      swatch.id === 'cherry' ? { ...swatch, name: 'Navy', hex: '#172549' } : swatch,
    );
    await openSet({ guide: { ...guide, swatches } });
    await press('Change Navy');
    await press('Restore Cherry red');
    await press('Use this colour');
    expect(screen.getByRole('button', { name: 'Change Cherry red' })).toBeOnTheScreen();
  });
});

describe('sharing', () => {
  it('shows that it is working, once at a time', async () => {
    let finish = (_outcome: 'shared') => {};
    shareSetMock.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    await openSet();
    await press('Share picture');
    expect(screen.getByRole('button', { name: 'Share picture' })).toBeBusy();
    await act(async () => finish('shared'));
    expect(screen.getByRole('button', { name: 'Share picture' })).not.toBeBusy();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('offers another try after a failure', async () => {
    shareSetMock.mockRejectedValueOnce(new Error('No memory')).mockResolvedValueOnce('shared');
    await openSet();
    await press('Share picture');
    expect(screen.getByRole('alert')).toHaveTextContent('The picture could not be made.');
    await press('Try again');
    expect(shareSetMock).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('says when the phone cannot share', async () => {
    shareSetMock.mockResolvedValue('unavailable');
    await openSet();
    await press('Share picture');
    expect(screen.getByRole('alert')).toHaveTextContent(/cannot share/);
    await press('Dismiss');
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
