import { buildGuide } from '@/domain/testing/buildGuide';
import type { Layer, SavedSet } from '@/domain/types';

import {
  fingersInStep,
  firstUnfinishedStep,
  hasMarks,
  nextFinger,
  swatchesInStep,
} from './stepDetails';

const base = (swatchId: string): Layer => ({ stepId: 'base', swatchId, mark: { kind: 'fill' } });
const dots = (swatchId: string): Layer => ({
  stepId: 'dots',
  swatchId,
  mark: { kind: 'dots', centers: [{ x: 0.5, y: 0.5 }], radius: 0.1 },
});

const guide = buildGuide({
  steps: ['base', 'dots', 'top-coat'].map((id) => ({
    id,
    title: id,
    instruction: id,
    tools: ['polish-brush'],
    needsSetting: true,
  })),
  nails: [
    { finger: 'ring', layers: [base('red'), dots('pink')] },
    { finger: 'middle', layers: [base('pink')] },
    { finger: 'thumb', layers: [base('pink'), dots('red')] },
  ],
});

const savedSet = (completedStepIds: string[]): SavedSet => ({
  id: 'set-1',
  guide,
  completedStepIds,
  createdAt: '',
  updatedAt: '',
});

it.each([
  ['nothing is done', [], 0],
  ['the first step is done', ['base'], 1],
  ['a later step was done first', ['dots'], 0],
  ['every step is done', ['base', 'dots', 'top-coat'], 3],
])('resumes in the right place when %s', (_name, completed, expected) => {
  expect(firstUnfinishedStep(savedSet(completed))).toBe(expected);
});

it('knows which steps draw something', () => {
  expect(hasMarks(guide, 'dots')).toBe(true);
  expect(hasMarks(guide, 'top-coat')).toBe(false);
});

it('lists the nails a step paints, thumb first, and all of them for a top coat', () => {
  expect(fingersInStep(guide, 'dots')).toEqual(['thumb', 'ring']);
  expect(fingersInStep(guide, 'top-coat')).toEqual(['thumb', 'middle', 'ring']);
});

it('goes round the nails, including from one the step does not paint', () => {
  expect(nextFinger(['thumb', 'ring'], 'thumb')).toBe('ring');
  expect(nextFinger(['thumb', 'ring'], 'ring')).toBe('thumb');
  expect(nextFinger(['thumb', 'ring'], 'middle')).toBe('ring');
  expect(nextFinger(['ring'], 'ring')).toBeUndefined();
});

it('lists the colours of a step, or of one nail in it', () => {
  const ids = (...args: Parameters<typeof swatchesInStep>) =>
    swatchesInStep(...args).map(({ id }) => id);
  expect(ids(guide, 'dots')).toEqual(['pink', 'red']);
  expect(ids(guide, 'dots', 'ring')).toEqual(['pink']);
  expect(ids(guide, 'dots', 'middle')).toEqual([]);
  expect(ids(guide, 'top-coat')).toEqual([]);
});
