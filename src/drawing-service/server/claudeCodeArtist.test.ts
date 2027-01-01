/** @jest-environment node */
import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { chooseArtist } from './artists';
import { handleFindingRequest } from './handleRequest';

const photo = { image: 'cGhvdG8=', width: 800, height: 1000 };
const answer = {
  shape: 'almond',
  nails: [
    { finger: 'ring', tip: [400, 100], cuticle: [400, 300], left: [320, 200], right: [480, 200] },
  ],
};
const success = { type: 'result', subtype: 'success', is_error: false, structured_output: answer };

let folder: string;
let command: string;
let log: jest.SpyInstance;
beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'claude-code-'));
  command = join(folder, 'claude');
  log = jest.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  rmSync(folder, { recursive: true });
  jest.restoreAllMocks();
});

/** Puts a real program in place of Claude Code. It notes how it was called and prints events. */
function programPrints(...events: unknown[]) {
  const printed = events.map((event) => `${JSON.stringify(event)}\n`).join('');
  writeFileSync(
    command,
    `#!/usr/bin/env node
const input = require('fs').readFileSync(0, 'utf8');
const call = { args: process.argv.slice(2), env: process.env, input: JSON.parse(input) };
require('fs').writeFileSync(${JSON.stringify(join(folder, 'call.json'))}, JSON.stringify(call));
process.stdout.write(${JSON.stringify(printed)});`,
  );
  chmodSync(command, 0o755);
}
const callMade = () => JSON.parse(readFileSync(join(folder, 'call.json'), 'utf8'));

const find = () =>
  handleFindingRequest(
    new Request('http://localhost/api/nails', { method: 'POST', body: JSON.stringify({ photo }) }),
    chooseArtist({ artist: 'claude-code', claudeCodeCommand: command }),
  );

describe('asking through Claude Code', () => {
  it('answers with what the program found', async () => {
    programPrints({ type: 'system', subtype: 'init' }, success);
    const response = await find();
    expect(response.status).toBe(200);
    expect((await response.json()).nails[0].tip).toEqual({ x: 0.5, y: 0.1 });
  });

  it('sends the picture, and gives the program nothing to work with', async () => {
    programPrints(success);
    await find();
    const { args, input } = callMade();
    expect(input.message.content[0].text).toBe('The photo, 800 x 1000 pixels:');
    expect(input.message.content[1].source.data).toBe(photo.image);
    expect(args[args.indexOf('--tools') + 1]).toBe('');
    expect(args[args.indexOf('--setting-sources') + 1]).toBe('');
    expect(args).toContain('--strict-mcp-config');
  });

  it('keeps the keys of the server from the program', async () => {
    jest.replaceProperty(process, 'env', {
      ...process.env,
      ANTHROPIC_API_KEY: 'a-key',
      GEMINI_API_KEY: 'another-key',
    });
    programPrints(success);
    await find();
    expect(JSON.stringify(callMade().env)).not.toMatch(/a-key|another-key/);
  });

  it.each([
    [429, 'limit-reached'],
    [401, 'key-refused'],
    [529, 'unavailable'],
    [null, 'unavailable'],
  ])('says why after an error with status %s', async (api_error_status, error) => {
    programPrints({ ...success, is_error: true, api_error_status, result: 'Because.' });
    expect(await (await find()).json()).toEqual({ error });
    expect(log).toHaveBeenCalledWith(expect.stringContaining('Because.'));
  });

  it.each([
    ['there is no result', [{ type: 'system' }], 'unavailable'],
    ['the result has no answer', [{ ...success, structured_output: undefined }], 'no-answer'],
  ])('has no answer when %s', async (_, events, error) => {
    programPrints(...events);
    expect(await (await find()).json()).toEqual({ error });
  });

  it('says so when the program is not there', async () => {
    expect(await (await find()).json()).toEqual({ error: 'not-configured' });
  });

  it('refuses to work in production', async () => {
    jest.replaceProperty(process, 'env', { ...process.env, NODE_ENV: 'production' });
    programPrints(success);
    expect(await (await find()).json()).toEqual({ error: 'not-configured' });
    expect(existsSync(join(folder, 'call.json'))).toBe(false);
  });
});
