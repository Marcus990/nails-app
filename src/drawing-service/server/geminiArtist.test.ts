/** @jest-environment node */
import { MAX_IMAGE_LENGTH } from '..';
import { createGeminiArtist } from './geminiArtist';
import { handleDrawingRequest } from './handleRequest';

const KEY = 'test-key';
const drawing = {
  colors: [{ name: 'red', hex: '#B3122D' }],
  nails: [{ finger: 'index', base: 'red', shapes: [] }],
};
const nail = (finger: string, image = 'aGVsbG8=') => ({ finger, image, width: 300, height: 520 });
const order = { level: 'faithful', nails: [nail('index')] };

const answer = (text: string, status = 'completed') => ({
  status,
  steps: [
    { type: 'thought', summary: [{ type: 'text', text: 'Looks red' }] },
    { type: 'model_output', content: [{ type: 'text', text }] },
  ],
});
const geminiAnswers = (body: unknown, status = 200) =>
  jest.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json(body, { status }));

const ask = (body: unknown = order, apiKey: string | undefined = KEY) =>
  handleDrawingRequest(
    new Request('http://localhost/api/drawing', { method: 'POST', body: JSON.stringify(body) }),
    createGeminiArtist({ apiKey }),
  );

let log: jest.SpyInstance;
beforeEach(() => {
  log = jest.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

describe('the drawing service with Gemini', () => {
  it('returns what the model drew, without its thoughts', async () => {
    geminiAnswers(answer(JSON.stringify(drawing)));
    const response = await ask();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(drawing);
  });

  it('sends the picture and the fingers, and asks Google not to keep them', async () => {
    const fetched = geminiAnswers(answer(JSON.stringify(drawing)));
    await ask({ ...order, nails: [nail('ring', 'cmluZw=='), nail('index')] });
    const [url, init] = fetched.mock.calls[0]!;
    expect(String(url)).not.toContain(KEY);
    expect(init?.headers).toMatchObject({ 'x-goog-api-key': KEY });
    const sent = JSON.parse(String(init?.body));
    expect(sent.store).toBe(false);
    expect(sent.input.slice(0, 2)).toEqual([
      { type: 'text', text: 'ring nail:' },
      { type: 'image', mime_type: 'image/jpeg', data: 'cmluZw==' },
    ]);
    expect(sent.input.at(-1).text).toContain('ring, index');
  });

  it('asks for simpler shapes only for the easier version', async () => {
    const fetched = geminiAnswers(answer(JSON.stringify(drawing)));
    await ask();
    await ask({ ...order, level: 'easier' });
    const [faithful, easier] = fetched.mock.calls.map(
      ([, init]) => JSON.parse(String(init?.body)).input.at(-1).text,
    );
    expect(faithful).not.toContain('easier');
    expect(easier).toContain(faithful);
    expect(easier).toContain('easier version for a beginner');
  });

  it.each([
    ['no level', { level: undefined }],
    ['an unknown level', { level: 'hardest' }],
    ['no picture', { nails: [{ finger: 'index' }] }],
    ['a picture that is not base64', { nails: [nail('index', 'data:image/jpeg;base64,aGk=')] }],
    ['a picture that is too large', { nails: [nail('index', 'a'.repeat(MAX_IMAGE_LENGTH + 1))] }],
    ['a picture without a size', { nails: [{ ...nail('index'), height: 0 }] }],
    ['no nails', { nails: [] }],
    ['an unknown finger', { nails: [nail('toe')] }],
    ['a finger twice', { nails: [nail('index'), nail('index')] }],
  ])('refuses %s without asking the model', async (_, change) => {
    const fetched = geminiAnswers({});
    expect((await ask({ ...order, ...change })).status).toBe(400);
    expect(fetched).not.toHaveBeenCalled();
  });

  it('refuses a request that is not JSON', async () => {
    const request = new Request('http://localhost/api/drawing', { method: 'POST', body: 'hello' });
    const response = await handleDrawingRequest(request, createGeminiArtist({ apiKey: KEY }));
    expect(response.status).toBe(400);
  });

  it.each([
    ['the key is wrong', 401, 503, 'key-refused'],
    ['the free limit is reached', 429, 429, 'limit-reached'],
    ['the model fails', 500, 502, 'unavailable'],
  ])('says so when %s', async (_, geminiStatus, status, error) => {
    geminiAnswers({ error: { code: 'x', message: 'Because.' } }, geminiStatus);
    const response = await ask();
    expect(response.status).toBe(status);
    expect(await response.json()).toEqual({ error });
    expect(log).toHaveBeenCalledWith(expect.stringContaining('Because.'));
    expect(log).not.toHaveBeenCalledWith(expect.stringContaining(KEY));
  });

  it('turns positions on the scale of Gemini into those of the app', async () => {
    const shapes = (points: object[]) => ({
      ...drawing,
      nails: [{ finger: 'index', base: 'red', shapes: points }],
    });
    geminiAnswers(
      answer(
        JSON.stringify(
          shapes([
            { kind: 'dot', color: 'red', radius: 40, at: [[200, 500]] },
            {
              kind: 'line',
              color: 'red',
              width: 30,
              points: [
                [0, 100],
                [1000, 900],
              ],
              sharp: true,
            },
          ]),
        ),
      ),
    );
    expect(await (await ask()).json()).toEqual(
      shapes([
        { kind: 'dot', color: 'red', radius: 0.4, at: [[5, 2]] },
        {
          kind: 'line',
          color: 'red',
          width: 0.3,
          points: [
            [1, 0],
            [9, 10],
          ],
          sharp: true,
        },
      ]),
    );
  });

  describe('when Google is busy', () => {
    const busy = () => Response.json({ error: { message: 'High demand.' } }, { status: 503 });
    beforeEach(() => {
      jest.spyOn(globalThis, 'setTimeout').mockImplementation((run) => {
        queueMicrotask(run as () => void);
        return 0 as never;
      });
    });

    it('tries again', async () => {
      const fetched = geminiAnswers(answer(JSON.stringify(drawing)));
      fetched.mockResolvedValueOnce(busy());
      expect((await ask()).status).toBe(200);
      expect(fetched).toHaveBeenCalledTimes(2);
    });

    it('gives up after a few times', async () => {
      const fetched = jest.spyOn(globalThis, 'fetch').mockImplementation(async () => busy());
      expect(await (await ask()).json()).toEqual({ error: 'unavailable' });
      expect(fetched).toHaveBeenCalledTimes(3);
    });
  });

  it('does not repeat a request when the limit is reached', async () => {
    const fetched = geminiAnswers({ error: { message: 'Limit.' } }, 429);
    await ask();
    expect(fetched).toHaveBeenCalledTimes(1);
  });

  it('recognises how Google really refuses a wrong key', async () => {
    const details = [{ reason: 'API_KEY_INVALID', domain: 'googleapis.com' }];
    geminiAnswers([{ error: { code: 400, message: 'API key not valid.', details } }], 400);
    expect(await (await ask()).json()).toEqual({ error: 'key-refused' });
    expect(log).toHaveBeenCalledWith(expect.stringContaining('API key not valid.'));
  });

  it.each([
    ['is not JSON', answer('Sorry, no.')],
    ['was cut off', answer('{"colors": [', 'incomplete')],
    ['is empty', {}],
  ])('fails when the answer %s', async (_, body) => {
    geminiAnswers(body);
    expect(await (await ask()).json()).toEqual({ error: 'no-answer' });
  });

  it('fails when Google cannot be reached', async () => {
    jest.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('offline'));
    expect(await (await ask()).json()).toEqual({ error: 'unavailable' });
  });

  it('works without a key until someone asks for a drawing', async () => {
    const fetched = geminiAnswers({});
    const response = await ask(order, '');
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: 'not-configured' });
    expect(fetched).not.toHaveBeenCalled();
  });
});
