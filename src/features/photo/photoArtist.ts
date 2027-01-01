import { createContext, use } from 'react';

import type { NailFrame, PreparedPhoto } from '@/photo-analysis';

import { configuredArtist } from './serverArtist';

/** Someone who redraws the nails of a photo, for example an AI model. */
export type PhotoArtist = {
  /** What happens to the photo, in words for the user. Shown before they choose one. */
  photoUse: string;
  /**
   * Redraws the framed nails. Resolves to whatever came back: the app checks it with
   * `parseNailDrawing`. Rejects when there is no answer.
   */
  redraw: (
    request: { photo: PreparedPhoto; frames: readonly NailFrame[] },
    signal: AbortSignal,
  ) => Promise<unknown>;
};

/** Without an artist, photos are analysed on the phone and never leave it. */
const PhotoArtistContext = createContext<PhotoArtist | undefined>(configuredArtist);

export const PhotoArtistProvider = PhotoArtistContext.Provider;
export const usePhotoArtist = () => use(PhotoArtistContext);
