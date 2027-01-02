import { isRecord } from '@/domain/guards';

import type { CheckingRequest, DrawingLevel } from '..';
import type { Artist } from './Artist';
import { drawingInstructions, drawingSchema } from './drawingPrompt';
import { fromRulers, toRulers } from './positions';

/** What the model has to know about drawings that leave things out on purpose. */
const levelNotes: Record<DrawingLevel, string> = {
  faithful: '',
  easier: `

These drawings are an easier version for a beginner, with fewer and simpler shapes than the photo on purpose. Do not add what was left out. Only make sure that each nail looks finished and well made on its own.`,
};

const describeCheck = (drawing: unknown, count: number, level: DrawingLevel) =>
  `You drew these ${count} nails. For each nail you see the photo, then your drawing of it as it looks when painted. Look at every drawing the way the person who will paint it does, and compare it with its photo.

Redraw a nail only if someone would notice that something is wrong: a motif that is broken, lopsided, cut off or not recognisable; lines that should meet but do not, or that run where there are none; a pattern that has lost its rhythm; a motif or colour that is missing; or stray specks and shine drawn as paint. Small differences in place, size or shade are fine.${levelNotes[level]}

Answer with every colour, and only the nails you redraw, each one complete with all its shapes. If all are good, answer with an empty list of nails.

This is what you drew:
${JSON.stringify(drawing)}`;

type Named = Record<string, unknown>;

/** The entries of `before`, with those of `after` in the place of the ones they share a key with. */
function replaceBy(key: string, before: readonly Named[], after: readonly Named[]): Named[] {
  const known = new Set(before.map((entry) => entry[key]));
  return [
    ...before.map((entry) => after.find((other) => other[key] === entry[key]) ?? entry),
    ...after.filter((entry) => !known.has(entry[key])),
  ];
}

const recordsIn = (value: unknown): Named[] => (Array.isArray(value) ? value.filter(isRecord) : []);

/**
 * Shows a model its drawing beside the photo, so that it can redraw the nails that look wrong.
 * Resolves to the whole corrected drawing, which nobody has checked yet.
 */
export async function checkDrawing(
  { ask, positions }: Artist,
  { level, nails, drawing }: CheckingRequest,
): Promise<unknown> {
  const answer = await ask({
    instructions: drawingInstructions(positions),
    pictures: nails.flatMap(({ finger, image, drawn, width, height }) => [
      { name: `${finger} nail, photo`, picture: { image, width, height } },
      { name: `${finger} nail, your drawing`, picture: { image: drawn, width, height } },
    ]),
    task: describeCheck(fromRulers(drawing, positions, nails), nails.length, level),
    schema: drawingSchema,
  });
  const redrawn = toRulers(answer, positions, nails);
  if (!isRecord(redrawn)) return drawing;
  return {
    colors: replaceBy('name', recordsIn(drawing.colors), recordsIn(redrawn.colors)),
    nails: replaceBy('finger', recordsIn(drawing.nails), recordsIn(redrawn.nails)),
  };
}
