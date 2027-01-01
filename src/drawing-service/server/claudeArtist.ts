import Anthropic from '@anthropic-ai/sdk';

import type { Artist, Question } from './Artist';
import { ArtistError, type ArtistErrorCode } from './ArtistError';
import { claudeContent, DEFAULT_CLAUDE_MODEL } from './claudeContent';
import { pixelPositions } from './positions';

/** Thinking counts too. A busy set of five nails needs a fraction of this. */
const MAX_TOKENS = 32_000;
const TIMEOUT_MS = 90_000;

type ClaudeSettings = { model?: string | undefined };

const requestBody = (model: string, question: Question) => ({
  model,
  max_tokens: MAX_TOKENS,
  system: question.instructions,
  messages: [{ role: 'user' as const, content: claudeContent(question) }],
  output_config: {
    effort: 'medium' as const,
    format: { type: 'json_schema' as const, schema: { ...question.schema({ withLimits: false }) } },
  },
  // When a safety check stops a harmless picture by mistake, another Claude model answers.
  betas: ['server-side-fallback-2026-07-01' as const],
  fallbacks: 'default' as const,
});

function codeOf(error: unknown): ArtistErrorCode {
  if (error instanceof Anthropic.AuthenticationError) return 'key-refused';
  if (error instanceof Anthropic.PermissionDeniedError) return 'key-refused';
  if (error instanceof Anthropic.RateLimitError) return 'limit-reached';
  return 'unavailable';
}

/** Finds the key in ANTHROPIC_API_KEY, or else a sign-in made with `ant auth login`. */
function connect(): Anthropic {
  try {
    return new Anthropic();
  } catch (cause) {
    throw new ArtistError('not-configured', String(cause));
  }
}

async function ask(model: string, question: Question): Promise<string> {
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  try {
    const stream = connect().beta.messages.stream(requestBody(model, question), { signal });
    const { stop_reason: reason, content } = await stream.finalMessage();
    if (reason !== 'end_turn') throw new ArtistError('no-answer', `stopped by ${reason}`);
    return content.findLast((block) => block.type === 'text')?.text ?? '';
  } catch (cause) {
    if (cause instanceof ArtistError) throw cause;
    if (cause instanceof Anthropic.CredentialsError)
      throw new ArtistError('not-configured', cause.message);
    throw new ArtistError(codeOf(cause), signal.aborted ? 'timed out' : `Claude: ${String(cause)}`);
  }
}

/** An artist that uses Anthropic's Claude. */
export function createClaudeArtist({ model = DEFAULT_CLAUDE_MODEL }: ClaudeSettings = {}): Artist {
  return {
    positions: pixelPositions,
    async ask(question) {
      const answer = await ask(model, question);
      try {
        return JSON.parse(answer);
      } catch {
        throw new ArtistError('no-answer', 'the answer is not JSON');
      }
    },
  };
}
