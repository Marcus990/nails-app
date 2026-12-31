import type { Sets } from './sets';
import type { DocumentDefinition } from './storage/readDocument';
import { isSavedSet } from './validation/isSavedSet';

export const setsDocument: DocumentDefinition<Sets> = {
  key: 'coat-by-coat/sets',
  version: 1,
  initial: [],
  migrations: {},
  /** Keeps every valid set, so one damaged set does not cost the user the others. */
  parse(data) {
    if (!Array.isArray(data)) return undefined;
    const sets = data
      .filter(isSavedSet)
      .filter((set, index, all) => all.findIndex(({ id }) => id === set.id) === index);
    return { data: sets, complete: sets.length === data.length };
  },
};
