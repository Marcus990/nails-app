import { createContext, use } from 'react';

import type { DrawingLevel } from '@/drawing-service';
import type { NailFrame, PreparedPhoto } from '@/photo-analysis';

import { configuredArtist } from './serverArtist';

/** What happens to a photo, in words for the user. */
export type PhotoUse = {
  /** Who gets the photo, in a line that is always shown before someone chooses one. */
  summary: string;
  /** The whole story, one tap away. */
  detail: string;
};

export const ON_PHONE_ONLY: PhotoUse = {
  summary: 'Your photo stays on your phone.',
  detail: 'Your phone reads the photo by itself. It is not sent anywhere.',
};

/** Someone who finds and redraws the nails of a photo, for example an AI model. */
export type PhotoArtist = {
  photoUse: PhotoUse;
  /**
   * Finds the nails. Resolves to whatever came back: the app checks it with `parseFoundNails`.
   * Rejects when there is no answer.
   */
  findNails: (photo: PreparedPhoto, signal: AbortSignal) => Promise<unknown>;
  /**
   * Redraws the framed nails, like the photo or easier to paint, and looks the result over.
   * Resolves to whatever came back: the app reads it with `parseNailDrawing`. Rejects when there
   * is no answer. `onProgress` gets the nails that are finished so far, each time there are more.
   */
  redraw: (
    request: {
      photo: PreparedPhoto;
      frames: readonly NailFrame[];
      level: DrawingLevel;
      onProgress?: (drawing: unknown) => void;
    },
    signal: AbortSignal,
  ) => Promise<unknown>;
};

/** Without an artist, photos are analysed on the phone and never leave it. */
const PhotoArtistContext = createContext<PhotoArtist | undefined>(configuredArtist);

export const PhotoArtistProvider = PhotoArtistContext.Provider;
export const usePhotoArtist = () => use(PhotoArtistContext);
