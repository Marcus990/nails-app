/** @jest-environment node */
import { MAX_PHOTO_LENGTH } from '..';
import type { Artist, Question } from './Artist';
import { ArtistError } from './ArtistError';
import { handleFindingRequest } from './handleRequest';
import { geminiPositions, pixelPositions, type Positions } from './positions';

const photo = { image: 'cGhvdG8=', width: 800, height: 1000 };
const nail = (tip: unknown, cuticle: unknown, left: unknown, right: unknown) => ({
  shape: 'almond',
  nails: [{ finger: 'ring', tip, cuticle, left, right }],
});
const inFractions = nail(
  { x: 0.5, y: 0.1 },
  { x: 0.5, y: 0.3 },
  { x: 0.4, y: 0.2 },
  { x: 0.6, y: 0.2 },
);

const ask = jest.fn<Promise<unknown>, [Question]>();
const artistWith = (positions: Positions): Artist => ({ positions, ask });
const find = (body: unknown, positions = pixelPositions) =>
  handleFindingRequest(
    new Request('http://localhost/api/nails', { method: 'POST', body: JSON.stringify(body) }),
    artistWith(positions),
  );

beforeEach(() => ask.mockReset());
afterEach(() => jest.restoreAllMocks());

describe('finding nails', () => {
  it.each([
    ['pixels', pixelPositions, nail([400, 100], [400, 300], [320, 200], [480, 200])],
    [
      'thousandths, down first',
      geminiPositions,
      nail([100, 500], [300, 500], [200, 400], [200, 600]),
    ],
  ])('turns %s into fractions of the photo', async (_, positions, answer) => {
    ask.mockResolvedValue(answer);
    const response = await find({ photo }, positions);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(inFractions);
  });

  it('shows the model the whole photo and how to give positions', async () => {
    ask.mockResolvedValue(inFractions);
    await find({ photo });
    const [{ pictures, instructions, schema }] = ask.mock.calls[0]!;
    expect(pictures).toEqual([{ name: 'The photo', picture: photo }]);
    expect(instructions).toContain('in pixels of the photo');
    expect(JSON.stringify(schema({ withLimits: false }))).not.toMatch(/minItems|maxItems/);
  });

  it.each([['text'], [{ shape: 'almond' }], [{ nails: ['ring'] }], [nail('up', null, 3, [1])]])(
    'passes an unexpected answer on for the app to refuse: %j',
    async (answer) => {
      ask.mockResolvedValue(answer);
      expect(await (await find({ photo })).json()).toEqual(answer);
    },
  );

  it.each([
    ['nothing', undefined],
    ['no size', { photo: { image: photo.image } }],
    ['a size of zero', { photo: { ...photo, width: 0 } }],
    ['no base64', { photo: { ...photo, image: 'data:image/jpeg;base64,aGk=' } }],
    ['a huge photo', { photo: { ...photo, image: 'A'.repeat(MAX_PHOTO_LENGTH + 1) } }],
  ])('refuses a request with %s', async (_, body) => {
    expect((await find(body)).status).toBe(400);
    expect(ask).not.toHaveBeenCalled();
  });

  it('says why there is no answer', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    ask.mockRejectedValue(new ArtistError('limit-reached'));
    const response = await find({ photo });
    expect(response.status).toBe(429);
    expect(await response.json()).toEqual({ error: 'limit-reached' });
  });
});
