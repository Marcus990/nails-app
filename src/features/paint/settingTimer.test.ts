import {
  createTimer,
  describeTime,
  formatTime,
  remainingMs,
  settingTimerReducer,
  TIMER_PRESETS,
  untilNextSecond,
  type SettingTimerState,
  type TimerAction,
} from './settingTimer';

const MINUTE = 60_000;
const START = 1_000_000;

const run = (state: SettingTimerState, ...actions: TimerAction[]) =>
  actions.reduce(settingTimerReducer, state);

const ready = createTimer(MINUTE);
const running = run(ready, { type: 'start', now: START });

describe('settingTimerReducer', () => {
  it('counts down from the time it was started', () => {
    expect(remainingMs(ready)).toBe(MINUTE);
    expect(remainingMs(running)).toBe(MINUTE);
    expect(remainingMs(run(running, { type: 'tick', now: START + 1500 }))).toBe(58_500);
  });

  it('finishes exactly on time, and when it is checked long after', () => {
    for (const now of [START + MINUTE, START + 60 * MINUTE]) {
      const finished = run(running, { type: 'tick', now });
      expect(finished.phase.name).toBe('finished');
      expect(remainingMs(finished)).toBe(0);
    }
    expect(run(running, { type: 'tick', now: START + MINUTE - 1 }).phase.name).toBe('running');
  });

  it('does not count time spent paused', () => {
    const paused = run(running, { type: 'pause', now: START + 20_000 });
    expect(remainingMs(run(paused, { type: 'tick', now: START + 5 * MINUTE }))).toBe(40_000);

    const resumed = run(
      paused,
      { type: 'start', now: START + 5 * MINUTE },
      { type: 'tick', now: START + 5 * MINUTE + 10_000 },
    );
    expect(remainingMs(resumed)).toBe(30_000);
  });

  it('finishes when it is paused after its time ran out', () => {
    expect(run(running, { type: 'pause', now: START + 2 * MINUTE }).phase.name).toBe('finished');
  });

  it('keeps the chosen length after a reset', () => {
    const changed = run(ready, { type: 'setDuration', durationMs: 90_000 });
    const reset = run(changed, { type: 'start', now: START }, { type: 'reset' });
    expect(reset).toEqual(createTimer(90_000));
  });

  it('ignores presses that make no sense in the current phase', () => {
    const finished = run(running, { type: 'tick', now: START + MINUTE });
    expect(run(running, { type: 'start', now: START + 5000 })).toBe(running);
    expect(run(running, { type: 'setDuration', durationMs: 1 })).toBe(running);
    expect(run(finished, { type: 'start', now: START })).toBe(finished);
    expect(run(ready, { type: 'pause', now: START })).toBe(ready);
    expect(run(ready, { type: 'reset' })).toBe(ready);
  });
});

it.each(Object.entries(TIMER_PRESETS))('%s starts within its own limits', (_system, preset) => {
  expect(preset.defaultMs).toBeGreaterThanOrEqual(preset.minMs);
  expect(preset.defaultMs).toBeLessThanOrEqual(preset.maxMs);
});

it.each([
  [0, '0:00', '0 seconds'],
  [1, '0:01', '1 second'],
  [59_001, '1:00', '1 minute'],
  [65_000, '1:05', '1 minute 5 seconds'],
  [600_000, '10:00', '10 minutes'],
])('shows and reads %d ms as %s', (ms, shown, read) => {
  expect(formatTime(ms)).toBe(shown);
  expect(describeTime(ms)).toBe(read);
});

it.each([
  [60_000, 1000],
  [59_250, 250],
])('waits from %d ms until the next whole second', (ms, wait) => {
  expect(untilNextSecond(ms)).toBe(wait);
});
