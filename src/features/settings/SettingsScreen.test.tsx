import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, userEvent, waitFor } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';
import { Dimensions } from 'react-native';
import { State } from 'react-native-gesture-handler';
import { fireGestureHandler, getByGestureTestId } from 'react-native-gesture-handler/jest-utils';

import type { Settings } from '@/domain/types';
import { DEFAULT_SETTINGS } from '@/library';
import { BANK_CARD_MM } from '@/measure';

import { CARD_EDGE_TEST_ID } from './CardOutline';

jest.mock('expo-device', () => ({ modelId: 'iPhone17,1' }));

/** The first test also compiles every screen of the app, which is slow without a cache. */
jest.setTimeout(30_000);

const APP_DIR = 'src/app';
const SETTINGS_KEY = 'coat-by-coat/settings';
const SCREEN = { width: 402, height: 874, scale: 3, fontScale: 1 };
const calibration = { pointsPerMm: 6, screenWidthPoints: SCREEN.width };

async function open(path: string, settings: Settings = DEFAULT_SETTINGS) {
  await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify({ version: 1, data: settings }));
  await renderRouter(APP_DIR, { initialUrl: path });
}

async function savedSettings(): Promise<Settings> {
  return JSON.parse((await AsyncStorage.getItem(SETTINGS_KEY)) ?? '{}').data;
}

const press = (name: string) => userEvent.press(screen.getByRole('button', { name }));

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  jest.spyOn(Dimensions, 'get').mockReturnValue(SCREEN);
});

afterEach(() => jest.restoreAllMocks());

describe('settings', () => {
  it('saves the polish system', async () => {
    await open('/settings');
    expect(await screen.findByRole('button', { name: 'Gel' })).toBeSelected();
    await press('Regular');
    expect(screen.getByRole('button', { name: 'Regular' })).toBeSelected();
    await waitFor(async () => expect((await savedSettings()).polishSystem).toBe('regular'));
  });

  it('applies a preset and adjusts one finger', async () => {
    await open('/settings');
    expect(await screen.findByRole('button', { name: 'M' })).toBeSelected();
    expect(screen.getByText(/flat across its widest part.*vary between brands/)).toBeOnTheScreen();

    await press('S');
    expect(screen.getByLabelText('Thumb')).toHaveAccessibilityValue({ text: '15 mm' });
    await press('Thumb: larger');
    expect(screen.getByLabelText('Thumb')).toHaveAccessibilityValue({ text: '15.5 mm' });
    expect(screen.getByRole('button', { name: 'S' })).not.toBeSelected();
    await waitFor(async () => expect((await savedSettings()).nailSizes.thumb).toBe(15.5));
  });

  it('lets VoiceOver adjust a width with swipes', async () => {
    await open('/settings');
    const ring = await screen.findByLabelText('Ring');
    await fireEvent(ring, 'accessibilityAction', { nativeEvent: { actionName: 'decrement' } });
    expect(ring).toHaveAccessibilityValue({ text: '11.5 mm' });
  });

  it('stops at the limits', async () => {
    await open('/settings', {
      ...DEFAULT_SETTINGS,
      nailSizes: { ...DEFAULT_SETTINGS.nailSizes, thumb: 22, pinky: 5 },
    });
    expect(await screen.findByRole('button', { name: 'Thumb: larger' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Pinky: smaller' })).toBeDisabled();
  });

  it('says when a change is not saved and tries again', async () => {
    await open('/settings');
    await screen.findByRole('button', { name: 'Gel' });
    jest.mocked(AsyncStorage.setItem).mockRejectedValueOnce(new Error('Disk full'));
    await press('Regular');
    expect(await screen.findByText(/not saved on this phone yet/)).toBeOnTheScreen();
    await press('Try again');
    expect(screen.queryByText(/not saved on this phone yet/)).toBeNull();
  });

  it('says when damaged settings were replaced', async () => {
    await AsyncStorage.setItem(SETTINGS_KEY, 'damaged');
    await renderRouter(APP_DIR, { initialUrl: '/settings' });
    expect(await screen.findByText(/could not be read/)).toBeOnTheScreen();
    await press('OK');
    expect(screen.queryByText(/could not be read/)).toBeNull();
  });

  it('shows loading, then an error that can be tried again', async () => {
    let fail: (reason: Error) => void = () => undefined;
    const pending = new Promise<never>((_resolve, reject) => (fail = reject));
    // One read for the sets and one for the settings.
    jest.mocked(AsyncStorage.getItem).mockReturnValueOnce(pending).mockReturnValueOnce(pending);
    await open('/settings');
    expect(screen.getByLabelText('Loading settings')).toBeOnTheScreen();
    await act(async () => fail(new Error('Cannot read')));
    expect(screen.getByText('Settings could not be opened')).toBeOnTheScreen();
    await press('Try again');
    expect(await screen.findByRole('button', { name: 'Gel' })).toBeOnTheScreen();
  });

  it('explains the screen size and opens the check', async () => {
    await open('/settings');
    expect(await screen.findByText(/Set for this phone model/)).toBeOnTheScreen();
    await press('Check screen size');
    expect(screen).toHavePathname('/calibrate');
  });
});

describe('screen size check', () => {
  const dragEdge = (translationX: number) =>
    act(async () =>
      fireGestureHandler(getByGestureTestId(CARD_EDGE_TEST_ID), [
        { state: State.BEGAN, translationX: 0 },
        { state: State.ACTIVE, translationX: 0 },
        { translationX },
        { state: State.END, translationX },
      ]),
    );

  it('starts at the current scale and saves an adjusted width', async () => {
    await open('/calibrate', { ...DEFAULT_SETTINGS, calibration });
    const start = BANK_CARD_MM.shortSide * calibration.pointsPerMm;
    await screen.findByRole('header', { name: 'Check screen size' });
    expect(screen.getByTestId('card-outline')).toHaveStyle({ width: start });

    await press('Fine adjustment: larger');
    await press('Fine adjustment: larger');
    await press('Save screen size');
    await waitFor(async () =>
      expect((await savedSettings()).calibration).toEqual({
        pointsPerMm: expect.closeTo((start + 1) / BANK_CARD_MM.shortSide, 5),
        screenWidthPoints: SCREEN.width,
      }),
    );
    expect(screen).not.toHavePathname('/calibrate');
  });

  it('follows the dragged edge', async () => {
    await open('/calibrate', { ...DEFAULT_SETTINGS, calibration });
    await screen.findByTestId('card-outline');
    const start = BANK_CARD_MM.shortSide * calibration.pointsPerMm;
    await dragEdge(12);
    expect(screen.getByTestId('card-outline')).toHaveStyle({ width: start + 12 });
  });

  it('will not save a width no bank card could have', async () => {
    await open('/calibrate', { ...DEFAULT_SETTINGS, calibration });
    await screen.findByTestId('card-outline');
    await dragEdge(-110);
    expect(screen.getByText(/too narrow for a bank card/)).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Save screen size' })).toBeDisabled();
  });

  it('stays on the screen however far the edge is dragged', async () => {
    await open('/calibrate', { ...DEFAULT_SETTINGS, calibration });
    await screen.findByTestId('card-outline');
    await dragEdge(900);
    expect(screen.getByTestId('card-outline')).toHaveStyle({ width: SCREEN.width - 16 });
  });

  it('says that no card details are seen or stored', async () => {
    await open('/calibrate');
    expect(await screen.findByText(/does not see or store any card details/)).toBeOnTheScreen();
  });

  it('can be reset', async () => {
    await open('/calibrate', { ...DEFAULT_SETTINGS, calibration });
    expect(await screen.findByText(/Measured with your card/)).toBeOnTheScreen();
    await press('Reset screen size');
    expect(screen.getByText(/Set for this phone model/)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Reset screen size' })).toBeNull();
    await waitFor(async () => expect((await savedSettings()).calibration).toBeUndefined());
  });
});
