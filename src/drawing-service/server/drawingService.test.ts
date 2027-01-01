/** @jest-environment node */
import { MAX_IMAGE_LENGTH } from '..';
import { createGeminiArtist, handleDrawingRequest } from '.';

const KEY = 'test-key';
const drawing = {
  colors: [{ name: 'red', hex: '#B3122D' }],
  nails: [{ finger: 'index', base: 'red', shapes: [] }],
};
const order = { image: 'aGVsbG8=', fingers: ['index'] };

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

describe('the drawing service', () => {
  it('returns what the model drew, without its thoughts', async () => {
    geminiAnswers(answer(JSON.stringify(drawing)));
    const response = await ask();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(drawing);
  });

  it('sends the picture and the fingers, and asks Google not to keep them', async () => {
    const fetched = geminiAnswers(answer(JSON.stringify(drawing)));
    await ask({ ...order, fingers: ['ring', 'index'] });
    const [url, init] = fetched.mock.calls[0]!;
    expect(String(url)).not.toContain(KEY);
    expect(init?.headers).toMatchObject({ 'x-goog-api-key': KEY });
    const sent = JSON.parse(String(init?.body));
    expect(sent.store).toBe(false);
    expect(sent.input[0]).toEqual({ type: 'image', mime_type: 'image/jpeg', data: order.image });
    expect(sent.input[1].text).toContain('ring, index');
  });

  it.each([
    ['no picture', { fingers: ['index'] }],
    ['a picture that is not base64', { ...order, image: 'data:image/jpeg;base64,aGk=' }],
    ['a picture that is too large', { ...order, image: 'a'.repeat(MAX_IMAGE_LENGTH + 1) }],
    ['no fingers', { ...order, fingers: [] }],
    ['an unknown finger', { ...order, fingers: ['toe'] }],
    ['a finger twice', { ...order, fingers: ['index', 'index'] }],
  ])('refuses %s without asking the model', async (_, body) => {
    const fetched = geminiAnswers({});
    expect((await ask(body)).status).toBe(400);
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
    ['the model is overloaded', 503, 502, 'unavailable'],
  ])('says so when %s', async (_, geminiStatus, status, error) => {
    geminiAnswers({ error: { code: 'x', message: 'Because.' } }, geminiStatus);
    const response = await ask();
    expect(response.status).toBe(status);
    expect(await response.json()).toEqual({ error });
    expect(log).toHaveBeenCalledWith(expect.stringContaining('Because.'));
    expect(log).not.toHaveBeenCalledWith(expect.stringContaining(KEY));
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
    expect(await (await ask()).json()).toEqual({ error: 'no-drawing' });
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
