import type { DrawingRequest } from '..';
import type { Artist } from './Artist';
import { describeTask, drawingInstructions, drawingSchema } from './drawingPrompt';
import { toRulers } from './positions';

/** Asks a model to redraw the nails. Resolves to its answer, which nobody has checked yet. */
export async function drawNails(
  artist: Artist,
  { level, nails, polishes }: DrawingRequest,
): Promise<unknown> {
  const answer = await artist.ask({
    instructions: drawingInstructions(artist.positions),
    pictures: nails.map((picture) => ({ name: `${picture.finger} nail`, picture })),
    task: describeTask(
      nails.map(({ finger }) => finger),
      level,
      polishes,
    ),
    schema: drawingSchema,
  });
  return toRulers(answer, artist.positions, nails);
}
