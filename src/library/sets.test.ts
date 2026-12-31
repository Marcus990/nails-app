import { buildGuide } from '@/domain/testing/buildGuide';

import {
  addSet,
  changeOutline,
  changeSwatchColour,
  createSet,
  findDeletable,
  findUnfinishedSet,
  removeSet,
  renameSet,
  resetProgress,
  restoreSet,
  setStepCompleted,
  toggleStep,
  type Sets,
} from './sets';

const CREATED = '2026-01-01T00:00:00.000Z';
const LATER = '2026-01-02T00:00:00.000Z';

const sets: Sets = ['a', 'b', 'c'].map((id) => createSet(buildGuide(), id, CREATED));

describe('changes to sets', () => {
  it.each<[string, (sets: Sets) => Sets]>([
    ['renaming', (list) => renameSet(list, 'b', 'New name', LATER)],
    ['toggling a step', (list) => toggleStep(list, 'b', 'dots', LATER)],
    [
      'changing a colour',
      (list) => changeSwatchColour(list, 'b', 'red', { hex: '#000000' }, LATER),
    ],
    ['changing the outline', (list) => changeOutline(list, 'b', { length: 'long' }, LATER)],
  ])('stamps only the changed set when %s', (_name, change) => {
    const original = JSON.stringify(sets);
    const changed = change(sets);
    expect(changed.map((set) => set.updatedAt)).toEqual([CREATED, LATER, CREATED]);
    expect(changed[0]).toBe(sets[0]);
    expect(JSON.stringify(sets)).toBe(original);
  });

  it.each<[string, (sets: Sets) => Sets]>([
    ['renaming to the same title', (list) => renameSet(list, 'b', 'Test guide', LATER)],
    ['renaming an unknown set', (list) => renameSet(list, 'x', 'New name', LATER)],
    ['removing an unknown set', (list) => removeSet(list, 'x')],
    ['completing an unknown step', (list) => setStepCompleted(list, 'b', 'x', true, LATER)],
    [
      'undoing a step that is not done',
      (list) => setStepCompleted(list, 'b', 'dots', false, LATER),
    ],
    ['resetting without progress', (list) => resetProgress(list, 'b', LATER)],
    [
      'choosing the same colour',
      (list) => changeSwatchColour(list, 'b', 'red', { hex: '#b3122d' }, LATER),
    ],
    [
      'colouring an unknown swatch',
      (list) => changeSwatchColour(list, 'b', 'x', { hex: '#000000' }, LATER),
    ],
    ['choosing the same outline', (list) => changeOutline(list, 'b', { shape: 'almond' }, LATER)],
  ])('returns the same list when %s', (_name, change) => {
    expect(change(sets)).toBe(sets);
  });

  it.each([
    [{ hex: '#000000' }, { hex: '#000000', name: 'Cherry red' }],
    [
      { hex: '#000000', name: ' ' },
      { hex: '#000000', name: 'Cherry red' },
    ],
    [
      { hex: '#000000', name: 'Black' },
      { hex: '#000000', name: 'Black' },
    ],
    [
      { hex: '#B3122D', name: 'Ruby' },
      { hex: '#B3122D', name: 'Ruby' },
    ],
  ])('changes a colour to %j', (colour, expected) => {
    const [, set] = changeSwatchColour(sets, 'b', 'red', colour, LATER);
    expect(set?.guide.swatches[1]).toEqual({ id: 'red', ...expected });
  });
});

describe('restoreSet', () => {
  it.each(['a', 'b', 'c'])('returns set %s to its place', (id) => {
    const deleted = findDeletable(sets, id)!;
    expect(restoreSet(removeSet(sets, id), deleted)).toEqual(sets);
  });

  it('still restores when the list has become shorter', () => {
    const deleted = findDeletable(sets, 'c')!;
    expect(restoreSet([], deleted)).toEqual([deleted.set]);
  });

  it('works after another set was added', () => {
    const deleted = findDeletable(sets, 'a')!;
    const added = createSet(buildGuide(), 'd', LATER);
    const restored = restoreSet(addSet(removeSet(sets, 'a'), added), deleted);
    expect(restored.map((set) => set.id).sort()).toEqual(['a', 'b', 'c', 'd']);
  });
});

describe('finding a set to continue', () => {
  const finish = (list: Sets, id: string) =>
    ['base', 'dots'].reduce((all, step) => setStepCompleted(all, id, step, true, LATER), list);

  it('prefers the set worked on last, then the newest', () => {
    expect(findUnfinishedSet(sets, 'test-guide')?.id).toBe('a');
    const started = setStepCompleted(sets, 'c', 'base', true, LATER);
    expect(findUnfinishedSet(started, 'test-guide')?.id).toBe('c');
  });

  it('ignores finished sets and sets of other guides', () => {
    const allFinished = ['a', 'b', 'c'].reduce(finish, sets);
    expect(findUnfinishedSet(allFinished, 'test-guide')).toBeUndefined();
    expect(findUnfinishedSet(sets, 'other-guide')).toBeUndefined();
  });
});
