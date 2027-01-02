/** @jest-environment node */
import type { Artist, Question } from './Artist';
import { handleDrawingRequest, handlePolishesRequest } from './handleRequest';
import { pixelPositions } from './positions';

const nail = (finger: string) => ({ finger, image: 'cGhvdG8=', width: 300, height: 600 });
const nails = [nail('ring'), nail('index')];
const red = { name: 'dark red', hex: '#B3122D' };

const ask = jest.fn<Promise<unknown>, [Question]>();
const artist: Artist = { positions: pixelPositions, ask };
const send = (handle: typeof handlePolishesRequest, body: unknown) =>
  handle(
    new Request('http://localhost/api', { method: 'POST', body: JSON.stringify(body) }),
    artist,
  );

beforeEach(() => ask.mockReset().mockResolvedValue({ colors: [red] }));

describe('the polishes of a set', () => {
  it('are read from all nails together', async () => {
    const response = await send(handlePolishesRequest, { nails });
    expect(await response.json()).toEqual({ colors: [red] });
    expect(ask.mock.calls[0]![0].pictures.map(({ name }) => name)).toEqual([
      'ring nail',
      'index nail',
    ]);
  });

  it('are not asked for without nails', async () => {
    expect((await send(handlePolishesRequest, { nails: [] })).status).toBe(400);
  });

  it('are named when one nail of the set is drawn', async () => {
    await send(handleDrawingRequest, { level: 'faithful', nails: [nail('ring')], polishes: [red] });
    await send(handleDrawingRequest, { level: 'faithful', nails });
    const [one, all] = ask.mock.calls.map(([{ task }]) => task);
    expect(one).toContain('Redraw this ring nail.');
    expect(one).toContain('dark red #B3122D');
    expect(all).not.toContain('polishes');
  });

  it.each([
    ['none', []],
    ['a colour that is not a hex code', [{ name: 'red', hex: 'red' }]],
    ['a name that is an essay', [{ name: 'red '.repeat(20), hex: '#B3122D' }]],
  ])('are refused in a request when they are %s', async (_, polishes) => {
    const response = await send(handleDrawingRequest, { level: 'faithful', nails, polishes });
    expect(response.status).toBe(400);
  });
});
