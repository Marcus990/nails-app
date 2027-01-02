/** @jest-environment node */
import { MAX_DRAWING_LENGTH } from '..';
import type { Artist, Question } from './Artist';
import { handleCheckingRequest } from './handleRequest';
import { geminiPositions, pixelPositions, type Positions } from './positions';

const line = (points: number[][], width: number, color = 'red') => ({
  kind: 'line',
  color,
  width,
  points,
});
const nail = (finger: string, shape: object) => ({ finger, base: 'red', shapes: [shape] });
const red = { name: 'red', hex: '#B3122D' };
const gold = { name: 'gold', hex: '#D9B04A' };
const picture = (finger: string) => ({
  finger,
  image: 'cGhvdG8=',
  drawn: 'ZHJhd24=',
  width: 300,
  height: 600,
});
const order = {
  level: 'faithful',
  nails: [picture('ring'), picture('index')],
  drawing: {
    colors: [red],
    nails: [nail('ring', line([[5, 5]], 1)), nail('index', line([[1, 10]], 0.5))],
  },
};

const ask = jest.fn<Promise<unknown>, [Question]>();
const artistWith = (positions: Positions): Artist => ({ positions, ask });
const check = (body: unknown, positions = pixelPositions) =>
  handleCheckingRequest(
    new Request('http://localhost/api/check', { method: 'POST', body: JSON.stringify(body) }),
    artistWith(positions),
  );
const asked = () => ask.mock.calls[0]![0];

beforeEach(() => ask.mockReset().mockResolvedValue({ colors: [red], nails: [] }));

describe('checking a drawing', () => {
  it('keeps the drawing when nothing is wrong', async () => {
    const response = await check(order);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(order.drawing);
  });

  it('puts a redrawn nail and its new colour in, and keeps the rest', async () => {
    ask.mockResolvedValue({
      colors: [gold],
      nails: [nail('index', line([[150, 300]], 30, 'gold'))],
    });
    expect(await (await check(order)).json()).toEqual({
      colors: [red, gold],
      nails: [order.drawing.nails[0], nail('index', line([[5, 5]], 1, 'gold'))],
    });
  });

  it('shows each photo beside its drawing', async () => {
    await check(order);
    expect(asked().pictures.map(({ name, picture: { image } }) => [name, image])).toEqual([
      ['ring nail, photo', 'cGhvdG8='],
      ['ring nail, your drawing', 'ZHJhd24='],
      ['index nail, photo', 'cGhvdG8='],
      ['index nail, your drawing', 'ZHJhd24='],
    ]);
  });

  it.each([
    ['pixels', pixelPositions, line([[30, 600]], 15)],
    ['thousandths, down first', geminiPositions, line([[1000, 100]], 50)],
  ])('shows the model its drawing in %s', async (_, positions, shape) => {
    await check(order, positions);
    expect(asked().task).toContain(JSON.stringify(nail('index', shape)));
  });

  it('shows the model how far its fades reach, in its own sizes', async () => {
    const fade = { kind: 'fade', color: 'red', from: 'tip', extent: 15 };
    await check({ ...order, drawing: { colors: [red], nails: [nail('ring', fade)] } });
    expect(asked().task).toContain(JSON.stringify({ ...fade, extent: 450 }));
  });

  it('says when shapes were left out on purpose', async () => {
    await check(order);
    await check({ ...order, level: 'easier' });
    const [faithful, easier] = ask.mock.calls.map(([{ task }]) => task);
    expect(easier).toContain('easier version');
    expect(faithful).not.toContain('easier version');
  });

  it.each(['text', null, [1]])('keeps the drawing after the answer %j', async (answer) => {
    ask.mockResolvedValue(answer);
    expect(await (await check(order)).json()).toEqual(order.drawing);
  });

  it.each([
    ['no drawing', { ...order, drawing: undefined }],
    ['a huge drawing', { ...order, drawing: { colors: 'a'.repeat(MAX_DRAWING_LENGTH) } }],
    ['no picture of a drawing', { ...order, nails: [{ ...picture('ring'), drawn: undefined }] }],
    ['the same finger twice', { ...order, nails: [picture('ring'), picture('ring')] }],
  ])('refuses a request with %s', async (_, body) => {
    expect((await check(body)).status).toBe(400);
    expect(ask).not.toHaveBeenCalled();
  });
});
