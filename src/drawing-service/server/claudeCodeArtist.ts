import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';

import { isNumber, isRecord, isString } from '@/domain/guards';

import type { Artist, Question } from './Artist';
import { ArtistError, type ArtistErrorCode } from './ArtistError';
import { claudeContent, DEFAULT_CLAUDE_MODEL } from './claudeContent';
import { pixelPositions } from './positions';

/** Starting the program takes a few seconds on top of the model's own time. */
const TIMEOUT_MS = 150_000;

/**
 * All that the program gets to know of the server's environment. It leaves out API keys, which
 * Claude Code would use instead of the plan that the developer is signed in with.
 */
const PASSED_ON = ['HOME', 'USER', 'PATH', 'TMPDIR'];

type ClaudeCodeSettings = {
  /** The program, by name or path. */
  command?: string | undefined;
  model?: string | undefined;
};

/** Only answers: no tools, no servers, no settings or project files, and nothing kept. */
const programArguments = (model: string, { instructions, schema }: Question): string[] => [
  '--print',
  '--verbose',
  ...['--input-format', 'stream-json'],
  ...['--output-format', 'stream-json'],
  ...['--model', model],
  ...['--effort', 'medium'],
  ...['--system-prompt', instructions],
  ...['--json-schema', JSON.stringify(schema({ withLimits: false }))],
  ...['--tools', ''],
  ...['--setting-sources', ''],
  '--strict-mcp-config',
  '--disable-slash-commands',
  '--no-session-persistence',
];

const environment = () =>
  Object.fromEntries(PASSED_ON.map((name) => [name, process.env[name]])) as NodeJS.ProcessEnv;

/** Runs the program and resolves to everything it printed, whatever its exit code. */
function run(command: string, args: string[], input: string): Promise<string> {
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  return new Promise((resolve, reject) => {
    const program = spawn(command, args, {
      cwd: tmpdir(),
      env: environment(),
      signal,
      stdio: ['pipe', 'pipe', 'ignore'],
    });
    const printed: Buffer[] = [];
    program.stdout.on('data', (part: Buffer) => printed.push(part));
    program.on('error', (cause) =>
      reject(
        signal.aborted
          ? new ArtistError('unavailable', 'timed out')
          : new ArtistError('not-configured', `Claude Code did not start: ${cause.message}`),
      ),
    );
    program.on('close', () => resolve(Buffer.concat(printed).toString()));
    // A program that stops early closes its input. What it printed says why.
    program.stdin.on('error', () => {});
    program.stdin.end(input);
  });
}

function parseLine(line: string): unknown {
  try {
    return JSON.parse(line);
  } catch {
    return undefined;
  }
}

const errorCodes: Record<number, ArtistErrorCode> = {
  401: 'key-refused',
  403: 'key-refused',
  429: 'limit-reached',
};

/** The program prints one event per line. The one of type `result` has the answer or the error. */
function answerIn(printed: string): unknown {
  const events = printed.split('\n').map(parseLine).filter(isRecord);
  const result = events.find(({ type }) => type === 'result');
  if (!result) throw new ArtistError('unavailable', 'Claude Code stopped without an answer');
  if (result.is_error === true) {
    const status = result.api_error_status;
    const code = isNumber(status) ? errorCodes[status] : undefined;
    const reason = isString(result.result) ? result.result : 'no reason given';
    throw new ArtistError(code ?? 'unavailable', `Claude Code: ${reason}`);
  }
  if (result.structured_output === undefined)
    throw new ArtistError('no-answer', `Claude Code ended with ${String(result.subtype)}`);
  return result.structured_output;
}

/**
 * An artist that asks Claude through the Claude Code program on this computer, with the plan that
 * its user is signed in with. That is for the developer's own tests, so it refuses to work in
 * production: an app that other people use needs `createClaudeArtist` and an API key.
 */
export function createClaudeCodeArtist({
  command = 'claude',
  model = DEFAULT_CLAUDE_MODEL,
}: ClaudeCodeSettings = {}): Artist {
  return {
    positions: pixelPositions,
    async ask(question) {
      if (process.env.NODE_ENV === 'production')
        throw new ArtistError('not-configured', 'Claude Code is only for testing');
      const message = { role: 'user', content: claudeContent(question) };
      const input = JSON.stringify({ type: 'user', message, parent_tool_use_id: null });
      return answerIn(await run(command, programArguments(model, question), `${input}\n`));
    },
  };
}
