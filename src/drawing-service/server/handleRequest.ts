import type { Guard } from '@/domain/guards';

import { isDrawingRequest, isFindingRequest } from '..';
import type { Artist } from './Artist';
import { ArtistError } from './ArtistError';
import { drawNails } from './drawNails';
import { findNails } from './findNails';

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
export const handleFindingRequest = handlerFor(isFindingRequest, findNails);
