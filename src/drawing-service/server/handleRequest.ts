import type { Guard } from '@/domain/guards';

import { isCheckingRequest, isDrawingRequest, isFindingRequest, isPolishesRequest } from '..';
import type { Artist } from './Artist';
import { ArtistError } from './ArtistError';
import { checkDrawing } from './checkDrawing';
import { drawNails } from './drawNails';
import { findNails } from './findNails';
import { listPolishes } from './listPolishes';

const failure = (error: string, status: number) => Response.json({ error }, { status });

/** Answers the app with what the artist says. The app checks that answer itself. */
const handlerFor =
  <T>(isOrder: Guard<T>, work: (artist: Artist, order: T) => Promise<unknown>) =>
  async (request: Request, artist: Artist): Promise<Response> => {
    const body: unknown = await request.json().catch(() => undefined);
    if (!isOrder(body)) return failure('bad-request', 400);
    try {
      return Response.json(await work(artist, body));
    } catch (error) {
      if (!(error instanceof ArtistError)) throw error;
      console.error(`No answer (${error.code}): ${error.detail}`);
      return failure(error.code, error.status);
    }
  };

export const handleDrawingRequest = handlerFor(isDrawingRequest, drawNails);
export const handleCheckingRequest = handlerFor(isCheckingRequest, checkDrawing);
export const handlePolishesRequest = handlerFor(isPolishesRequest, listPolishes);
export const handleFindingRequest = handlerFor(isFindingRequest, findNails);
