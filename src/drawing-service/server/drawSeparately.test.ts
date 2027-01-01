/** @jest-environment node */
import type { DrawingRequest } from '..';
import { ArtistError } from './ArtistError';
import { drawSeparately } from './drawSeparately';

const nail = (finger: 'index' | 'ring') => ({ finger, image: 'aGk=', width: 300, height: 450 });
const request: DrawingRequest = { nails: [nail('index'), nail('ring')] };
const drawingOf = ({ nails }: DrawingRequest, hex = '#B3122D') => ({
  colors: [{ name: 'red', hex }],
  nails: nails.map(({ finger }) => ({ finger, base: 'red', shapes: [] })),
});

describe('drawSeparately', () => {
  it('asks for all nails before the first answer arrives', async () => {
    const release: (() => void)[] = [];
    const drawNails = jest.fn(async (one: DrawingRequest) => {
      await new Promise<void>((resolve) => release.push(resolve));
      return drawingOf(one);
    });
    const drawing = drawSeparately(drawNails)(request);
    expect(drawNails.mock.calls).toEqual([
      [{ nails: [nail('index')] }],
      [{ nails: [nail('ring')] }],
    ]);
    release.reverse().forEach((resolve) => resolve());
    expect(await drawing).toEqual(drawingOf(request));
  });

  it('passes on why a nail failed', async () => {
    const error = new ArtistError('limit-reached');
    const drawNails = async (one: DrawingRequest) => {
      if (one.nails[0]?.finger === 'ring') throw error;
      return drawingOf(one);
    };
    await expect(drawSeparately(drawNails)(request)).rejects.toBe(error);
  });

  it('has no drawing when a nail came back unusable', async () => {
    const drawNails = async (one: DrawingRequest) =>
      one.nails[0]?.finger === 'ring' ? { sorry: true } : drawingOf(one);
    await expect(drawSeparately(drawNails)(request)).rejects.toMatchObject({ code: 'no-drawing' });
  });
});
