import { useRouter } from 'expo-router';
import { useRef, type Dispatch } from 'react';

import type { Guide } from '@/domain/types';
import { useLibrary } from '@/library';

import type { PhotoDraft, PhotoDraftAction } from './photoDraft';

/** Saves the draft as a set and opens it for painting: once, however often it is tapped. */
export function useSaveDraft(draft: PhotoDraft, dispatch: Dispatch<PhotoDraftAction>) {
  const router = useRouter();
  const { status, retryLoad, saveGuide } = useLibrary();
  /** Set at once, unlike state, so a second tap in the same moment does nothing. */
  const isLeaving = useRef(false);

  const save = (guide: Guide) => {
    if (isLeaving.current) return;
    const setId = draft.savedSetId ?? saveGuide(guide).id;
    isLeaving.current = true;
    dispatch({ type: 'saved', setId });
    // Going back from painting leads to the tabs, not to a draft that is finished.
    router.dismissTo('/photo');
    router.navigate({ pathname: '/paint/[setId]', params: { setId } });
  };

  return { status, retryLoad, save };
}
