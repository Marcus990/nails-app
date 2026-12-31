import { useEffect, useState, type Dispatch } from 'react';

import {
  analyzeNailsInParts,
  loadPixels,
  PhotoAnalysisError,
  type PhotoAnalysis,
  type PhotoAnalysisErrorCode,
} from '@/photo-analysis';

import type { PhotoDraft, PhotoDraftAction } from './photoDraft';

/** `unknown` stands for a failure that is not about the photo or the outlines. */
export type AnalysisProblem = PhotoAnalysisErrorCode | 'unknown';

type AnalysisInput = Pick<PhotoDraft, 'photo' | 'frames' | 'shape' | 'detail'>;

/** Lets the phone show the progress state before the work takes over. */
const nextDrawing = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));

async function analysePhoto(
  { photo, ...marking }: AnalysisInput,
  isCancelled: () => boolean,
): Promise<PhotoAnalysis | undefined> {
  await nextDrawing();
  if (isCancelled()) return undefined;
  const image = await loadPixels(photo);
  return analyzeNailsInParts({ image, ...marking }, isCancelled);
}

/** Analyses the marked photo straight away. Leaving the screen, or new input, cancels it. */
export function useAnalysis(
  { photo, frames, shape, detail }: AnalysisInput,
  dispatch: Dispatch<PhotoDraftAction>,
) {
  const [problem, setProblem] = useState<AnalysisProblem>();
  const [attempt, setAttempt] = useState(1);

  useEffect(() => {
    let cancelled = false;
    analysePhoto({ photo, frames, shape, detail }, () => cancelled)
      .then((analysis) => {
        if (analysis && !cancelled) dispatch({ type: 'analysed', analysis });
      })
      .catch((error: unknown) => {
        if (!cancelled) setProblem(error instanceof PhotoAnalysisError ? error.code : 'unknown');
      });
    return () => {
      cancelled = true;
    };
  }, [photo, frames, shape, detail, dispatch, attempt]);

  const retry = () => {
    setProblem(undefined);
    setAttempt((current) => current + 1);
  };
  return { problem, retry };
}
