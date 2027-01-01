import { joinNailDrawings } from '@/photo-analysis/core';

import { ArtistError } from './ArtistError';
import type { DrawNails } from './DrawNails';

/**
 * Asks for every nail at the same time, so that a photo takes as long as its slowest nail and not
 * as long as all of them together. One nail that fails fails the whole drawing, because a design
 * with a nail missing is of no use.
 */
export const drawSeparately =
  (drawNails: DrawNails): DrawNails =>
  async ({ nails }) => {
    const answers = await Promise.all(nails.map((nail) => drawNails({ nails: [nail] })));
    const drawing = joinNailDrawings(answers);
    if (!drawing) throw new ArtistError('no-drawing', 'the drawing of a nail cannot be used');
    return drawing;
  };
