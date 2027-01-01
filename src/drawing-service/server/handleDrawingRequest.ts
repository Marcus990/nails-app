import { isDrawingRequest } from '..';
import { ArtistError } from './ArtistError';
import type { DrawNails } from './geminiArtist';

const failure = (error: string, status: number) => Response.json({ error }, { status });

/** Answers the app with what the artist drew. The app checks the drawing itself. */
export async function handleDrawingRequest(
  request: Request,
  drawNails: DrawNails,
): Promise<Response> {
  const body: unknown = await request.json().catch(() => undefined);
  if (!isDrawingRequest(body)) return failure('bad-request', 400);
  try {
    return Response.json(await drawNails(body));
  } catch (error) {
    if (!(error instanceof ArtistError)) throw error;
    console.error(`No drawing (${error.code}): ${error.detail}`);
    return failure(error.code, error.status);
  }
}
