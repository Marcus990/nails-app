import { FINGERS, NAIL_ASPECT } from '@/domain/types';
import type { PhotoAnalysis } from '@/photo-analysis';

import { FRAME_LIMITS } from './frameGeometry';
import {
  currentVersions,
  photoDraftReducer,
  type PhotoDraft,
  type PhotoDraftAction,
} from './photoDraft';

const photo = { uri: 'file:///hand.jpg', width: 1200, height: 1600 };
const analysis: PhotoAnalysis = { source: 'traced', colors: [], palette: [], nails: [], steps: [] };
const recoloured: PhotoAnalysis = { ...analysis };

function reduce(...actions: PhotoDraftAction[]): PhotoDraft {
  const all: PhotoDraftAction[] = [{ type: 'photoChosen', id: 'draft-1', photo }, ...actions];
  const draft = all.reduce(photoDraftReducer, undefined as PhotoDraft | undefined);
  if (!draft) throw new Error('Expected a draft');
  return draft;
}

const fingers = ({ frames }: PhotoDraft) => frames.map(({ finger }) => finger);

describe('a new photo', () => {
  it('starts with four different fingers on the photo', () => {
    const { frames, selectedFrameId } = reduce();
    expect(fingers(reduce())).toEqual(['index', 'middle', 'ring', 'pinky']);
    expect(selectedFrameId).toBe(frames[0]?.id);
  });

  it('starts with nails of the same size in a wide photo', () => {
    const [frame] = reduce({
      type: 'photoChosen',
      id: 'wide',
      photo: { ...photo, width: 1600, height: 1200 },
    }).frames;
    expect((frame?.width ?? 0) * 1600).toBeCloseTo((reduce().frames[0]?.width ?? 0) * 1200);
  });

  it('replaces the previous draft', () => {
    const draft = reduce(
      { type: 'titleChanged', title: 'Cherries' },
      { type: 'photoChosen', id: 'draft-2', photo },
    );
    expect(draft.id).toBe('draft-2');
    expect(draft.title).not.toBe('Cherries');
  });

  it('is needed before anything else', () => {
    expect(photoDraftReducer(undefined, { type: 'frameAdded' })).toBeUndefined();
  });
});

describe('finding the nails', () => {
  const frame = { ...reduce().frames[0]!, id: 'thumb', finger: 'thumb' as const };
  const found = (...aspects: number[]): PhotoDraftAction => ({
    type: 'nailsFound',
    found: { shape: 'coffin', frames: aspects.map((aspect) => ({ ...frame, aspect })) },
  });

  it('replaces the starting frames, and picks the closest length', () => {
    const draft = reduce(found(2.3, 1.2, 2.4));
    expect(draft).toMatchObject({ search: 'found', shape: 'coffin', length: 'long' });
    expect(draft.selectedFrameId).toBe('thumb');
    expect(draft.frames.map(({ aspect }) => aspect)).toEqual([2.3, 1.2, 2.4]);
  });

  it('keeps frames within the sizes that the controls allow', () => {
    expect(reduce(found(20)).frames[0]?.aspect).toBe(FRAME_LIMITS.aspect.max);
  });

  it('never replaces what the user placed meanwhile', () => {
    const own = reduce({ type: 'searchChanged', search: 'closed' });
    expect(photoDraftReducer(own, found(2))).toBe(own);
  });

  it('can be tried again after a failure, until the user changes an outline', () => {
    const failed = reduce({ type: 'searchChanged', search: 'failed' });
    expect(photoDraftReducer(failed, { type: 'searchChanged', search: 'open' })?.search).toBe(
      'open',
    );
    expect(photoDraftReducer(failed, { type: 'frameSelected', frameId: 'ring' })?.search).toBe(
      'failed',
    );
    expect(photoDraftReducer(failed, { type: 'frameAdded' })?.search).toBe('closed');
  });
});

describe('adding and removing frames', () => {
  it('adds the missing finger and selects it, up to five', () => {
    const five = reduce({ type: 'frameAdded' });
    expect(new Set(fingers(five))).toEqual(new Set(FINGERS));
    expect(five.frames.find(({ id }) => id === five.selectedFrameId)?.finger).toBe('thumb');
    expect(photoDraftReducer(five, { type: 'frameAdded' })).toBe(five);
  });

  it('never puts a new frame on top of another', () => {
    const { frames } = reduce(
      { type: 'frameRemoved', frameId: 'pinky' },
      { type: 'fingerChosen', frameId: 'index', finger: 'thumb' },
      { type: 'frameAdded' },
    );
    const added = frames.at(-1)!;
    expect(added.finger).toBe('index');
    frames.slice(0, -1).forEach(({ center }) => {
      expect(Math.hypot(center.x - added.center.x, center.y - added.center.y)).toBeGreaterThan(0.1);
    });
  });

  it('gives every added frame its own id', () => {
    const { frames } = reduce(
      { type: 'frameAdded' },
      { type: 'frameRemoved', frameId: 'middle' },
      { type: 'frameAdded' },
    );
    expect(new Set(frames.map(({ id }) => id)).size).toBe(5);
  });

  it('selects another frame when the selected one is removed, and keeps the last one', () => {
    const one = reduce(
      { type: 'frameRemoved', frameId: 'index' },
      { type: 'frameRemoved', frameId: 'middle' },
      { type: 'frameRemoved', frameId: 'ring' },
    );
    expect(one.selectedFrameId).toBe('pinky');
    expect(photoDraftReducer(one, { type: 'frameRemoved', frameId: 'pinky' })).toBe(one);
  });
});

describe('fingers', () => {
  it('swaps two frames instead of using a finger twice', () => {
    const draft = reduce({ type: 'fingerChosen', frameId: 'index', finger: 'ring' });
    expect(fingers(draft)).toEqual(['ring', 'middle', 'index', 'pinky']);
  });

  it('uses a free finger without changing the others', () => {
    const draft = reduce({ type: 'fingerChosen', frameId: 'index', finger: 'thumb' });
    expect(fingers(draft)).toEqual(['thumb', 'middle', 'ring', 'pinky']);
  });

  it('reverses them for the other hand, by their place in the photo', () => {
    expect(fingers(reduce({ type: 'fingersReversed' }))).toEqual([
      'pinky',
      'ring',
      'middle',
      'index',
    ]);
  });
});

describe('nail length', () => {
  it('scales every frame and returns to the same frames', () => {
    const long = reduce({ type: 'lengthChosen', length: 'long' });
    expect(long.frames[0]?.aspect).toBeCloseTo(NAIL_ASPECT.long);
    const back = photoDraftReducer(long, { type: 'lengthChosen', length: 'medium' });
    expect(back?.frames[0]?.aspect).toBeCloseTo(NAIL_ASPECT.medium);
  });
});

describe('colours', () => {
  const analysed: PhotoDraftAction = { type: 'analysed', analysis };
  const changed: PhotoDraftAction = { type: 'coloursChanged', analysis: recoloured };

  it('undoes changes one by one, but never the analysis', () => {
    const undone = reduce(analysed, changed, { type: 'colourChangeUndone' });
    expect(currentVersions(undone)).toEqual([analysis]);
    expect(photoDraftReducer(undone, { type: 'colourChangeUndone' })).toBe(undone);
  });

  it('keeps them when only the selection or an unchanged choice is set', () => {
    const draft = reduce(
      analysed,
      changed,
      { type: 'frameSelected', frameId: 'ring' },
      { type: 'shapeChosen', shape: 'almond' },
      { type: 'fingerChosen', frameId: 'index', finger: 'index' },
    );
    expect(currentVersions(draft)).toHaveLength(2);
  });

  it.each<PhotoDraftAction>([
    { type: 'shapeChosen', shape: 'square' },
    { type: 'lengthChosen', length: 'short' },
    { type: 'detailChosen', detail: 'simple' },
    { type: 'frameRemoved', frameId: 'index' },
    { type: 'frameChanged', frame: { ...reduce().frames[0]!, rotation: 1 } },
  ])('need a new analysis after $type', (action) => {
    expect(currentVersions(reduce(analysed, action))).toEqual([]);
  });
});

describe('the easier version', () => {
  const analysed: PhotoDraftAction = { type: 'analysed', analysis };
  const easier: PhotoDraftAction = { type: 'levelChosen', level: 'easier' };
  const faithful: PhotoDraftAction = { type: 'levelChosen', level: 'faithful' };

  it('needs an analysis of its own and keeps the first one', () => {
    const draft = reduce(analysed, easier);
    expect(currentVersions(draft)).toEqual([]);
    expect(currentVersions(photoDraftReducer(draft, faithful)!)).toEqual([analysis]);
  });

  it('keeps the colour changes of each version apart', () => {
    const changed: PhotoDraftAction = { type: 'coloursChanged', analysis: recoloured };
    const draft = reduce(analysed, easier, analysed, changed);
    expect(currentVersions(draft)).toEqual([analysis, recoloured]);
    expect(currentVersions(photoDraftReducer(draft, faithful)!)).toEqual([analysis]);
  });

  it('is a different set to save', () => {
    const saved: PhotoDraftAction = { type: 'saved', setId: 'set-1' };
    expect(reduce(analysed, saved, easier).savedSetId).toBeUndefined();
    expect(reduce(analysed, saved, faithful).savedSetId).toBe('set-1');
  });

  it('starts again like the photo when the outlines change', () => {
    const draft = reduce(analysed, easier, analysed, { type: 'fingersReversed' });
    expect(draft.level).toBe('faithful');
    expect(draft.versions).toEqual({ faithful: [], easier: [] });
  });
});

describe('saving', () => {
  const saved: PhotoDraftAction = { type: 'saved', setId: 'set-1' };

  it('remembers the set until the design changes', () => {
    expect(reduce(saved).savedSetId).toBe('set-1');
    expect(reduce(saved, { type: 'titleChanged', title: 'New' }).savedSetId).toBeUndefined();
    expect(reduce(saved, { type: 'fingersReversed' }).savedSetId).toBeUndefined();
  });
});
