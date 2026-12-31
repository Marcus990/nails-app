import type { Guide, SavedSet } from './types';

export type SetProgress =
  | { status: 'not-started'; completed: 0; total: number }
  /** `currentStep` counts from 1 and is the first step that is not done yet. */
  | { status: 'in-progress'; completed: number; total: number; currentStep: number }
  | { status: 'finished'; completed: number; total: number };

/** Whether every step of the set is done. */
export function isSetFinished({ guide, completedStepIds }: SavedSet): boolean {
  return guide.steps.every(({ id }) => completedStepIds.includes(id));
}

export function setProgress(set: SavedSet): SetProgress {
  const { guide, completedStepIds } = set;
  const done = guide.steps.map(({ id }) => completedStepIds.includes(id));
  const total = done.length;
  const completed = done.filter(Boolean).length;
  if (completed === 0) return { status: 'not-started', completed, total };
  if (isSetFinished(set)) return { status: 'finished', completed, total };
  return { status: 'in-progress', completed, total, currentStep: done.indexOf(false) + 1 };
}

/** Progress in words, such as "Step 3 of 6". */
export function progressText(progress: SetProgress): string {
  switch (progress.status) {
    case 'not-started':
      return 'Not started';
    case 'finished':
      return 'Finished';
    case 'in-progress':
      return `Step ${progress.currentStep} of ${progress.total}`;
  }
}

/** The guide with only the layers of finished steps, whatever order they were finished in. */
export function paintedSoFar({ guide, completedStepIds }: SavedSet): Guide {
  return {
    ...guide,
    nails: guide.nails.map((nail) => ({
      ...nail,
      layers: nail.layers.filter(({ stepId }) => completedStepIds.includes(stepId)),
    })),
  };
}
