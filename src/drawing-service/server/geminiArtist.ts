import { arrayOf, isRecord, isString } from '@/domain/guards';

import type { DrawingRequest } from '..';
import { ArtistError, type ArtistErrorCode } from './ArtistError';
import { fromGeminiScale } from './fromGeminiScale';
import { describeNails, DRAWING_INSTRUCTIONS, DRAWING_SCHEMA } from './drawingPrompt';

/** https://aistudio.google.com/api-reference/interactions-api */
const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/interactions';
/** Google's fast model; it has a free tier. */
const DEFAULT_MODEL = 'gemini-helium';
/** In the trial, a model that thought about a photo took 20 to 40 seconds. */
const TIMEOUT_MS = 90_000;

/** Google often turns requests away for a moment when it is busy, usually within seconds. */
const BUSY = 503;
const RETRY_DELAYS_MS = [1_000, 3_000];

/** Asks a model to redraw the nails. Resolves to its answer, which nobody has checked yet. */
export type DrawNails = (request: DrawingRequest) => Promise<unknown>;

type GeminiSettings = { apiKey: string | undefined; model?: string | undefined };

const errorCodes: Record<number, ArtistErrorCode> = {
  401: 'key-refused',
  403: 'key-refused',
  429: 'limit-reached',
};

const requestBody = (model: string, { nails }: DrawingRequest) => ({
  model,
  // Google keeps requests by default. Nobody needs them again.
  store: false,
  system_instruction: DRAWING_INSTRUCTIONS,
  input: [
    ...nails.flatMap(({ finger, image }) => [
      { type: 'text', text: `${finger} nail:` },
      { type: 'image', mime_type: 'image/jpeg', data: image },
    ]),
    { type: 'text', text: describeNails(nails.map(({ finger }) => finger)) },
  ],
  response_format: { type: 'text', mime_type: 'application/json', schema: DRAWING_SCHEMA },
  generation_config: { thinking_level: 'medium' },
});

const recordsIn = (value: unknown) => (arrayOf(isRecord)(value) ? value : []);

/** The answer's text. The steps before it hold the model's thoughts. */
function textOf(interaction: unknown): string {
  if (!isRecord(interaction)) return '';
  return recordsIn(interaction.steps)
    .filter(({ type }) => type === 'model_output')
    .flatMap(({ content }) => recordsIn(content))
    .filter(({ type }) => type === 'text')
    .map(({ text }) => (isString(text) ? text : ''))
    .join('');
}

function parseAnswer(interaction: unknown): unknown {
  const status = isRecord(interaction) ? String(interaction.status) : 'unknown';
  if (status !== 'completed') throw new ArtistError('no-drawing', `status ${status}`);
  try {
    return fromGeminiScale(JSON.parse(textOf(interaction)));
  } catch {
    throw new ArtistError('no-drawing', 'the answer is not JSON');
  }
}

/** Errors from Google's gateway, such as a wrong key, come wrapped in a list. */
function errorIn(body: unknown): Record<string, unknown> {
  const answer: unknown = Array.isArray(body) ? body[0] : body;
  return isRecord(answer) && isRecord(answer.error) ? answer.error : {};
}

async function refusal(response: Response): Promise<ArtistError> {
  const error = errorIn(await response.json().catch(() => undefined));
  const detail = `Gemini answered ${response.status}: ${String(error.message ?? 'no message')}`;
  // A wrong key is a 400 like any bad request, and only the reason tells them apart.
  const isWrongKey = recordsIn(error.details).some(({ reason }) => reason === 'API_KEY_INVALID');
  const code = isWrongKey ? 'key-refused' : errorCodes[response.status];
  return new ArtistError(code ?? 'unavailable', detail);
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Sends a request again when Google is busy. Other refusals would only be repeated. */
async function fetchPatiently(init: RequestInit): Promise<Response> {
  for (const delay of RETRY_DELAYS_MS) {
    const response = await fetch(ENDPOINT, init);
    if (response.status !== BUSY) return response;
    await wait(delay);
  }
  return fetch(ENDPOINT, init);
}

/** An artist that uses Google's Gemini. */
export function createGeminiArtist({ apiKey, model = DEFAULT_MODEL }: GeminiSettings): DrawNails {
  return async (request) => {
    if (!apiKey) throw new ArtistError('not-configured', 'GEMINI_API_KEY is not set');
    const signal = AbortSignal.timeout(TIMEOUT_MS);
    try {
      const response = await fetchPatiently({
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify(requestBody(model, request)),
        signal,
      });
      if (!response.ok) throw await refusal(response);
      return parseAnswer(await response.json());
    } catch (cause) {
      if (cause instanceof ArtistError) throw cause;
      throw new ArtistError('unavailable', signal.aborted ? 'timed out' : String(cause));
    }
  };
}
