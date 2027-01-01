import { parseFoundNails } from './foundNails';

/** Twice as wide as high, so that mixing up the two shows. */
const photo = { width: 2000, height: 1000 };
const at = (x: number, y: number) => ({ x: x / photo.width, y: y / photo.height });

/** 100 pixels wide and 200 long, around (1000, 500). */
const upright = {
  finger: 'index',
  tip: at(1000, 400),
  cuticle: at(1000, 600),
  left: at(950, 500),
  right: at(1050, 500),
};
const answer = (...nails: unknown[]) => ({ shape: 'almond', nails });
const onlyFrame = (nail: unknown) => parseFoundNails(answer(nail), photo)?.frames[0];

describe('parseFoundNails', () => {
  it('turns the edges of a nail into a frame', () => {
    const found = parseFoundNails(answer(upright), photo);
    expect(found?.shape).toBe('almond');
    expect(found?.frames).toEqual([
      {
        id: 'index',
        finger: 'index',
        center: { x: 0.5, y: 0.5 },
        width: 0.05,
        aspect: 2,
        rotation: 0,
      },
    ]);
  });

  it.each([
    ['right', at(1100, 500), at(900, 500), at(1000, 450), at(1000, 550), Math.PI / 2],
    ['left', at(900, 500), at(1100, 500), at(1000, 550), at(1000, 450), -Math.PI / 2],
    ['down', at(1000, 600), at(1000, 400), at(1050, 500), at(950, 500), Math.PI],
  ])('follows a nail that points %s', (_, tip, cuticle, left, right, rotation) => {
    const frame = onlyFrame({ finger: 'ring', tip, cuticle, left, right });
    expect(frame?.rotation).toBeCloseTo(rotation);
    expect(frame?.width).toBeCloseTo(0.05);
    expect(frame?.aspect).toBeCloseTo(2);
    expect(frame?.center.x).toBeCloseTo(0.5);
    expect(frame?.center.y).toBeCloseTo(0.5);
  });

  it('centres between the sides when the tip is off to one side', () => {
    const frame = onlyFrame({ ...upright, left: at(960, 480), right: at(1060, 520) });
    expect(frame?.center.x).toBeCloseTo(1010 / photo.width);
    expect(frame?.center.y).toBeCloseTo(0.5);
    expect(frame?.width).toBeCloseTo(0.05);
  });

  it('does not mind left and right the other way round', () => {
    const swapped = { ...upright, left: upright.right, right: upright.left };
    expect(onlyFrame(swapped)).toEqual(onlyFrame(upright));
  });

  it('gives a repeated finger one that nobody has, and keeps the right names', () => {
    const nails = ['index', 'index', 'thumb'].map((finger) => ({ ...upright, finger }));
    const frames = parseFoundNails(answer(...nails), photo)?.frames;
    expect(frames?.map(({ finger }) => finger)).toEqual(['index', 'middle', 'thumb']);
  });

  it('keeps up to five nails', () => {
    const nails = Array.from({ length: 7 }, () => upright);
    expect(parseFoundNails(answer(...nails), photo)?.frames).toHaveLength(5);
  });

  it('leaves out a nail without a size, but keeps the others', () => {
    const flat = { ...upright, finger: 'ring', cuticle: upright.tip };
    const narrow = { ...upright, finger: 'pinky', right: upright.left };
    const frames = parseFoundNails(answer(flat, upright, narrow), photo)?.frames;
    expect(frames?.map(({ finger }) => finger)).toEqual(['index']);
  });

  it.each([
    ['nothing', undefined],
    ['text', 'five nails'],
    ['no nails', answer()],
    ['only nails without a size', answer({ ...upright, cuticle: upright.tip })],
    ['an unknown shape', { shape: 'oval', nails: [upright] }],
    ['an unknown finger', answer({ ...upright, finger: 'toe' })],
    ['a missing edge', answer({ ...upright, left: undefined })],
    ['a point that is no number', answer({ ...upright, tip: { x: null, y: 0.1 } })],
  ])('refuses %s', (_, sent) => {
    expect(parseFoundNails(sent, photo)).toBeUndefined();
  });
});
