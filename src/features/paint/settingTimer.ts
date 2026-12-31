import type { PolishSystem } from '@/domain/types';

const SECOND = 1000;
const MINUTE = 60 * SECOND;

export type TimerPreset = {
  title: string;
  advice: string;
  /** Shown and announced when the time is up. */
  doneMessage: string;
  defaultMs: number;
  minMs: number;
  maxMs: number;
  /** How much one press of the shorter or longer button changes the time. */
  stepMs: number;
};

/** Starting points only: lamps, brands and coat thickness differ, so every length can be changed. */
export const TIMER_PRESETS: Record<PolishSystem, TimerPreset> = {
  gel: {
    title: 'Cure timer',
    advice: "Follow your lamp and brand's time.",
    doneMessage: 'Curing time is up',
    defaultMs: 60 * SECOND,
    minMs: 10 * SECOND,
    maxMs: 5 * MINUTE,
    stepMs: 10 * SECOND,
  },
  regular: {
    title: 'Drying timer',
    advice: "Follow your brand's time. Thicker coats need longer.",
    doneMessage: 'Drying time is up',
    defaultMs: 2 * MINUTE,
    minMs: 30 * SECOND,
    maxMs: 15 * MINUTE,
    stepMs: 30 * SECOND,
  },
};

/** `endsAt` is a time of day, so a timer stays right while the app is in the background. */
export type TimerPhase =
  | { name: 'ready' }
  | { name: 'running'; endsAt: number; remainingMs: number }
  | { name: 'paused'; remainingMs: number }
  | { name: 'finished' };

export type SettingTimerState = { durationMs: number; phase: TimerPhase };

/** `now` is in milliseconds since 1970, like `Date.now()`. */
export type TimerAction =
  | { type: 'start'; now: number }
  | { type: 'pause'; now: number }
  | { type: 'tick'; now: number }
  | { type: 'reset' }
  /** Ignored once the timer has started. */
  | { type: 'setDuration'; durationMs: number };

const READY: TimerPhase = { name: 'ready' };
const FINISHED: TimerPhase = { name: 'finished' };

export function createTimer(durationMs: number): SettingTimerState {
  return { durationMs, phase: READY };
}

export function remainingMs({ durationMs, phase }: SettingTimerState): number {
  switch (phase.name) {
    case 'ready':
      return durationMs;
    case 'finished':
      return 0;
    default:
      return phase.remainingMs;
  }
}

/** Presses that make no sense in the current phase are ignored, so double taps are harmless. */
export function settingTimerReducer(
  state: SettingTimerState,
  action: TimerAction,
): SettingTimerState {
  const { phase } = state;
  switch (action.type) {
    case 'start': {
      if (phase.name !== 'ready' && phase.name !== 'paused') return state;
      const left = remainingMs(state);
      return {
        ...state,
        phase: { name: 'running', endsAt: action.now + left, remainingMs: left },
      };
    }
    case 'pause':
    case 'tick': {
      if (phase.name !== 'running') return state;
      const left = phase.endsAt - action.now;
      if (left <= 0) return { ...state, phase: FINISHED };
      return {
        ...state,
        phase:
          action.type === 'pause'
            ? { name: 'paused', remainingMs: left }
            : { ...phase, remainingMs: left },
      };
    }
    case 'reset':
      return phase.name === 'ready' ? state : { ...state, phase: READY };
    case 'setDuration':
      return phase.name === 'ready' ? { ...state, durationMs: action.durationMs } : state;
  }
}

/** Minutes and seconds, such as "1:05". Rounds up, so it reads 0:00 only when the time is up. */
export function formatTime(ms: number): string {
  const { minutes, seconds } = minutesAndSeconds(ms);
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

/** The time in words for screen readers, such as "1 minute 5 seconds". */
export function describeTime(ms: number): string {
  const { minutes, seconds } = minutesAndSeconds(ms);
  const parts = [
    ...(minutes > 0 ? [plural(minutes, 'minute')] : []),
    ...(seconds > 0 || minutes === 0 ? [plural(seconds, 'second')] : []),
  ];
  return parts.join(' ');
}

function minutesAndSeconds(ms: number) {
  const total = Math.ceil(ms / SECOND);
  return { minutes: Math.floor(total / 60), seconds: total % 60 };
}

function plural(count: number, unit: string): string {
  return `${count} ${unit}${count === 1 ? '' : 's'}`;
}

/** Time until the displayed seconds change next. */
export function untilNextSecond(ms: number): number {
  return ms % SECOND || SECOND;
}
