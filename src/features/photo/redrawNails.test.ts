import { CHECKING_PATH, DRAWING_PATH, isDrawingRequest, POLISHES_PATH } from '@/drawing-service';
import type { DrawingRequest, NailPicture } from '@/drawing-service';
import { parseNailDrawing } from '@/photo-analysis';

import { redrawNails } from './redrawNails';

jest.mock('./drawnNail', () => ({ drawDrawnNail: jest.fn() }));
jest.mock('./toPicture', () => ({
  toPicture: () => ({ image: 'ZHJhd24=', width: 300, height: 450 }),
}));

const picture = (finger: NailPicture['finger']): NailPicture => ({
  finger,
  image: 'cGhvdG8=',
  width: 300,
  height: 450,
});
const nails = [picture('index'), picture('ring')];
const red = { name: 'red', hex: '#B3122D' };
const polishes = [red, { name: 'white', hex: '#FFFFFF' }];
const drawingOf = (request: DrawingRequest, colors = [red]) => ({
  colors,
  nails: request.nails.map(({ finger }) => ({ finger, base: colors[0]!.name, shapes: [] })),
});
const fingersIn = (drawing: unknown) =>
  parseNailDrawing(drawing)?.nails.map(({ finger }) => finger);

type Answers = { polishes?: unknown; draw?: (request: DrawingRequest) => unknown };
/** A service that finds nothing wrong when it checks a drawing. */
const service = ({ polishes: listed = { colors: polishes }, draw = drawingOf }: Answers = {}) =>
  jest.fn(async (path: string, request: object): Promise<unknown> => {
    if (path === POLISHES_PATH) return listed;
    if (path === DRAWING_PATH) return draw(request as DrawingRequest);
    return (request as { drawing: unknown }).drawing;
  });
const requestsTo = (ask: ReturnType<typeof service>, path: string) =>
  ask.mock.calls.filter(([asked]) => asked === path).map(([, request]) => request);

describe('redrawNails', () => {
  it('draws and checks every nail by itself, with the polishes of the whole set', async () => {
    const ask = service();
    const drawing = await redrawNails(ask, { level: 'faithful', nails });
    expect(requestsTo(ask, POLISHES_PATH)).toEqual([{ nails }]);
    const drawn = requestsTo(ask, DRAWING_PATH);
    expect(drawn).toEqual(nails.map((nail) => ({ level: 'faithful', nails: [nail], polishes })));
    expect(drawn.every(isDrawingRequest)).toBe(true);
    expect(requestsTo(ask, CHECKING_PATH)).toHaveLength(2);
    expect(fingersIn(drawing)).toEqual(['index', 'ring']);
  });

  it('shows each nail when it is finished, without waiting for the others', async () => {
    let finishIndex = () => {};
    const indexIsReady = new Promise<void>((resolve) => (finishIndex = resolve));
    const draw = async (request: DrawingRequest) => {
      if (request.nails[0]?.finger === 'index') await indexIsReady;
      return drawingOf(request);
    };
    const shown: unknown[] = [];
    const onProgress = (soFar: unknown) => {
      shown.push(fingersIn(soFar));
      finishIndex();
    };
    await redrawNails(service({ draw }), { level: 'faithful', nails, onProgress });
    expect(shown).toEqual([['ring'], ['ring', 'index']]);
  });

  it('gives a polish one colour on all nails, and keeps one that only a nail has', async () => {
    const draw = (request: DrawingRequest) =>
      request.nails[0]?.finger === 'ring'
        ? drawingOf(request, [{ name: 'gold', hex: '#D9B04A' }])
        : drawingOf(request, [{ name: 'red', hex: '#FF0000' }]);
    const drawing = await redrawNails(service({ draw }), { level: 'faithful', nails });
    expect(parseNailDrawing(drawing)?.colors).toEqual([
      ...polishes,
      { name: 'gold', hex: '#D9B04A' },
    ]);
  });

  it('draws an easier version in one go, so that it stays one design', async () => {
    const ask = service();
    await redrawNails(ask, { level: 'easier', nails });
    expect(requestsTo(ask, POLISHES_PATH)).toEqual([]);
    expect(requestsTo(ask, DRAWING_PATH)).toEqual([{ level: 'easier', nails }]);
  });

  it('asks for the polishes only when there are several nails', async () => {
    const ask = service();
    await redrawNails(ask, { level: 'faithful', nails: [nails[0]!] });
    expect(requestsTo(ask, POLISHES_PATH)).toEqual([]);
  });

  it.each(['red', { colors: [] }, { colors: [{ name: '{red}', hex: '#B3122D' }] }])(
    'has no drawing when the polishes are %j',
    async (answer) => {
      await expect(
        redrawNails(service({ polishes: answer }), { level: 'faithful', nails }),
      ).rejects.toThrow('polishes');
    },
  );

  it('has no drawing when a nail fails', async () => {
    const draw = (request: DrawingRequest) => {
      if (request.nails[0]?.finger === 'ring') throw new Error('offline');
      return drawingOf(request);
    };
    await expect(redrawNails(service({ draw }), { level: 'faithful', nails })).rejects.toThrow(
      'offline',
    );
  });
});
