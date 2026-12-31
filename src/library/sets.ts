import { isSetFinished } from '@/domain/setProgress';
import type { Guide, NailLength, NailShape, SavedSet } from '@/domain/types';
import { validateGuide } from '@/domain/validateGuide';

import { isGuide } from './validation/isSavedSet';

/** Saved sets, newest first. Every function returns the same list when nothing changes. */
export type Sets = readonly SavedSet[];

/** A set taken out of the list, with enough to put it back in the same place. */
export type DeletedSet = { set: SavedSet; index: number };

export type Outline = { shape: NailShape; length: NailLength };

/** Guides hold only JSON data, so a round trip through JSON copies them in full. */
function copyGuide(guide: Guide): Guide {
  return JSON.parse(JSON.stringify(guide));
}

/** Copies a guide into a new set. Throws when the guide is invalid, as it could not be read back. */
export function createSet(guide: Guide, id: string, now: string): SavedSet {
  if (!isGuide(guide)) throw new Error('Cannot save an invalid guide');
  return { id, guide: copyGuide(guide), completedStepIds: [], createdAt: now, updatedAt: now };
}

export function addSet(sets: Sets, set: SavedSet): Sets {
  return [set, ...sets];
}

/** The set of this guide that was worked on last and still has steps to paint. */
export function findUnfinishedSet(sets: Sets, guideId: string): SavedSet | undefined {
  return sets
    .filter((set) => set.guide.id === guideId && !isSetFinished(set))
    .reduce<SavedSet | undefined>(
      (latest, set) => (latest && latest.updatedAt >= set.updatedAt ? latest : set),
      undefined,
    );
}

export function findDeletable(sets: Sets, id: string): DeletedSet | undefined {
  const index = sets.findIndex((set) => set.id === id);
  const set = sets[index];
  return set && { set, index };
}

export function removeSet(sets: Sets, id: string): Sets {
  return sets.some((set) => set.id === id) ? sets.filter((set) => set.id !== id) : sets;
}

/** Undoes a delete. Restoring twice has no further effect. */
export function restoreSet(sets: Sets, { set, index }: DeletedSet): Sets {
  if (sets.some(({ id }) => id === set.id)) return sets;
  return [...sets.slice(0, index), set, ...sets.slice(index)];
}

/** Applies a change to one set and stamps it, unless the change returns the set it was given. */
function changeSet(sets: Sets, id: string, now: string, change: (set: SavedSet) => SavedSet): Sets {
  const current = sets.find((set) => set.id === id);
  if (!current) return sets;
  const changed = change(current);
  if (changed === current) return sets;
  return sets.map((set) => (set === current ? { ...changed, updatedAt: now } : set));
}

/** Throws when the result would be an invalid guide, as it could not be read back. */
function changeGuide(set: SavedSet, changes: Partial<Guide>): SavedSet {
  const guide = { ...set.guide, ...changes };
  const problems = validateGuide(guide);
  if (problems.length > 0) throw new Error(`Cannot change the guide: ${problems.join(', ')}`);
  return { ...set, guide };
}

/** Renames a set. A blank title keeps the old one. */
export function renameSet(sets: Sets, id: string, title: string, now: string): Sets {
  const trimmed = title.trim();
  return changeSet(sets, id, now, (set) =>
    trimmed === '' || trimmed === set.guide.title ? set : changeGuide(set, { title: trimmed }),
  );
}

/** Marks a step as done or not done. Completed steps are kept in the order of the guide. */
export function setStepCompleted(
  sets: Sets,
  id: string,
  stepId: string,
  completed: boolean,
  now: string,
): Sets {
  return changeSet(sets, id, now, (set) => {
    if (set.completedStepIds.includes(stepId) === completed) return set;
    const stepIds = set.guide.steps.map((step) => step.id);
    if (!stepIds.includes(stepId)) return set;
    const completedStepIds = stepIds.filter((other) =>
      other === stepId ? completed : set.completedStepIds.includes(other),
    );
    return { ...set, completedStepIds };
  });
}

export function toggleStep(sets: Sets, id: string, stepId: string, now: string): Sets {
  const completed = sets.find((set) => set.id === id)?.completedStepIds.includes(stepId) ?? false;
  return setStepCompleted(sets, id, stepId, !completed, now);
}

export function resetProgress(sets: Sets, id: string, now: string): Sets {
  return changeSet(sets, id, now, (set) =>
    set.completedStepIds.length === 0 ? set : { ...set, completedStepIds: [] },
  );
}

/** A polish colour. Without a name, the swatch keeps the one it has. */
export type PolishColour = { hex: string; name?: string };

/** Throws unless the colour is written as #RRGGBB. A blank name keeps the old one. */
export function changeSwatchColour(
  sets: Sets,
  id: string,
  swatchId: string,
  { hex, name }: PolishColour,
  now: string,
): Sets {
  return changeSet(sets, id, now, (set) => {
    const swatch = set.guide.swatches.find((candidate) => candidate.id === swatchId);
    if (!swatch) return set;
    const changed = { ...swatch, hex, name: name?.trim() || swatch.name };
    const sameHex = swatch.hex.toUpperCase() === hex.toUpperCase();
    if (sameHex && changed.name === swatch.name) return set;
    const swatches = set.guide.swatches.map((candidate) =>
      candidate === swatch ? changed : candidate,
    );
    return changeGuide(set, { swatches });
  });
}

/** Changes the nail shape, the length, or both. */
export function changeOutline(
  sets: Sets,
  id: string,
  { shape, length }: Partial<Outline>,
  now: string,
): Sets {
  return changeSet(sets, id, now, (set) => {
    const outline = { shape: shape ?? set.guide.shape, length: length ?? set.guide.length };
    const unchanged = outline.shape === set.guide.shape && outline.length === set.guide.length;
    return unchanged ? set : changeGuide(set, outline);
  });
}
