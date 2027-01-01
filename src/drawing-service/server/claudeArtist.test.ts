/** @jest-environment node */
import Anthropic from '@anthropic-ai/sdk';

import { chooseArtist } from './artists';
import { createClaudeArtist } from './claudeArtist';
import { handleDrawingRequest } from './handleRequest';

const order = {
  level: 'faithful',
  nails: [
    { finger: 'ring', image: 'cmluZw==', width: 300, height: 600 },
    { finger: 'index', image: 'aW5kZXg=', width: 300, height: 450 },
  ],
};
const line = (points: number[][], width: number) => ({ kind: 'line', color: 'red', width, points });
const drawing = (ring: object, index: object) => ({
  colors: [{ name: 'red', hex: '#B3122D' }],
  nails: [
    { finger: 'ring', base: 'red', shapes: [ring] },
    { finger: 'index', base: 'red', shapes: [index] },
  ],
});
const inPixels = drawing(line([[150, 300]], 30), line([[30, 450]], 15));

const mockStream = jest.fn();
const claudeAnswers = (text: string, stop_reason = 'end_turn') =>
  mockStream.mockReturnValue({
    finalMessage: async () => ({
      stop_reason,
      content: [
        { type: 'thinking', thinking: '' },
        { type: 'text', text },
      ],
    }),
  });
const claudeFails = (error: unknown) =>
  mockStream.mockReturnValue({ finalMessage: () => Promise.reject(error) });

jest.mock('@anthropic-ai/sdk', () => {
  const { default: Actual } = jest.requireActual('@anthropic-ai/sdk');
  // Keeps the real error classes, which are static members.
  class FakeAnthropic extends Actual {
    beta = { messages: { stream: mockStream } };
    constructor() {
      super({ apiKey: 'test-key' });
    }
  }
  return { __esModule: true, default: FakeAnthropic };
});

const ask = (artist = createClaudeArtist()) =>
  handleDrawingRequest(
    new Request('http://localhost/api/drawing', { method: 'POST', body: JSON.stringify(order) }),
    artist,
  );
const apiError = (status: number) =>
  jest
    .requireActual('@anthropic-ai/sdk')
    .APIError.generate(status, { error: { message: 'Because.' } }, 'Because.', new Headers());

let log: jest.SpyInstance;
beforeEach(() => {
  mockStream.mockReset();
  log = jest.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

describe('the drawing service with Claude', () => {
  it('turns pixels of each picture into the positions of the app', async () => {
    claudeAnswers(JSON.stringify(inPixels));
    const response = await ask();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(drawing(line([[5, 5]], 1), line([[1, 10]], 0.5)));
  });

  it('sends each nail with its finger and size', async () => {
    claudeAnswers(JSON.stringify(inPixels));
    await ask();
    const { messages, system } = mockStream.mock.calls[0][0];
    expect(system).toContain('in pixels');
    expect(messages[0].content.slice(0, 2)).toEqual([
      { type: 'text', text: 'ring nail, 300 x 600 pixels:' },
      { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: 'cmluZw==' } },
    ]);
    expect(messages[0].content.at(-1).text).toContain('ring, index');
  });

  it('asks with a schema that Claude accepts', async () => {
    claudeAnswers(JSON.stringify(inPixels));
    await ask();
    const schema = JSON.stringify(mockStream.mock.calls[0][0].output_config.format.schema);
    expect(schema).not.toMatch(/minItems|maxItems|minimum/);
  });

  it.each(['refusal', 'max_tokens', 'schema_enforcement_failed'])(
    'has no drawing when the answer ends with %s',
    async (reason) => {
      claudeAnswers(JSON.stringify(inPixels), reason);
      expect(await (await ask()).json()).toEqual({ error: 'no-answer' });
    },
  );

  it('has no drawing when the answer is not JSON', async () => {
    claudeAnswers('Sorry, no.');
    expect(await (await ask()).json()).toEqual({ error: 'no-answer' });
  });

  it.each([
    [401, 'key-refused'],
    [403, 'key-refused'],
    [429, 'limit-reached'],
    [529, 'unavailable'],
  ])('says why after an answer of %s', async (status, error) => {
    claudeFails(apiError(status));
    expect(await (await ask()).json()).toEqual({ error });
    expect(log).toHaveBeenCalledWith(expect.stringContaining('Because.'));
  });

  it('says so when nobody is signed in', async () => {
    claudeFails(new Anthropic.CredentialsError('No key.'));
    const response = await ask();
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: 'not-configured' });
  });
});

describe('chooseArtist', () => {
  it('uses Claude when the settings say so', async () => {
    claudeAnswers(JSON.stringify(inPixels));
    expect((await ask(chooseArtist({ artist: 'claude', claudeModel: 'a-model' }))).status).toBe(
      200,
    );
    expect(mockStream.mock.calls[0][0].model).toBe('a-model');
  });

  it.each([undefined, '0', 'someone'])('asks nobody when the setting is %s', async (artist) => {
    expect(await (await ask(chooseArtist({ artist }))).json()).toEqual({ error: 'not-configured' });
    expect(mockStream).not.toHaveBeenCalled();
  });
});
