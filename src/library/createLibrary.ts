import type { Guide, SavedSet, Settings } from '@/domain/types';

import {
  addSet,
  changeOutline,
  changeSwatchColour,
  createSet,
  findDeletable,
  removeSet,
  renameSet,
  resetProgress,
  restoreSet,
  setStepCompleted,
  toggleStep,
  type DeletedSet,
  type Outline,
  type PolishColour,
  type Sets,
} from './sets';
import { setsDocument } from './setsDocument';
import { changeSettings, settingsDocument } from './settings';
import { createDocumentStore, type DocumentStore } from './storage/documentStore';
import type { KeyValueStore } from './storage/keyValueStore';

export type LibraryDependencies = {
  storage: KeyValueStore;
  now: () => Date;
  /** Must return a different id every time. */
  createId: () => string;
};

/** Changes to saved sets. Unknown set, step and swatch ids are ignored. */
export type SetActions = {
  /** Saves a copy of a guide as a new set and returns it. Throws when the guide is invalid. */
  saveGuide: (guide: Guide) => SavedSet;
  /** Blank titles are ignored. */
  renameSet: (setId: string, title: string) => void;
  /** Returns what `restoreSet` needs to undo the delete. */
  deleteSet: (setId: string) => DeletedSet | undefined;
  restoreSet: (deleted: DeletedSet) => void;
  toggleStep: (setId: string, stepId: string) => void;
  completeStep: (setId: string, stepId: string) => void;
  resetProgress: (setId: string) => void;
  /** Throws unless the colour is written as #RRGGBB. */
  changeSwatchColour: (setId: string, swatchId: string, colour: PolishColour) => void;
  changeOutline: (setId: string, outline: Partial<Outline>) => void;
};

export type Library = {
  sets: DocumentStore<Sets>;
  settings: DocumentStore<Settings>;
  setActions: SetActions;
  updateSettings: (changes: Partial<Settings>) => void;
};

/** Saved sets and settings, independent of React. */
export function createLibrary({ storage, now, createId }: LibraryDependencies): Library {
  const sets = createDocumentStore(storage, setsDocument, now);
  const settings = createDocumentStore(storage, settingsDocument, now);
  const timestamp = () => now().toISOString();

  return {
    sets,
    settings,
    updateSettings: (changes) => settings.update((current) => changeSettings(current, changes)),
    setActions: {
      saveGuide(guide) {
        const set = createSet(guide, createId(), timestamp());
        sets.update((current) => addSet(current, set));
        return set;
      },
      renameSet: (id, title) =>
        sets.update((current) => renameSet(current, id, title, timestamp())),
      deleteSet(id) {
        const deleted = findDeletable(sets.getSnapshot().data, id);
        sets.update((current) => removeSet(current, id));
        return deleted;
      },
      restoreSet: (deleted) => sets.update((current) => restoreSet(current, deleted)),
      toggleStep: (id, stepId) =>
        sets.update((current) => toggleStep(current, id, stepId, timestamp())),
      completeStep: (id, stepId) =>
        sets.update((current) => setStepCompleted(current, id, stepId, true, timestamp())),
      resetProgress: (id) => sets.update((current) => resetProgress(current, id, timestamp())),
      changeSwatchColour: (id, swatchId, colour) =>
        sets.update((current) => changeSwatchColour(current, id, swatchId, colour, timestamp())),
      changeOutline: (id, outline) =>
        sets.update((current) => changeOutline(current, id, outline, timestamp())),
    },
  };
}
