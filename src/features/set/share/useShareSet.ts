import { useState } from 'react';

import type { Guide } from '@/domain/types';

import { shareSet } from './shareSet';

export type ShareProblem = 'failed' | 'unavailable';

/** Makes the picture of a set and opens the share sheet, one at a time. */
export function useShareSet(guide: Guide) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<ShareProblem>();

  const share = async () => {
    setBusy(true);
    setProblem(undefined);
    try {
      const outcome = await shareSet(guide);
      if (outcome === 'unavailable') setProblem(outcome);
    } catch {
      // Drawing, saving and sharing can all fail for reasons people can only answer by trying again.
      setProblem('failed');
    } finally {
      setBusy(false);
    }
  };

  return {
    busy,
    problem,
    share: () => void share(),
    dismissProblem: () => setProblem(undefined),
  };
}
