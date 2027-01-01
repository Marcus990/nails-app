import { useEffect, useState, type Dispatch } from 'react';

import {
  analyzeDrawing,
  analyzeNailsInParts,
  loadPixels,
  parseNailDrawing,
  PhotoAnalysisError,
  type PhotoAnalysis,
  type PhotoAnalysisErrorCode,
} from '@/photo-analysis';

import { usePhotoArtist, type PhotoArtist } from './photoArtist';
import type { PhotoDraft, PhotoDraftAction } from './photoDraft';

/** `unknown` stands for a failure that is not about the photo or the outlines. */
export type AnalysisProblem = PhotoAnalysisErrorCode | 'unknown';

type AnalysisInput = Pick<PhotoDraft, 'photo' | 'frames' | 'shape' | 'detail'>;

/** Lets the phone show the progress state before the work takes over. */
const nextDrawing = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));

/** Undefined when the artist gives no usable answer, so that the phone can do the work instead. */
async function askArtist(
  artist: PhotoArtist,
  { photo, frames, shape }: AnalysisInput,
  signal: AbortSignal,
): Promise<PhotoAnalysis | undefined> {
  const answer = await artist
    .redraw({ photo, frames, level: 'faithful' }, signal)
    .catch(() => undefined);
  const drawing = parseNailDrawing(answer);
  return drawing && analyzeDrawing({ drawing, frames, shape });
}

async function analysePhoto(
  input: AnalysisInput,
  artist: PhotoArtist | undefined,
  signal: AbortSignal,
): Promise<PhotoAnalysis | undefined> {
  await nextDrawing();
  if (signal.aborted) return undefined;
  const drawn = artist && (await askArtist(artist, input, signal));
  if (drawn || signal.aborted) return drawn;
  const { photo, ...marking } = input;
  const image = await loadPixels(photo);
  return analyzeNailsInParts({ image, ...marking }, () => signal.aborted);
}

/** Analyses the marked photo straight away. Leaving the screen, or new input, cancels it. */
export function useAnalysis(
  { photo, frames, shape, detail }: AnalysisInput,
  dispatch: Dispatch<PhotoDraftAction>,
) {
  const artist = usePhotoArtist();
  const [problem, setProblem] = useState<AnalysisProblem>();
  const [attempt, setAttempt] = useState(1);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    analysePhoto({ photo, frames, shape, detail }, artist, signal)
      .then((analysis) => {
        if (analysis && !signal.aborted) dispatch({ type: 'analysed', analysis });
      })
      .catch((error: unknown) => {
        if (!signal.aborted)
          setProblem(error instanceof PhotoAnalysisError ? error.code : 'unknown');
      });
    return () => controller.abort();
  }, [photo, frames, shape, detail, artist, dispatch, attempt]);

  const retry = () => {
    setProblem(undefined);
    setAttempt((current) => current + 1);
  };
  return { problem, retry };
}
