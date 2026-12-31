import { act, fireEvent, userEvent, waitFor } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';
import { useKeepAwake } from 'expo-keep-awake';
import { useLocalSearchParams } from 'expo-router';
import { renderRouter, screen } from 'expo-router/testing-library';
import { AccessibilityInfo, AppState, Text } from 'react-native';

import { buildGuide } from '@/domain/testing/buildGuide';
import type { Guide, PolishSystem } from '@/domain/types';
import { LibraryProvider } from '@/library';
import { MemoryStore } from '@/library/testing/memoryStore';
import { nailSizePresets } from '@/measure';

import { PaintScreen } from './PaintScreen';

jest.mock('expo-haptics', () => ({
  notificationAsync: jest.fn(() => Promise.resolve()),
  NotificationFeedbackType: { Success: 'success' },
}));
jest.mock('expo-keep-awake', () => ({ useKeepAwake: jest.fn() }));

const SETS_KEY = 'coat-by-coat/sets';
const SETTINGS_KEY = 'coat-by-coat/settings';
const CREATED = '2026-01-01T00:00:00.000Z';

const base = buildGuide();
const guide = buildGuide({
  title: 'Cherry bows',
  steps: [
    { ...base.steps[0]!, tip: 'Keep polish off your skin.' },
    { ...base.steps[1]!, needsSetting: false },
    {
      id: 'top-coat',
      title: 'Top coat',
      instruction: 'Seal the free edge.',
      tool: 'polish-brush',
      needsSetting: true,
    },
  ],
  nails: [
    { finger: 'thumb', layers: base.nails[0]!.layers },
    { finger: 'middle', layers: base.nails[0]!.layers.slice(0, 1) },
    { finger: 'ring', layers: base.nails[0]!.layers },
  ],
});

const stored = (data: unknown) => JSON.stringify({ version: 1, data });

type Options = {
  completedStepIds?: string[];
  polishSystem?: PolishSystem;
  savedGuide?: Guide;
  setId?: string;
  prepare?: (storage: MemoryStore) => void;
};

async function openPaint({
  completedStepIds = [],
  polishSystem = 'gel',
  savedGuide = guide,
  setId = 'set-1',
  prepare,
}: Options = {}) {
  const storage = new MemoryStore({
    [SETS_KEY]: stored([
      { id: 'set-1', guide: savedGuide, completedStepIds, createdAt: CREATED, updatedAt: CREATED },
    ]),
    [SETTINGS_KEY]: stored({ polishSystem, nailSizes: nailSizePresets.M }),
  });
  prepare?.(storage);
  function PaintRoute() {
    const params = useLocalSearchParams<{ setId: string }>();
    return (
      <LibraryProvider storage={storage}>
        <PaintScreen setId={params.setId} />
      </LibraryProvider>
    );
  }
  const TraceRoute = () => <Text>{JSON.stringify(useLocalSearchParams())}</Text>;
  const EmptyRoute = () => null;
  await renderRouter(
    {
      'paint/[setId]': PaintRoute,
      'trace/[setId]': TraceRoute,
      'set/[setId]': EmptyRoute,
      sets: EmptyRoute,
    },
    { initialUrl: `/paint/${setId}` },
  );
  await waitFor(() => expect(screen.queryByLabelText('Loading your set')).toBeNull());
  return storage;
}

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const press = async (name: string | RegExp) => userEvent.press(button(name));
const completedIn = (storage: MemoryStore) =>
  JSON.parse(storage.items.get(SETS_KEY)!).data[0].completedStepIds;

let announce: jest.SpyInstance;
beforeEach(() => {
  jest.clearAllMocks();
  announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockReturnValue(undefined);
});
afterEach(() => jest.restoreAllMocks());

describe('a step', () => {
  it('shows what to do, with which tool and colours', async () => {
    await openPaint();
    expect(screen.getByText('Step 1 of 3')).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Paint the base' })).toBeOnTheScreen();
    expect(screen.getByText('Apply two thin coats.')).toBeOnTheScreen();
    expect(screen.getByText('Tip: Keep polish off your skin.')).toBeOnTheScreen();
    expect(screen.getByText('Tool: Polish bottle brush')).toBeOnTheScreen();
    expect(screen.getByText('Milky pink')).toBeOnTheScreen();
    expect(screen.queryByText('Cherry red')).toBeNull();
    expect(
      screen.getByRole('image', { name: 'Your set after this step: Paint the base' }),
    ).toBeOnTheScreen();
    expect(button('Back')).toBeDisabled();
  });

  it('keeps the screen awake', async () => {
    await openPaint();
    expect(useKeepAwake).toHaveBeenCalled();
  });

  it('marks a step as done with Next, and Back does not undo it', async () => {
    const storage = await openPaint();
    await press('Next');
    expect(screen.getByText('Step 2 of 3')).toBeOnTheScreen();
    expect(announce).toHaveBeenCalledWith('Step 2 of 3: Add the dots');
    expect(screen.getByRole('progressbar', { name: 'Painting progress' })).toHaveAccessibilityValue(
      {
        text: '1 of 3 steps done',
      },
    );
    await waitFor(() => expect(completedIn(storage)).toEqual(['base']));

    await press('Back');
    expect(screen.getByText('Step 1 of 3')).toBeOnTheScreen();
    expect(completedIn(storage)).toEqual(['base']);
  });

  it('resumes at the first unfinished step', async () => {
    await openPaint({ completedStepIds: ['base'] });
    expect(screen.getByText('Step 2 of 3')).toBeOnTheScreen();
  });

  it('says when progress could not be saved, and saves it again', async () => {
    const storage = await openPaint({ prepare: (store) => store.failNextWrite() });
    await press('Next');
    expect(
      await screen.findByRole('alert', {
        name: 'Your progress could not be saved on this phone.',
      }),
    ).toBeOnTheScreen();
    await press('Save again');
    await waitFor(() => expect(completedIn(storage)).toEqual(['base']));
    expect(screen.queryByRole('button', { name: 'Save again' })).toBeNull();
  });
});

describe('an enlarged nail', () => {
  it('moves between the nails this step paints and back to the set', async () => {
    await openPaint({ completedStepIds: ['base'] });
    await press('Enlarge the thumb nail, painted in this step');
    expect(screen.getByRole('header', { name: 'Thumb nail' })).toBeOnTheScreen();

    await press('Next nail: ring');
    expect(
      screen.getByRole('image', { name: 'The ring nail after this step: Add the dots' }),
    ).toBeOnTheScreen();

    await press('Show all nails');
    expect(button('Enlarge the middle nail')).toBeOnTheScreen();
  });

  it('says when a nail is left alone in this step', async () => {
    await openPaint({ completedStepIds: ['base'] });
    await press('Enlarge the middle nail');
    expect(screen.getByText('Nothing to paint on this nail in this step.')).toBeOnTheScreen();
    expect(button('Next nail: ring')).toBeOnTheScreen();
  });

  it('offers no next nail when the set has only one', async () => {
    await openPaint({ savedGuide: buildGuide() });
    await press(/^Enlarge the index nail/);
    expect(screen.queryByRole('button', { name: /^Next nail/ })).toBeNull();
  });
});

describe('tracing', () => {
  it('opens the outlines of this step', async () => {
    await openPaint();
    await press('Trace this step');
    expect(screen).toHavePathname('/trace/set-1');
    expect(screen).toHaveSearchParams({ setId: 'set-1', stepId: 'base' });
  });

  it('opens the outline of the enlarged nail', async () => {
    await openPaint();
    await press(/^Enlarge the ring nail/);
    await press('Trace this step');
    expect(screen).toHaveSearchParams({ setId: 'set-1', stepId: 'base', finger: 'ring' });
  });

  it('is not offered for a step without marks', async () => {
    await openPaint({ completedStepIds: ['base', 'dots'] });
    expect(screen.getByText('Step 3 of 3')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Trace this step' })).toBeNull();
  });
});

describe('the finished set', () => {
  it('appears after the last step and leads to the set', async () => {
    const storage = await openPaint({ completedStepIds: ['base', 'dots'] });
    await press('Finish');
    expect(screen.getByRole('header', { name: 'Your set is finished' })).toBeOnTheScreen();
    await waitFor(() => expect(completedIn(storage)).toEqual(['base', 'dots', 'top-coat']));
    await press('View this set');
    expect(screen).toHavePathname('/set/set-1');
  });

  it('leads to My sets, or back to the last step', async () => {
    await openPaint({ completedStepIds: ['base', 'dots', 'top-coat'] });
    await press('Back to the last step');
    expect(screen.getByText('Step 3 of 3')).toBeOnTheScreen();
    await press('Finish');
    await press('Go to My sets');
    expect(screen).toHavePathname('/sets');
  });
});

describe('the setting timer', () => {
  /** Opens the screen with real timers, then freezes the clock so tests can move it. */
  async function openWithClock(options?: Options) {
    await openPaint(options);
    jest.useFakeTimers();
  }
  const tap = (name: string) => fireEvent.press(button(name));
  /** One second at a time, because each tick schedules the next one after it renders. */
  const advance = async (ms: number) => {
    for (let passed = 0; passed < ms; passed += 1000) {
      await act(async () => void jest.advanceTimersByTime(1000));
    }
  };
  afterEach(() => jest.useRealTimers());

  it('counts down a cure for gel and tells the user when it is over', async () => {
    await openWithClock();
    expect(screen.getByRole('header', { name: 'Cure timer' })).toBeOnTheScreen();
    expect(screen.getByText("Follow your lamp and brand's time.")).toBeOnTheScreen();
    await tap('Start timer');
    await advance(15_000);
    expect(screen.getByRole('timer', { name: '45 seconds left' })).toHaveTextContent('0:45');
    expect(Haptics.notificationAsync).not.toHaveBeenCalled();

    await advance(45_000);
    expect(screen.getByRole('header', { name: 'Curing time is up' })).toBeOnTheScreen();
    expect(Haptics.notificationAsync).toHaveBeenCalledTimes(1);
    expect(announce).toHaveBeenCalledWith('Curing time is up');

    await tap('Reset timer');
    expect(screen.getByText('1:00')).toBeOnTheScreen();
  });

  it('allows more time for regular polish to dry', async () => {
    await openWithClock({ polishSystem: 'regular' });
    expect(screen.getByRole('header', { name: 'Drying timer' })).toBeOnTheScreen();
    expect(screen.getByText('2:00')).toBeOnTheScreen();
  });

  it('can be made longer and shorter, within limits', async () => {
    await openWithClock();
    await tap('10 seconds more');
    expect(screen.getByText('1:10')).toBeOnTheScreen();
    for (let presses = 0; presses < 6; presses++) await tap('10 seconds less');
    expect(screen.getByText('0:10')).toBeOnTheScreen();
    expect(button('10 seconds less')).toBeDisabled();
  });

  it('pauses and carries on', async () => {
    await openWithClock();
    await tap('Start timer');
    await advance(20_000);
    await tap('Pause timer');
    await advance(60_000);
    expect(screen.getByText('0:40')).toBeOnTheScreen();
    await tap('Resume timer');
    await advance(10_000);
    expect(screen.getByText('0:30')).toBeOnTheScreen();
  });

  it('is right again as soon as the app comes back from the background', async () => {
    const listeners = jest.spyOn(AppState, 'addEventListener');
    await openWithClock();
    await tap('Start timer');
    // The clock moves on while the app's own timers stand still, as in the background.
    jest.setSystemTime(Date.now() + 25_000);
    expect(screen.getByText('1:00')).toBeOnTheScreen();
    await act(async () => listeners.mock.calls.forEach(([, listener]) => listener('active')));
    expect(screen.getByText('0:35')).toBeOnTheScreen();
  });

  it('keeps running on the next step, even one that needs no timer', async () => {
    await openWithClock();
    await tap('Start timer');
    await tap('Next');
    await advance(10_000);
    expect(screen.getByText('Step 2 of 3')).toBeOnTheScreen();
    expect(screen.getByText('0:50')).toBeOnTheScreen();
  });

  it('is hidden on steps that do not need it', async () => {
    await openPaint({ completedStepIds: ['base'] });
    expect(screen.queryByRole('timer')).toBeNull();
  });
});

describe('when there is nothing to paint', () => {
  it('explains that the set is missing and leads to My sets', async () => {
    await openPaint({ setId: 'gone' });
    expect(screen.getByText('This set is not on your phone')).toBeOnTheScreen();
    await press('Go to My sets');
    expect(screen).toHavePathname('/sets');
  });

  it('offers to load again after an error', async () => {
    await openPaint({ prepare: (storage) => failSetsOnce(storage) });
    expect(await screen.findByText('Your sets could not be loaded')).toBeOnTheScreen();
    await press('Try again');
    expect(await screen.findByText('Step 1 of 3')).toBeOnTheScreen();
  });

  it('shows that it is loading', async () => {
    const storage = new MemoryStore();
    storage.getItem = () => new Promise(() => {});
    await renderRouter(
      {
        index: () => (
          <LibraryProvider storage={storage}>
            <PaintScreen setId="set-1" />
          </LibraryProvider>
        ),
      },
      { initialUrl: '/' },
    );
    expect(screen.getByRole('progressbar', { name: 'Loading your set' })).toBeOnTheScreen();
  });
});

/** Sets are the first thing the library reads. */
function failSetsOnce(storage: MemoryStore) {
  storage.failNextRead();
}
