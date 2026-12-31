import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef } from 'react';

import type { Guide } from '@/domain/types';
import { findUnfinishedSet, useLibrary, type DocumentStatus } from '@/library';

export type Painting = {
  /** Saved sets must be `ready` before painting can start or continue. */
  status: DocumentStatus;
  retryLoad: () => void;
  /** Saves the guide as a new set and opens it. */
  start: () => void;
  /** Opens the unfinished set of this guide. Undefined when there is none. */
  resume?: () => void;
};

/** Starts or continues painting a guide. Extra taps while the set is opening do nothing. */
export function usePainting(guide: Guide): Painting {
  const router = useRouter();
  const { status, sets, saveGuide, retryLoad } = useLibrary();
  const isOpening = useRef(false);

  useFocusEffect(
    useCallback(() => {
      isOpening.current = false;
    }, []),
  );

  const openOnce = (getSetId: () => string) => {
    if (isOpening.current) return;
    const setId = getSetId();
    isOpening.current = true;
    router.navigate({ pathname: '/paint/[setId]', params: { setId } });
  };

  const unfinished = findUnfinishedSet(sets, guide.id);
  return {
    status,
    retryLoad,
    start: () => openOnce(() => saveGuide(guide).id),
    resume: unfinished && (() => openOnce(() => unfinished.id)),
  };
}
