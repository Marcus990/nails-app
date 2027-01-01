import type { Difficulty, NailLength, NailShape, Step, Tool } from './types';

/** What each tool is called on screen, in words a beginner can shop for. */
export const toolNames: Record<Tool, string> = {
  'polish-brush': 'Polish bottle brush',
  'liner-brush': 'Thin liner brush',
  'detail-brush': 'Small detail brush',
  'dotting-tool': 'Dotting tool',
  sponge: 'Makeup sponge',
  'striping-tape': 'Striping tape',
};

export const difficultyNames: Record<Difficulty, string> = {
  easy: 'Easy',
  medium: 'Medium',
  advanced: 'Advanced',
};

export const shapeNames: Record<NailShape, string> = {
  square: 'Square',
  squoval: 'Squoval',
  round: 'Round',
  almond: 'Almond',
  coffin: 'Coffin',
  stiletto: 'Stiletto',
};

export const lengthNames: Record<NailLength, string> = {
  short: 'Short',
  medium: 'Medium',
  long: 'Long',
};

/** Every tool the steps use, once each, in the order they are first needed. */
export function toolsForSteps(steps: readonly Pick<Step, 'tools'>[]): Tool[] {
  return [...new Set(steps.flatMap(({ tools }) => tools))];
}

/** The tools of one step on one line, such as "Thin liner brush, dotting tool". */
export function listTools(tools: readonly Tool[]): string {
  const [first, ...others] = tools.map((tool) => toolNames[tool]);
  return [first, ...others.map((name) => name.toLowerCase())].join(', ');
}

const MINUTES_PER_HOUR = 60;

function pluralise(count: number, unit: string): string {
  return `${count} ${unit}${count === 1 ? '' : 's'}`;
}

function describeDuration(
  minutes: number,
  hourText: (hours: number) => string,
  minuteText: (minutes: number) => string,
): string {
  const total = Math.round(minutes);
  const hours = Math.floor(total / MINUTES_PER_HOUR);
  const rest = total % MINUTES_PER_HOUR;
  const parts = [hours > 0 && hourText(hours), (rest > 0 || hours === 0) && minuteText(rest)];
  return parts.filter(Boolean).join(' ');
}

/** A duration to show, such as "50 min" or "1 hr 15 min". */
export function formatDuration(minutes: number): string {
  return describeDuration(
    minutes,
    (hours) => `${hours} hr`,
    (rest) => `${rest} min`,
  );
}

/** The same duration in full words for screen readers, such as "1 hour 15 minutes". */
export function spokenDuration(minutes: number): string {
  return describeDuration(
    minutes,
    (hours) => pluralise(hours, 'hour'),
    (rest) => pluralise(rest, 'minute'),
  );
}
