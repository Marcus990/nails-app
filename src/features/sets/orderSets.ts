import { setProgress } from '@/domain/setProgress';
import type { SavedSet } from '@/domain/types';

/** Puts sets that still need painting first. Within both groups the newest set comes first. */
export function orderSets(sets: readonly SavedSet[]): SavedSet[] {
  const isFinished = (set: SavedSet) => setProgress(set).status === 'finished';
  const newestFirst = [...sets].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  return [...newestFirst.filter((set) => !isFinished(set)), ...newestFirst.filter(isFinished)];
}
