import { createContext, use } from 'react';

import type { NailFrame, PreparedPhoto } from '@/photo-analysis';

/**
 * Redraws the framed nails of a photo, for example by asking an AI model. Resolves to whatever came
 * back: the app checks it with `parseNailDrawing`. Rejects when there is no answer.
 */
export type PhotoArtist = (
  request: { photo: PreparedPhoto; frames: readonly NailFrame[] },
  signal: AbortSignal,
) => Promise<unknown>;

/** Without an artist, photos are analysed on the phone and never leave it. */
const PhotoArtistContext = createContext<PhotoArtist | undefined>(undefined);

export const PhotoArtistProvider = PhotoArtistContext.Provider;
export const usePhotoArtist = () => use(PhotoArtistContext);
