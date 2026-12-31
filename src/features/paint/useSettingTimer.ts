import { useEffect, useMemo, useReducer } from 'react';
import { AppState } from 'react-native';

import {
  createTimer,
  remainingMs,
  settingTimerReducer,
  untilNextSecond,
  type TimerPhase,
  type TimerPreset,
} from './settingTimer';

export type SettingTimer = {
  phase: TimerPhase['name'];
  remainingMs: number;
  canShorten: boolean;
  canLengthen: boolean;
  /** Starts, or carries on after a pause. */
  start: () => void;
  pause: () => void;
  reset: () => void;
  shorten: () => void;
  lengthen: () => void;
};

type Options = {
  preset: TimerPreset;
  /** Called once each time the timer runs out. Keep it stable between renders. */
  onFinish: () => void;
  now?: () => number;
};

const systemClock = () => Date.now();

/** A countdown that is still right after the app was in the background. */
export function useSettingTimer({ preset, onFinish, now = systemClock }: Options): SettingTimer {
  const [state, dispatch] = useReducer(settingTimerReducer, preset.defaultMs, createTimer);
  const { durationMs, phase } = state;
  const left = remainingMs(state);
  const running = phase.name === 'running';
  const finished = phase.name === 'finished';

  // Every tick makes a new phase, so depending on it schedules the next one.
  useEffect(() => {
    if (phase.name !== 'running') return;
    const tick = () => dispatch({ type: 'tick', now: now() });
    const timeout = setTimeout(tick, untilNextSecond(phase.remainingMs));
    return () => clearTimeout(timeout);
  }, [phase, now]);

  useEffect(() => {
    if (!running) return;
    const subscription = AppState.addEventListener('change', (appState) => {
      if (appState === 'active') dispatch({ type: 'tick', now: now() });
    });
    return () => subscription.remove();
  }, [running, now]);

  useEffect(() => {
    if (finished) onFinish();
  }, [finished, onFinish]);

  return useMemo(() => {
    const setDuration = (ms: number) =>
      dispatch({
        type: 'setDuration',
        durationMs: Math.min(Math.max(ms, preset.minMs), preset.maxMs),
      });
    return {
      phase: phase.name,
      remainingMs: left,
      canShorten: durationMs > preset.minMs,
      canLengthen: durationMs < preset.maxMs,
      start: () => dispatch({ type: 'start', now: now() }),
      pause: () => dispatch({ type: 'pause', now: now() }),
      reset: () => dispatch({ type: 'reset' }),
      shorten: () => setDuration(durationMs - preset.stepMs),
      lengthen: () => setDuration(durationMs + preset.stepMs),
    };
  }, [phase.name, left, durationMs, preset, now]);
}
