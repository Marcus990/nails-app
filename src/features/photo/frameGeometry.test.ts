import type { Point } from '@/domain/types';
import type { NailFrame } from '@/photo-analysis';

import {
  createStage,
  dragFrame,
  FRAME_LIMITS,
  frameOnStage,
  grabAt,
  handlePosition,
  limitFrame,
  moveFrame,
  scaleFrame,
  toPhoto,
  toStage,
  turnFrame,
} from './frameGeometry';

const QUARTER = Math.PI / 2;
const photo = { width: 1200, height: 1600 };
/** Shows the photo at a quarter of its size, with a 50 point band on the left and right. */
const stage = createStage(photo, { width: 400, height: 400 });
const frame: NailFrame = {
  id: 'frame-1',
  finger: 'index',
  center: { x: 0.5, y: 0.5 },
  width: 0.1,
  aspect: 2,
  rotation: 0,
};

const expectPoint = (actual: Point, expected: Point) => {
  expect(actual.x).toBeCloseTo(expected.x);
  expect(actual.y).toBeCloseTo(expected.y);
};

describe('createStage', () => {
  it('fits the whole photo and centres it', () => {
    expect(stage).toMatchObject({ scale: 0.25, left: 50, top: 0 });
  });

  it('enlarges around a point', () => {
    const zoomed = createStage(photo, stage.size, { x: 0.5, y: 0.5 });
    expect(zoomed.scale).toBeGreaterThan(stage.scale);
    expectPoint(toStage({ x: 0.5, y: 0.5 }, zoomed), { x: 200, y: 200 });
  });

  it('leaves no gap when it enlarges a corner', () => {
    expect(createStage(photo, stage.size, { x: 0, y: 0 })).toMatchObject({ left: 0, top: 0 });
    const zoomed = createStage(photo, stage.size, { x: 1, y: 1 });
    expectPoint(toStage({ x: 1, y: 1 }, zoomed), { x: 400, y: 400 });
  });
});

describe('photo and stage positions', () => {
  it.each([undefined, { x: 0.3, y: 0.8 }])('convert there and back with focus %p', (focus) => {
    const shown = createStage(photo, stage.size, focus);
    const point = { x: 0.31, y: 0.77 };
    expectPoint(toPhoto(toStage(point, shown), shown), point);
  });

  it('gives a frame its size in points', () => {
    expect(frameOnStage(frame, stage)).toEqual({
      center: { x: 200, y: 200 },
      width: 30,
      height: 60,
      rotation: 0,
    });
  });
});

describe('handlePosition', () => {
  it('puts the handles beyond the tip, the side and the cuticle', () => {
    expectPoint(handlePosition(frame, 'turn', stage), { x: 200, y: 148 });
    expectPoint(handlePosition(frame, 'width', stage), { x: 237, y: 200 });
    expectPoint(handlePosition(frame, 'length', stage), { x: 200, y: 252 });
  });

  it('turns with the frame', () => {
    const turned = { ...frame, rotation: QUARTER };
    expectPoint(handlePosition(turned, 'turn', stage), { x: 252, y: 200 });
    expectPoint(handlePosition(turned, 'width', stage), { x: 200, y: 237 });
  });

  it('stays in reach when the nail is at the edge', () => {
    const atTop = { ...frame, center: { x: 0.5, y: 0 } };
    expectPoint(handlePosition(atTop, 'turn', stage), { x: 200, y: 22 });
  });
});

describe('dragFrame', () => {
  it('moves the frame with the finger, whatever its rotation', () => {
    const moved = dragFrame({ ...frame, rotation: 1 }, 'move', { x: 30, y: -40 }, stage);
    expectPoint(moved.center, { x: 0.6, y: 0.4 });
  });

  it('widens on both sides and keeps the length', () => {
    const wider = frameOnStage(dragFrame(frame, 'width', { x: 15, y: 9 }, stage), stage);
    expect(wider.width).toBeCloseTo(60);
    expect(wider.height).toBeCloseTo(60);
  });

  it('lengthens along the nail and keeps the width', () => {
    const turned = { ...frame, rotation: QUARTER };
    const longer = frameOnStage(dragFrame(turned, 'length', { x: -10, y: 5 }, stage), stage);
    expect(longer.height).toBeCloseTo(80);
    expect(longer.width).toBeCloseTo(30);
  });

  it('turns clockwise as its handle goes to the right', () => {
    // The handle is 52 points above the middle: 52 right and 52 down is a quarter turn.
    expect(dragFrame(frame, 'turn', { x: 52, y: 52 }, stage).rotation).toBeCloseTo(QUARTER);
    expect(dragFrame(frame, 'turn', { x: -52, y: 52 }, stage).rotation).toBeCloseTo(-QUARTER);
  });

  it.each(['move', 'turn', 'width', 'length'] as const)(
    'changes nothing when %s ends where it began',
    (target) => {
      const same = dragFrame({ ...frame, rotation: 0.4 }, target, { x: 0, y: 0 }, stage);
      expectPoint(same.center, frame.center);
      expect(same.width).toBeCloseTo(frame.width);
      expect(same.aspect).toBeCloseTo(frame.aspect);
      expect(same.rotation).toBeCloseTo(0.4);
    },
  );
});

describe('limits', () => {
  it('keeps the middle of a frame on the photo', () => {
    expect(moveFrame(frame, { x: -900, y: 900 }, stage).center).toEqual({ x: 0, y: 1 });
  });

  it('stops at the smallest and largest size', () => {
    const { width, aspect } = FRAME_LIMITS;
    expect(dragFrame(frame, 'width', { x: -500, y: 0 }, stage).width).toBe(width.min);
    expect(scaleFrame(frame, { width: 100 }).width).toBe(width.max);
    expect(dragFrame(frame, 'length', { x: 0, y: -500 }, stage).aspect).toBe(aspect.min);
    expect(scaleFrame(frame, { height: 100 }).aspect).toBe(aspect.max);
  });

  it('keeps the rotation within half a turn', () => {
    expect(turnFrame(frame, 1.5 * Math.PI).rotation).toBeCloseTo(-QUARTER);
    expect(limitFrame({ ...frame, rotation: -5 * Math.PI }).rotation).toBeCloseTo(-Math.PI);
  });
});

describe('grabAt', () => {
  /** Beside `frame`, close enough for its width handle to reach over the edge. */
  const neighbour: NailFrame = { ...frame, id: 'frame-2', center: { x: 0.65, y: 0.5 } };
  const grab = (point: Point, selectedFrameId = frame.id) => {
    const found = grabAt(point, { frames: [frame, neighbour], selectedFrameId }, stage);
    return found && [found.frame.id, found.target];
  };
  const handle = handlePosition(frame, 'width', stage);

  it('takes a handle that is visibly under the finger', () => {
    expect(grab(handle)).toEqual(['frame-1', 'width']);
  });

  it('takes the nail under the finger, not the handle next to it', () => {
    expect(grab({ x: handle.x + 16, y: handle.y })).toEqual(['frame-2', 'move']);
  });

  it('reaches a little beyond a handle where nothing else is', () => {
    const { x, y } = handlePosition(frame, 'turn', stage);
    expect(grab({ x, y: y - 18 })).toEqual(['frame-1', 'turn']);
  });

  it('takes the selected nail where two overlap', () => {
    const between = { ...neighbour, center: frame.center };
    const at = toStage(frame.center, stage);
    const found = grabAt(at, { frames: [frame, between], selectedFrameId: 'frame-2' }, stage);
    expect(found?.frame.id).toBe('frame-2');
  });

  it('takes nothing on the empty photo', () => {
    expect(grab({ x: 60, y: 20 })).toBeUndefined();
  });
});
