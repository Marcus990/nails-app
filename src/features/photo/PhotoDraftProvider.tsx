import { createContext, use, useMemo, useReducer, type Dispatch, type ReactNode } from 'react';

import { photoDraftReducer, type PhotoDraft, type PhotoDraftAction } from './photoDraft';

type PhotoDraftValue = {
  /** Undefined until a photo is chosen. */
  draft: PhotoDraft | undefined;
  dispatch: Dispatch<PhotoDraftAction>;
};

const PhotoDraftContext = createContext<PhotoDraftValue | undefined>(undefined);

/** Shares the work on a photo between the screens of the flow, so that going back keeps it. */
export function PhotoDraftProvider({ children }: { children: ReactNode }) {
  const [draft, dispatch] = useReducer(photoDraftReducer, undefined);
  const value = useMemo(() => ({ draft, dispatch }), [draft]);
  return <PhotoDraftContext value={value}>{children}</PhotoDraftContext>;
}

export function usePhotoDraft(): PhotoDraftValue {
  const value = use(PhotoDraftContext);
  if (!value) throw new Error('usePhotoDraft needs a PhotoDraftProvider above it');
  return value;
}
