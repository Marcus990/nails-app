import {
  FRENCH_STYLES,
  FINGERS,
  FADE_ORIGINS,
  NAIL_LENGTHS,
  NAIL_SHAPES,
  type Difficulty,
  type Fade,
  type Guide,
  type GuideSource,
  type Layer,
  type Mark,
  type NailArt,
  type Point,
  type SavedSet,
  type Step,
  type Swatch,
  type Theme,
  type Tool,
} from '@/domain/types';
import { validateGuide } from '@/domain/validateGuide';

import {
  arrayOf,
  isBoolean,
  isNumber,
  isRecord,
  isString,
  membersOf,
  oneOf,
  optional,
  shapeOf,
  type Guard,
} from '@/domain/guards';

const isPoint = shapeOf<Point>({ x: isNumber, y: isNumber });

type MarkOf<Kind extends Mark['kind']> = Extract<Mark, { kind: Kind }>;

const markGuards: { [Kind in Mark['kind']]: Guard<MarkOf<Kind>> } = {
  fill: shapeOf<MarkOf<'fill'>>({ kind: oneOf(['fill']) }),
  french: shapeOf<MarkOf<'french'>>({
    kind: oneOf(['french']),
    depth: isNumber,
    style: oneOf(FRENCH_STYLES),
  }),
  dots: shapeOf<MarkOf<'dots'>>({
    kind: oneOf(['dots']),
    centers: arrayOf(isPoint),
    radius: isNumber,
  }),
  stroke: shapeOf<MarkOf<'stroke'>>({
    kind: oneOf(['stroke']),
    points: arrayOf(isPoint),
    width: isNumber,
    sharp: optional(isBoolean),
  }),
  flower: shapeOf<MarkOf<'flower'>>({
    kind: oneOf(['flower']),
    center: isPoint,
    radius: isNumber,
    petals: isNumber,
  }),
  heart: shapeOf<MarkOf<'heart'>>({ kind: oneOf(['heart']), center: isPoint, radius: isNumber }),
  star: shapeOf<MarkOf<'star'>>({
    kind: oneOf(['star']),
    center: isPoint,
    radius: isNumber,
    points: oneOf([4, 5]),
  }),
  bow: shapeOf<MarkOf<'bow'>>({ kind: oneOf(['bow']), center: isPoint, radius: isNumber }),
  leaf: shapeOf<MarkOf<'leaf'>>({
    kind: oneOf(['leaf']),
    base: isPoint,
    length: isNumber,
    angle: isNumber,
  }),
  checks: shapeOf<MarkOf<'checks'>>({ kind: oneOf(['checks']), columns: isNumber }),
  bands: shapeOf<MarkOf<'bands'>>({
    kind: oneOf(['bands']),
    direction: oneOf(['horizontal', 'vertical']),
    count: isNumber,
    width: isNumber,
  }),
  blob: shapeOf<MarkOf<'blob'>>({ kind: oneOf(['blob']), points: arrayOf(isPoint) }),
  contour: shapeOf<MarkOf<'contour'>>({
    kind: oneOf(['contour']),
    loops: arrayOf(arrayOf(isPoint)),
  }),
};

const markGuardList: Guard<Mark>[] = Object.values(markGuards);

const isMark: Guard<Mark> = (value): value is Mark =>
  isRecord(value) && markGuardList.some((guard) => guard(value));

const isFade = shapeOf<Fade>({ from: oneOf(FADE_ORIGINS), extent: isNumber });

const isLayer = shapeOf<Layer>({
  stepId: isString,
  swatchId: isString,
  mark: isMark,
  opacity: optional(isNumber),
  fade: optional(isFade),
});

const isNailArt = shapeOf<NailArt>({ finger: oneOf(FINGERS), layers: arrayOf(isLayer) });
const isSwatch = shapeOf<Swatch>({ id: isString, name: isString, hex: isString });

const tools = membersOf<Tool>({
  'polish-brush': true,
  'liner-brush': true,
  'detail-brush': true,
  'dotting-tool': true,
  sponge: true,
  'striping-tape': true,
});

const isStep = shapeOf<Step>({
  id: isString,
  title: isString,
  instruction: isString,
  tip: optional(isString),
  tools: arrayOf(oneOf(tools)),
  needsSetting: isBoolean,
});

const sources = membersOf<GuideSource>({ catalogue: true, photo: true });
const difficulties = membersOf<Difficulty>({ easy: true, medium: true, advanced: true });
const themes = membersOf<Theme>({
  sweet: true,
  dark: true,
  retro: true,
  nature: true,
  winter: true,
  party: true,
});

const hasGuideShape = shapeOf<Guide>({
  id: isString,
  title: isString,
  source: oneOf(sources),
  theme: optional(oneOf(themes)),
  difficulty: oneOf(difficulties),
  minutes: isNumber,
  shape: oneOf(NAIL_SHAPES),
  length: oneOf(NAIL_LENGTHS),
  swatches: arrayOf(isSwatch),
  steps: arrayOf(isStep),
  nails: arrayOf(isNailArt),
});

/** Whether a value has the shape of a guide and its parts refer to each other correctly. */
export const isGuide: Guard<Guide> = (value): value is Guide =>
  hasGuideShape(value) && validateGuide(value).length === 0;

const isTimestamp: Guard<string> = (value): value is string =>
  isString(value) && !Number.isNaN(Date.parse(value));

export const isSavedSet = shapeOf<SavedSet>({
  id: isString,
  guide: isGuide,
  completedStepIds: arrayOf(isString),
  createdAt: isTimestamp,
  updatedAt: isTimestamp,
});
