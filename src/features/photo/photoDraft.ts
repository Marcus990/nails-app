import {
  NAIL_ASPECT,
  NAIL_LENGTHS,
  type Finger,
  type NailLength,
  type NailShape,
} from '@/domain/types';
import type { DrawingLevel } from '@/drawing-service';
import type { Detail, FoundNails, NailFrame, PhotoAnalysis, PreparedPhoto } from '@/photo-analysis';

import { limitFrame, scaleFrame } from './frameGeometry';
import { extraFrame, startingFrames } from './startingFrames';

export const DEFAULT_TITLE = 'My photo design';

/**
 * How far an artist is with finding the nails. It is `open` until then, also without an artist,
 * and `closed` once the user places the outlines without one.
 */
export type NailSearch = 'open' | 'found' | 'failed' | 'closed';

/** Everything the user has done with one photo. It stays while they go back and forth. */
export type PhotoDraft = {
  /** Different for every photo. */
  id: string;
  photo: PreparedPhoto;
  search: NailSearch;
  /** One to five frames, each for a different finger. */
  frames: readonly NailFrame[];
  selectedFrameId: string;
  /** Frames added so far, which gives each one its own id. */
  addedFrames: number;
  shape: NailShape;
  length: NailLength;
  detail: Detail;
  /** Which drawing the user looks at. */
  level: DrawingLevel;
  /**
   * For each level the analysis, then one entry for each colour change. Empty until the photo is
   * analysed at that level, so that switching back does not ask again.
   */
  versions: Record<DrawingLevel, readonly PhotoAnalysis[]>;
  title: string;
  /** The set made from this draft as it is now. */
  savedSetId?: string;
};

export type PhotoDraftAction =
  | { type: 'photoChosen'; id: string; photo: PreparedPhoto }
  | { type: 'nailsFound'; found: FoundNails }
  | { type: 'searchChanged'; search: Exclude<NailSearch, 'found'> }
  | { type: 'frameSelected'; frameId: string }
  | { type: 'frameChanged'; frame: NailFrame }
  | { type: 'frameAdded' }
  | { type: 'frameRemoved'; frameId: string }
  | { type: 'fingerChosen'; frameId: string; finger: Finger }
  | { type: 'fingersReversed' }
  | { type: 'shapeChosen'; shape: NailShape }
  | { type: 'lengthChosen'; length: NailLength }
  | { type: 'detailChosen'; detail: Detail }
  | { type: 'levelChosen'; level: DrawingLevel }
  | { type: 'analysisRestarted' }
  | { type: 'analysed'; analysis: PhotoAnalysis }
  | { type: 'coloursChanged'; analysis: PhotoAnalysis }
  | { type: 'colourChangeUndone' }
  | { type: 'titleChanged'; title: string }
  | { type: 'saved'; setId: string };

const NOT_ANALYSED: Pick<PhotoDraft, 'level' | 'versions'> = {
  level: 'faithful',
  versions: { faithful: [], easier: [] },
};

/** What the user looks at now, with the newest last. */
export const currentVersions = ({ level, versions }: PhotoDraft) => versions[level];

const withVersions = (draft: PhotoDraft, current: readonly PhotoAnalysis[]): PhotoDraft => ({
  ...draft,
  versions: { ...draft.versions, [draft.level]: current },
  savedSetId: undefined,
});

function startDraft(id: string, photo: PreparedPhoto): PhotoDraft {
  const length: NailLength = 'medium';
  const frames = startingFrames({ photo, length });
  return {
    id,
    photo,
    search: 'open',
    frames,
    selectedFrameId: frames[0]?.id ?? '',
    addedFrames: 0,
    shape: 'almond',
    length,
    detail: 'balanced',
    ...NOT_ANALYSED,
    title: DEFAULT_TITLE,
  };
}

/**
 * Changes what is read from the photo, so colours found before no longer apply. After a failed
 * search it also means that the user has taken over, and searching again would undo their work.
 */
function changeMarking(draft: PhotoDraft, changes: Partial<PhotoDraft>): PhotoDraft {
  const search = draft.search === 'failed' ? 'closed' : draft.search;
  return { ...draft, search, ...changes, ...NOT_ANALYSED, savedSetId: undefined };
}

/** The length that most of the frames are closest to. */
function typicalLength(frames: readonly NailFrame[]): NailLength {
  const aspects = frames.map(({ aspect }) => aspect).sort((a, b) => a - b);
  const typical = aspects[Math.floor(aspects.length / 2)] ?? NAIL_ASPECT.medium;
  const distance = (length: NailLength) => Math.abs(NAIL_ASPECT[length] - typical);
  return NAIL_LENGTHS.reduce((best, length) => (distance(length) < distance(best) ? length : best));
}

/** Replaces the starting frames. A late answer never replaces what the user did meanwhile. */
function placeFound(draft: PhotoDraft, found: FoundNails): PhotoDraft {
  const frames = found.frames.map(limitFrame);
  const [first] = frames;
  if (!first || draft.search !== 'open') return draft;
  return changeMarking(draft, {
    search: 'found',
    frames,
    selectedFrameId: first.id,
    shape: found.shape,
    length: typicalLength(frames),
  });
}

/** Gives a frame a finger. The frame that had it takes the other finger in exchange. */
function chooseFinger(draft: PhotoDraft, frameId: string, finger: Finger): PhotoDraft {
  const previous = draft.frames.find(({ id }) => id === frameId)?.finger;
  if (!previous || previous === finger) return draft;
  return changeMarking(draft, {
    frames: draft.frames.map((frame) => {
      if (frame.id === frameId) return { ...frame, finger };
      return frame.finger === finger ? { ...frame, finger: previous } : frame;
    }),
  });
}

/** Hands the fingers out the other way round, from left to right in the photo. */
function reverseFingers(draft: PhotoDraft): PhotoDraft {
  const ordered = [...draft.frames].sort((a, b) => a.center.x - b.center.x);
  const fingers = new Map(
    ordered.map(({ id }, index) => [id, ordered[ordered.length - 1 - index]?.finger]),
  );
  return changeMarking(draft, {
    frames: draft.frames.map((frame) => ({
      ...frame,
      finger: fingers.get(frame.id) ?? frame.finger,
    })),
  });
}

function addFrame(draft: PhotoDraft): PhotoDraft {
  const { photo, length } = draft;
  const addedFrames = draft.addedFrames + 1;
  const frame = extraFrame(draft.frames, { id: `added-${addedFrames}`, photo, length });
  if (!frame) return draft;
  return changeMarking(draft, {
    frames: [...draft.frames, frame],
    selectedFrameId: frame.id,
    addedFrames,
  });
}

function removeFrame(draft: PhotoDraft, frameId: string): PhotoDraft {
  const frames = draft.frames.filter(({ id }) => id !== frameId);
  const [first] = frames;
  if (!first || frames.length === draft.frames.length) return draft;
  const selectedFrameId = draft.selectedFrameId === frameId ? first.id : draft.selectedFrameId;
  return changeMarking(draft, { frames, selectedFrameId });
}

/** Scales the frames instead of resetting them, so lengths set by hand keep their differences. */
function chooseLength(draft: PhotoDraft, length: NailLength): PhotoDraft {
  if (length === draft.length) return draft;
  const height = NAIL_ASPECT[length] / NAIL_ASPECT[draft.length];
  return changeMarking(draft, {
    length,
    frames: draft.frames.map((frame) => scaleFrame(frame, { height })),
  });
}

function changeDraft(
  draft: PhotoDraft,
  action: Exclude<PhotoDraftAction, { type: 'photoChosen' }>,
): PhotoDraft {
  switch (action.type) {
    case 'nailsFound':
      return placeFound(draft, action.found);
    case 'searchChanged':
      return { ...draft, search: action.search };
    case 'frameSelected':
      return { ...draft, selectedFrameId: action.frameId };
    case 'frameChanged':
      return changeMarking(draft, {
        frames: draft.frames.map((frame) => (frame.id === action.frame.id ? action.frame : frame)),
      });
    case 'frameAdded':
      return addFrame(draft);
    case 'frameRemoved':
      return removeFrame(draft, action.frameId);
    case 'fingerChosen':
      return chooseFinger(draft, action.frameId, action.finger);
    case 'fingersReversed':
      return reverseFingers(draft);
    case 'shapeChosen':
      return action.shape === draft.shape ? draft : changeMarking(draft, { shape: action.shape });
    case 'lengthChosen':
      return chooseLength(draft, action.length);
    case 'detailChosen':
      return action.detail === draft.detail
        ? draft
        : changeMarking(draft, { detail: action.detail });
    case 'levelChosen':
      return action.level === draft.level
        ? draft
        : { ...draft, level: action.level, savedSetId: undefined };
    case 'analysisRestarted':
      return changeMarking(draft, {});
    case 'analysed':
      return withVersions(draft, [action.analysis]);
    case 'coloursChanged':
      return withVersions(draft, [...currentVersions(draft), action.analysis]);
    case 'colourChangeUndone':
      return currentVersions(draft).length > 1
        ? withVersions(draft, currentVersions(draft).slice(0, -1))
        : draft;
    case 'titleChanged':
      return { ...draft, title: action.title, savedSetId: undefined };
    case 'saved':
      return { ...draft, savedSetId: action.setId };
  }
}

/** Undefined until a photo is chosen. A new photo replaces the whole draft. */
export function photoDraftReducer(
  draft: PhotoDraft | undefined,
  action: PhotoDraftAction,
): PhotoDraft | undefined {
  if (action.type === 'photoChosen') return startDraft(action.id, action.photo);
  return draft && changeDraft(draft, action);
}
