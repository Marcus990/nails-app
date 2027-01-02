import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, userEvent } from '@testing-library/react-native';
import * as Brightness from 'expo-brightness';
import * as KeepAwake from 'expo-keep-awake';
import { renderRouter, screen, testRouter } from 'expo-router/testing-library';
import { AppState, Dimensions, type AppStateStatus } from 'react-native';

import { buildGuide } from '@/domain/testing/buildGuide';
import type { Guide, Settings } from '@/domain/types';
import { DEFAULT_SETTINGS } from '@/library';
import { nailSizePresets } from '@/measure';

jest.mock('expo-device', () => ({ modelId: 'iPhone17,1' }));
jest.mock('expo-brightness', () => ({
  getBrightnessAsync: jest.fn(),
  setBrightnessAsync: jest.fn(),
}));
jest.mock('expo-keep-awake', () => ({
  activateKeepAwakeAsync: jest.fn(async () => undefined),
  deactivateKeepAwake: jest.fn(async () => undefined),
}));

/** The first test also compiles every screen of the app, which is slow without a cache. */
jest.setTimeout(30_000);

const APP_DIR = 'src/app';
const USER_BRIGHTNESS = 0.4;
const SCREEN = { width: 402, height: 874, scale: 3, fontScale: 1 };
const calibration = { pointsPerMm: 6, screenWidthPoints: SCREEN.width };
const calibrated: Settings = {
  ...DEFAULT_SETTINGS,
  nailSizes: nailSizePresets.M,
  calibration,
};

const base = buildGuide();
const guide = buildGuide({
  nails: [
    ...base.nails,
    { finger: 'thumb', layers: [{ stepId: 'base', swatchId: 'pink', mark: { kind: 'fill' } }] },
  ],
});

const stored = (data: unknown) => JSON.stringify({ version: 1, data });

async function openTrace({
  path = '/trace/set-1',
  settings = calibrated,
  savedGuide = guide,
}: { path?: string; settings?: Settings; savedGuide?: Guide } = {}) {
  const date = '2026-01-01T00:00:00.000Z';
  const set = {
    id: 'set-1',
    guide: savedGuide,
    completedStepIds: [],
    createdAt: date,
    updatedAt: date,
  };
  await AsyncStorage.setItem('coat-by-coat/sets', stored([set]));
  await AsyncStorage.setItem('coat-by-coat/settings', stored(settings));
  await renderRouter(APP_DIR, { initialUrl: path });
}

const findNail = (name: RegExp) => screen.findByRole('image', { name });
const press = (name: string) => userEvent.press(screen.getByRole('button', { name }));

let brightness: number;
let setAppState: (state: AppStateStatus) => Promise<void>;

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  brightness = USER_BRIGHTNESS;
  jest.mocked(Brightness.getBrightnessAsync).mockImplementation(async () => brightness);
  jest.mocked(Brightness.setBrightnessAsync).mockImplementation(async (value) => {
    brightness = value;
  });
  jest.spyOn(Dimensions, 'get').mockReturnValue(SCREEN);

  const listeners = new Set<(state: AppStateStatus) => void>();
  AppState.currentState = 'active';
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
    listeners.add(listener);
    return { remove: () => listeners.delete(listener) };
  });
  setAppState = (state) =>
    act(async () => {
      AppState.currentState = state;
      listeners.forEach((listener) => listener(state));
    });
});

afterEach(() => jest.restoreAllMocks());

describe('drawing', () => {
  it('draws the nail at true size for the finger', async () => {
    await openTrace();
    expect(await findNail(/^Index nail, life size, 12 mm wide/)).toHaveStyle({
      width: 72,
      height: 126,
    });

    await press('Thumb');
    expect(screen.getByRole('image', { name: /^Thumb nail, life size, 16 mm wide/ })).toHaveStyle({
      width: 96,
      height: 168,
    });
  });

  it('keeps true size and says so when the nail is longer than the space', async () => {
    await openTrace();
    const nail = await findNail(/^Index/);
    await fireEvent(screen.getByTestId('trace-stage'), 'layout', {
      nativeEvent: { layout: { height: 100, width: 402, x: 0, y: 0 } },
    });
    expect(screen.getByText(/longer than the space above/)).toBeOnTheScreen();
    expect(nail).toHaveStyle({ width: 72, height: 126 });
  });

  it('opens on the step and finger in the link', async () => {
    await openTrace({ path: '/trace/set-1?stepId=dots&finger=index' });
    await findNail(/^Index.*Add the dots/);
    expect(screen.getByRole('button', { name: '2. Add the dots' })).toBeSelected();
    expect(screen.getByRole('button', { name: 'Index' })).toBeSelected();
  });

  it('ignores a step and finger that the set does not have', async () => {
    await openTrace({ path: '/trace/set-1?stepId=gone&finger=ring' });
    await findNail(/^Index.*All steps/);
    expect(screen.getByRole('button', { name: 'All steps' })).toBeSelected();
  });

  it('explains steps with nothing to trace', async () => {
    await openTrace();
    await findNail(/^Index/);
    await press('1. Paint the base');
    expect(screen.getByText(/full coat has no lines/)).toBeOnTheScreen();
    await press('Colour');
    expect(screen.queryByText(/full coat has no lines/)).toBeNull();
    await press('Thumb');
    await press('2. Add the dots');
    expect(screen.getByText(/skips this nail/)).toBeOnTheScreen();
  });

  it('explains the faint lines of earlier steps', async () => {
    const steps = [...base.steps, { ...base.steps[1]!, id: 'shine', title: 'Add the shine' }];
    await openTrace({ savedGuide: buildGuide({ steps }), path: '/trace/set-1?stepId=shine' });
    await findNail(/Add the shine/);
    expect(screen.getByText(/Faint lines/)).toBeOnTheScreen();
    await press('All steps');
    expect(screen.queryByText(/Faint lines/)).toBeNull();
  });

  it('mirrors for peel-off decals', async () => {
    await openTrace();
    await findNail(/^Index/);
    const mirror = screen.getByRole('switch', { name: 'Mirror' });
    expect(mirror).not.toBeChecked();
    expect(screen.getByText(/peel-off decals/)).toBeOnTheScreen();
    await userEvent.press(mirror);
    expect(screen.getByRole('switch', { name: 'Mirror' })).toBeChecked();
    expect(screen.getByRole('image', { name: /Mirrored/ })).toBeOnTheScreen();
  });

  it('warns to protect the phone', async () => {
    await openTrace();
    await findNail(/^Index/);
    expect(screen.getByText(/clear film.*wet gel.*lamp/)).toBeOnTheScreen();
  });
});

describe('lock', () => {
  it('hides the controls until the bar is held', async () => {
    await openTrace();
    await findNail(/^Index/);
    await press('Lock to trace');
    expect(screen.queryByRole('button', { name: 'Thumb' })).toBeNull();
    expect(screen.queryByRole('switch')).toBeNull();
    expect(screen.getByRole('image', { name: /^Index/ })).toBeOnTheScreen();
    expect(screen.getByText(/Press and hold here to unlock/)).toBeOnTheScreen();

    await press('Unlock the drawing');
    expect(screen.queryByRole('button', { name: 'Thumb' })).toBeNull();

    await userEvent.longPress(screen.getByRole('button', { name: 'Unlock the drawing' }), {
      duration: 1200,
    });
    expect(screen.getByRole('button', { name: 'Thumb' })).toBeOnTheScreen();
  });

  it('unlocks at once for VoiceOver, which cannot hold', async () => {
    await openTrace();
    await findNail(/^Index/);
    await press('Lock to trace');
    await fireEvent(screen.getByRole('button', { name: 'Unlock the drawing' }), 'accessibilityTap');
    expect(screen.getByRole('button', { name: 'Lock to trace' })).toBeOnTheScreen();
  });
});

describe('screen light', () => {
  it('is at full brightness and awake only while the screen is in use', async () => {
    await openTrace();
    await findNail(/^Index/);
    expect(brightness).toBe(1);
    expect(KeepAwake.activateKeepAwakeAsync).toHaveBeenCalled();

    await setAppState('inactive');
    expect(brightness).toBe(USER_BRIGHTNESS);
    await setAppState('active');
    expect(brightness).toBe(1);

    await press('Change nail sizes');
    expect(screen).toHavePathname('/settings');
    expect(brightness).toBe(USER_BRIGHTNESS);
    expect(KeepAwake.deactivateKeepAwake).toHaveBeenCalled();
  });

  it('is put back when the screen closes', async () => {
    await openTrace();
    await findNail(/^Index/);
    await testRouter.back();
    expect(brightness).toBe(USER_BRIGHTNESS);
  });

  it('asks for help when the brightness cannot be raised', async () => {
    jest.mocked(Brightness.setBrightnessAsync).mockRejectedValue(new Error('Not allowed'));
    await openTrace();
    await findNail(/^Index/);
    expect(await screen.findByText(/brightness could not be raised/)).toBeOnTheScreen();
  });
});

describe('screen size prompt', () => {
  it('stays away once the screen is measured', async () => {
    await openTrace();
    await findNail(/^Index/);
    expect(screen.queryByRole('button', { name: 'Check size' })).toBeNull();
  });

  it('can be dismissed', async () => {
    await openTrace({ settings: DEFAULT_SETTINGS });
    await findNail(/^Index/);
    expect(screen.getByText(/Not measured on your phone/)).toBeOnTheScreen();
    await press('Not now');
    expect(screen.queryByText(/Not measured on your phone/)).toBeNull();
  });

  it('returns when a saved size was made on another screen, and opens the check', async () => {
    await openTrace({
      settings: { ...calibrated, calibration: { ...calibration, screenWidthPoints: 320 } },
    });
    await findNail(/^Index/);
    expect(screen.getByText(/for another screen/)).toBeOnTheScreen();
    await press('Check size');
    expect(screen).toHavePathname('/calibrate');
  });
});

describe('without a set', () => {
  it('explains an unknown set and leads to the saved ones', async () => {
    await openTrace({ path: '/trace/gone' });
    expect(await screen.findByText('This set is not on your phone')).toBeOnTheScreen();
    expect(Brightness.setBrightnessAsync).not.toHaveBeenCalled();
    await press('Go to My sets');
    expect(screen).toHavePathname('/sets');
  });

  it('shows an error that can be tried again', async () => {
    // One read for the sets and one for the settings.
    const failure = new Error('Cannot read');
    jest.mocked(AsyncStorage.getItem).mockRejectedValueOnce(failure).mockRejectedValueOnce(failure);
    await openTrace();
    expect(await screen.findByText('This set could not be opened')).toBeOnTheScreen();
    await press('Try again');
    expect(await findNail(/^Index/)).toBeOnTheScreen();
  });

  it('shows that it is loading', async () => {
    const pending = new Promise<never>(() => undefined);
    jest.mocked(AsyncStorage.getItem).mockReturnValueOnce(pending).mockReturnValueOnce(pending);
    await openTrace();
    expect(screen.getByLabelText('Loading your set')).toBeOnTheScreen();
  });
});
