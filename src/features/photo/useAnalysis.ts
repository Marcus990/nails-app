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

/**
 * `no-easier-version` is an artist who did not answer, and `unknown` a failure that is not about the
 * photo or the outlines.
 */
export type AnalysisProblem = PhotoAnalysisErrorCode | 'no-easier-version' | 'unknown';

/** Only an artist can simplify a design, so the phone cannot take over. */
class NoEasierVersion extends Error {}

function problemOf(error: unknown): AnalysisProblem {
  if (error instanceof NoEasierVersion) return 'no-easier-version';
  return error instanceof PhotoAnalysisError ? error.code : 'unknown';
}

type AnalysisInput = Pick<PhotoDraft, 'photo' | 'frames' | 'shape' | 'detail' | 'level'>;

/** Lets the phone show the progress state before the work takes over. */
const nextDrawing = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));

/** The nails of an unfinished drawing. Undefined while there is nothing to show. */
function analyseSoFar(
  answer: unknown,
  { frames, shape }: AnalysisInput,
): PhotoAnalysis | undefined {
  const drawing = parseNailDrawing(answer);
  if (!drawing) return undefined;
  const drawn = frames.filter(({ finger }) => drawing.nails.some((nail) => nail.finger === finger));
  return drawn.length > 0 ? analyzeDrawing({ drawing, frames: drawn, shape }) : undefined;
}

type OnProgress = (soFar: PhotoAnalysis) => void;

/** Undefined when the artist gives no usable answer, so that the phone can do the work instead. */
async function askArtist(
  artist: PhotoArtist,
  input: AnalysisInput,
  signal: AbortSignal,
  onProgress: OnProgress,
): Promise<PhotoAnalysis | undefined> {
  const { photo, frames, shape, level } = input;
  const showProgress = (unfinished: unknown) => {
    const soFar = signal.aborted ? undefined : analyseSoFar(unfinished, input);
    if (soFar) onProgress(soFar);
  };
  const answer = await artist
    .redraw({ photo, frames, level, onProgress: showProgress }, signal)
    .catch(() => undefined);
  const drawing = parseNailDrawing(answer);
  return drawing && analyzeDrawing({ drawing, frames, shape });
}

async function analysePhoto(
  input: AnalysisInput,
  artist: PhotoArtist | undefined,
  signal: AbortSignal,
  onProgress: OnProgress,
): Promise<PhotoAnalysis | undefined> {
  await nextDrawing();
  if (signal.aborted) return undefined;
  const drawn = artist && (await askArtist(artist, input, signal, onProgress));
  if (drawn || signal.aborted) return drawn;
  if (input.level === 'easier') throw new NoEasierVersion();
  const { photo, ...marking } = input;
  const image = await loadPixels(photo);
  return analyzeNailsInParts({ image, ...marking }, () => signal.aborted);
}

/** Analyses the marked photo straight away. Leaving the screen, or new input, cancels it. */
export function useAnalysis(
  { photo, frames, shape, detail, level }: AnalysisInput,
  dispatch: Dispatch<PhotoDraftAction>,
) {
  const artist = usePhotoArtist();
  const [problem, setProblem] = useState<AnalysisProblem>();
  const [soFar, setSoFar] = useState<PhotoAnalysis>();
  const [attempt, setAttempt] = useState(1);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    analysePhoto({ photo, frames, shape, detail, level }, artist, signal, setSoFar)
      .then((analysis) => {
        if (analysis && !signal.aborted) dispatch({ type: 'analysed', analysis });
      })
      .catch((error: unknown) => {
        if (!signal.aborted) setProblem(problemOf(error));
      });
    return () => controller.abort();
  }, [photo, frames, shape, detail, level, artist, dispatch, attempt]);

  const retry = () => {
    setProblem(undefined);
    setSoFar(undefined);
    setAttempt((current) => current + 1);
  };
  return { problem, soFar, retry };
}
