import { useEffect, type Dispatch } from 'react';

import { parseFoundNails } from '@/photo-analysis';

import { usePhotoArtist } from './photoArtist';
import type { PhotoDraft, PhotoDraftAction } from './photoDraft';

/**
 * Asks the artist, if there is one, to place the outlines on a new photo. Leaving the screen stops
 * it, and coming back starts it again. Returns whether it is busy.
 */
export function useNailSearch(
  { photo, search }: Pick<PhotoDraft, 'photo' | 'search'>,
  dispatch: Dispatch<PhotoDraftAction>,
): boolean {
  const artist = usePhotoArtist();
  const searcher = search === 'open' ? artist : undefined;

  useEffect(() => {
    if (!searcher) return undefined;
    const controller = new AbortController();
    const { signal } = controller;
    searcher
      .findNails(photo, signal)
      .catch(() => undefined)
      .then((answer) => {
        if (signal.aborted) return;
        const found = parseFoundNails(answer, photo);
        dispatch(
          found ? { type: 'nailsFound', found } : { type: 'searchChanged', search: 'failed' },
        );
      });
    return () => controller.abort();
  }, [searcher, photo, dispatch]);

  return searcher !== undefined;
}
