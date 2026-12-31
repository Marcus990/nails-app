/**
 * Nail space: x runs 0 (left) to 1 (right). y runs 0 (free edge / tip) to 1 (cuticle).
 * Sizes such as radius, width and length are measured in nail widths, so circles stay circular.
 */
export type Point = { x: number; y: number };

export const NAIL_SHAPES = ['square', 'squoval', 'round', 'almond', 'coffin', 'stiletto'] as const;
export type NailShape = (typeof NAIL_SHAPES)[number];

export const NAIL_LENGTHS = ['short', 'medium', 'long'] as const;
export type NailLength = (typeof NAIL_LENGTHS)[number];

export const FINGERS = ['thumb', 'index', 'middle', 'ring', 'pinky'] as const;
export type Finger = (typeof FINGERS)[number];

export type PolishSystem = 'gel' | 'regular';
export type Difficulty = 'easy' | 'medium' | 'advanced';
export type Theme = 'sweet' | 'dark' | 'retro' | 'nature' | 'winter' | 'party';

export type Swatch = { id: string; name: string; hex: string };

export type Mark =
  | { kind: 'fill' }
  | { kind: 'french'; depth: number; style: 'smile' | 'v' | 'side' }
  | { kind: 'dots'; centers: Point[]; radius: number }
  | { kind: 'stroke'; points: Point[]; width: number }
  | { kind: 'flower'; center: Point; radius: number; petals: number }
  | { kind: 'heart'; center: Point; radius: number }
  | { kind: 'star'; center: Point; radius: number; points: 4 | 5 }
  | { kind: 'bow'; center: Point; radius: number }
  | { kind: 'leaf'; base: Point; length: number; angle: number }
  | { kind: 'checks'; columns: number }
  | { kind: 'bands'; direction: 'horizontal' | 'vertical'; count: number; width: number }
  | { kind: 'blob'; points: Point[] }
  /** Closed loops traced from a photo, filled with the even-odd rule. */
  | { kind: 'contour'; loops: Point[][] };

/** Fades a layer out: from the tip, from the cuticle, or outwards from the centre. */
export type Fade = { from: 'tip' | 'cuticle' | 'center'; extent: number };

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

export type Step = {
  id: string;
  title: string;
  instruction: string;
  tip?: string;
  tool: Tool;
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
