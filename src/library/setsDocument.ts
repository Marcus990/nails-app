import { isRecord } from '@/domain/guards';

import type { Sets } from './sets';
import type { DocumentDefinition } from './storage/readDocument';
import { isSavedSet } from './validation/isSavedSet';

/** Until version 2 a step had one `tool` instead of a list of `tools`. */
function listToolOfStep(step: unknown): unknown {
  if (!isRecord(step) || !('tool' in step)) return step;
  const { tool, ...rest } = step;
  return { ...rest, tools: [tool] };
}

/** Leaves damaged sets as they are, for `parse` to report. */
function listToolsOfSet(set: unknown): unknown {
  if (!isRecord(set) || !isRecord(set.guide) || !Array.isArray(set.guide.steps)) return set;
  return { ...set, guide: { ...set.guide, steps: set.guide.steps.map(listToolOfStep) } };
}

export const setsDocument: DocumentDefinition<Sets> = {
  key: 'coat-by-coat/sets',
  version: 2,
  initial: [],
  migrations: {
    1: (data) => (Array.isArray(data) ? data.map(listToolsOfSet) : data),
  },
  /** Keeps every valid set, so one damaged set does not cost the user the others. */
  parse(data) {
    if (!Array.isArray(data)) return undefined;
    const sets = data
      .filter(isSavedSet)
      .filter((set, index, all) => all.findIndex(({ id }) => id === set.id) === index);
    return { data: sets, complete: sets.length === data.length };
  },
};
