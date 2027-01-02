/**
 * Nail space: x runs 0 (left) to 1 (right). y runs 0 (free edge / tip) to 1 (cuticle).
 * Sizes such as radius, width and length are measured in nail widths, so circles stay circular.
 */
export type Point = { x: number; y: number };

export const NAIL_SHAPES = ['square', 'squoval', 'round', 'almond', 'coffin', 'stiletto'] as const;
export type NailShape = (typeof NAIL_SHAPES)[number];

export const NAIL_LENGTHS = ['short', 'medium', 'long'] as const;
export type NailLength = (typeof NAIL_LENGTHS)[number];

/** Height of a nail in nail widths. */
export const NAIL_ASPECT: Record<NailLength, number> = { short: 1.35, medium: 1.75, long: 2.25 };

export const FINGERS = ['thumb', 'index', 'middle', 'ring', 'pinky'] as const;
export type Finger = (typeof FINGERS)[number];

export type PolishSystem = 'gel' | 'regular';
export type Difficulty = 'easy' | 'medium' | 'advanced';
export type Theme = 'sweet' | 'dark' | 'retro' | 'nature' | 'winter' | 'party';

export type Swatch = { id: string; name: string; hex: string };

/**
 * How the lower edge of a french tip runs, and where its depth is measured from the tip:
 * `smile` in the middle, with the side walls reaching a little further down; `v` at its point in
 * the middle, towards the cuticle; `side-left` and `side-right` on that side wall, the deepest part
 * of a diagonal sweep.
 */
export const FRENCH_STYLES = ['smile', 'v', 'side-left', 'side-right'] as const;
export type FrenchStyle = (typeof FRENCH_STYLES)[number];

export type Mark =
  | { kind: 'fill' }
  /** `depth` is in nail widths, like every size. */
  | { kind: 'french'; depth: number; style: FrenchStyle }
  | { kind: 'dots'; centers: Point[]; radius: number }
  /** Runs smoothly through its points, or turns a corner at each one when `sharp`. */
  | { kind: 'stroke'; points: Point[]; width: number; sharp?: boolean }
  | { kind: 'flower'; center: Point; radius: number; petals: number }
  | { kind: 'heart'; center: Point; radius: number }
  | { kind: 'star'; center: Point; radius: number; points: 4 | 5 }
  | { kind: 'bow'; center: Point; radius: number }
  /** `angle` is in degrees, clockwise, with 0 pointing to the tip. */
  | { kind: 'leaf'; base: Point; length: number; angle: number }
  | { kind: 'checks'; columns: number }
  | { kind: 'bands'; direction: 'horizontal' | 'vertical'; count: number; width: number }
  | { kind: 'blob'; points: Point[] }
  /** Closed loops filled with the even-odd rule, such as an area traced from a photo. */
  | { kind: 'contour'; loops: Point[][] };

export const FADE_ORIGINS = ['tip', 'cuticle', 'center'] as const;
/**
 * Fades a layer out: from the tip, from the cuticle, or outwards from the centre. The colour is gone
 * after `extent` nail widths.
 */
export type Fade = { from: (typeof FADE_ORIGINS)[number]; extent: number };

export type Layer = {
  stepId: string;
  swatchId: string;
  mark: Mark;
  opacity?: number;
  fade?: Fade;
};

/** Layers are listed in painting order, bottom coat first. */
export type NailArt = { finger: Finger; layers: Layer[] };

export type Tool =
  'polish-brush' | 'liner-brush' | 'detail-brush' | 'dotting-tool' | 'sponge' | 'striping-tape';

/**
 * `title`, `instruction` and `tip` refer to a colour by swatch id in braces, as in "Add the {cherry}
 * tips". Use `stepText` to turn them into words before showing or speaking them.
 */
export type Step = {
  id: string;
  title: string;
  instruction: string;
  tip?: string;
  /** At least one, in the order they are used. */
  tools: Tool[];
  /** Whether the coat must be cured (gel) or dried (regular polish) before the next step. */
  needsSetting: boolean;
};

export type GuideSource = 'catalogue' | 'photo';

export type Guide = {
  id: string;
  title: string;
  source: GuideSource;
  theme?: Theme;
  difficulty: Difficulty;
  minutes: number;
  shape: NailShape;
  length: NailLength;
  swatches: Swatch[];
  steps: Step[];
  /** One to five nails. Photo guides may cover fewer than five. */
  nails: NailArt[];
};

/** Nail widths in millimetres, measured flat across the widest part, not over the curve. */
export type NailSizes = Record<Finger, number>;

export type SavedSet = {
  id: string;
  guide: Guide;
  completedStepIds: string[];
  createdAt: string;
  updatedAt: string;
};

/**
 * Screen scale measured by the user. It holds only for a screen that is this many points wide: Display
 * Zoom and the other screen of a folding phone both change the width and the scale.
 */
export type ScreenCalibration = { pointsPerMm: number; screenWidthPoints: number };

export type Settings = {
  polishSystem: PolishSystem;
  nailSizes: NailSizes;
  /** Undefined until the user calibrates. */
  calibration?: ScreenCalibration;
};
