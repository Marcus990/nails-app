import { Skia } from '@shopify/react-native-skia';

import { isRecord } from '@/domain/guards';
import {
  CHECKING_PATH,
  DRAWING_PATH,
  isPolishesAnswer,
  POLISHES_PATH,
  type CheckingRequest,
  type DrawingLevel,
  type DrawingRequest,
  type NailPicture,
  type Polish,
  type PolishesRequest,
} from '@/drawing-service';
import { parseNailDrawing } from '@/photo-analysis';

import { drawDrawnNail } from './drawnNail';
import { toPicture } from './toPicture';

/** Sends a request to the drawing service. Rejects when there is no answer. */
type Ask = (path: string, request: object) => Promise<unknown>;

/** The nails beside how they were drawn. Undefined when the answer is no drawing of all of them. */
function compareNails(
  answer: unknown,
  nails: readonly NailPicture[],
): Pick<CheckingRequest, 'nails' | 'drawing'> | undefined {
  const drawing = parseNailDrawing(answer);
  if (!drawing || !isRecord(answer)) return undefined;
  const compared = nails.flatMap((nail) => {
    const drawn = drawing.nails.find(({ finger }) => finger === nail.finger);
    if (!drawn) return [];
    return [{ ...nail, drawn: toPicture(drawDrawnNail(Skia, drawn, drawing.colors, nail)).image }];
  });
  return compared.length === nails.length ? { nails: compared, drawing: answer } : undefined;
}

/**
 * Lets the artist look at its own drawing and correct it. Any model now and then draws something
 * that looks wrong. Without a usable correction the first drawing stands.
 */
async function correct(
  ask: Ask,
  answer: unknown,
  { level, nails }: DrawingRequest,
): Promise<unknown> {
  const comparison = compareNails(answer, nails);
  if (!comparison) return answer;
  const request: CheckingRequest = { level, ...comparison };
  const corrected = await ask(CHECKING_PATH, request).catch(() => undefined);
  return parseNailDrawing(corrected) ? corrected : answer;
}

async function redrawTogether(ask: Ask, request: DrawingRequest): Promise<unknown> {
  return correct(ask, await ask(DRAWING_PATH, request), request);
}

const listIn = (answer: unknown, key: 'colors' | 'nails'): unknown[] => {
  const list = isRecord(answer) ? answer[key] : undefined;
  return Array.isArray(list) ? list : [];
};

/** Makes one drawing of several. A polish looks the same on every nail, whatever each answer says. */
function joinDrawings(polishes: readonly Polish[], answers: readonly unknown[]): unknown {
  const colors = new Map<unknown, unknown>(polishes.map((polish) => [polish.name, polish]));
  answers
    .flatMap((answer) => listIn(answer, 'colors'))
    .filter(isRecord)
    .filter(({ name }) => !colors.has(name))
    .forEach((color) => colors.set(color.name, color));
  return {
    colors: [...colors.values()],
    nails: answers.flatMap((answer) => listIn(answer, 'nails')),
  };
}

/** Draws all nails at the same time, each in a request of its own, so that the first come sooner. */
async function redrawApart(ask: Ask, { level, nails, onProgress }: Redrawing): Promise<unknown> {
  const request: PolishesRequest = { nails: [...nails] };
  const answer = await ask(POLISHES_PATH, request);
  if (!isPolishesAnswer(answer)) throw new Error('The polishes cannot be used');
  const polishes = answer.colors;
  const finished: unknown[] = [];
  await Promise.all(
    nails.map(async (nail) => {
      finished.push(await redrawTogether(ask, { level, nails: [nail], polishes }));
      onProgress?.(joinDrawings(polishes, finished));
    }),
  );
  return joinDrawings(polishes, finished);
}

type Redrawing = {
  level: DrawingLevel;
  nails: readonly NailPicture[];
  onProgress?: ((drawing: unknown) => void) | undefined;
};

/** An easier version has to stay one design, so what to leave out is decided for all nails at once. */
const canDrawApart: Record<DrawingLevel, boolean> = { faithful: true, easier: false };

/** Has the nails redrawn and looked over. Resolves to a drawing that nobody has checked yet. */
export const redrawNails = (ask: Ask, redrawing: Redrawing): Promise<unknown> =>
  canDrawApart[redrawing.level] && redrawing.nails.length > 1
    ? redrawApart(ask, redrawing)
    : redrawTogether(ask, { level: redrawing.level, nails: [...redrawing.nails] });
