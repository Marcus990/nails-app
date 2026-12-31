import { isSetFinished } from '@/domain/setProgress';
import type { SavedSet } from '@/domain/types';

/** Puts sets that still need painting first. Within both groups the newest set comes first. */
export function orderSets(sets: readonly SavedSet[]): SavedSet[] {
  const newestFirst = [...sets].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  return [
    ...newestFirst.filter((set) => !isSetFinished(set)),
    ...newestFirst.filter(isSetFinished),
  ];
}
