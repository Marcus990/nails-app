import type { Finger, Mark, Point } from '@/domain/types';

/** Row-major RGBA pixels, four bytes each, in sRGB. */
export type PixelImage = { width: number; height: number; data: Uint8Array };

/** Where one nail sits in the photo. */
export type NailFrame = {
  id: string;
  finger: Finger;
  /** Middle of the nail, as fractions of the image width and height. */
  center: Point;
  /** Fraction of the image width. */
  width: number;
  /** Nail height divided by nail width. */
  aspect: number;
  /** Clockwise on screen, in radians. At 0 the tip points up. */
  rotation: number;
};

export const DETAILS = ['simple', 'balanced', 'detailed'] as const;
export type Detail = (typeof DETAILS)[number];

/** CIELAB (D65): lightness 0-100, then the green-red and blue-yellow axes. */
export type Lab = readonly [lightness: number, a: number, b: number];

/** Whether a nail-space point lies on the nail. */
export type IsInside = (point: Point) => boolean;

/** How a region is painted; each maps to a tool and wording in `techniques.ts`. */
export const TECHNIQUES = ['base', 'french-tip', 'dots', 'lines', 'large-area', 'details'] as const;
export type Technique = (typeof TECHNIQUES)[number];

export type PaletteColor = {
  id: string;
  name: string;
  hex: string;
  lab: Lab;
  /** Share of all analysed nail surface showing this colour, 0-1. */
  share: number;
};

/** The nail as a straight grid of colours. Never mutated. */
export type AnalyzedNail = {
  frameId: string;
  finger: Finger;
  gridWidth: number;
  /** Per cell, an index into `PhotoAnalysis.colors`, or `UNKNOWN` outside the nail. */
  labels: Uint8Array;
};

/** One colour painted with one technique on one nail. */
export type PaintedRegion = {
  frameId: string;
  finger: Finger;
  mark: Extract<Mark, { kind: 'fill' | 'contour' }>;
  /** Separate shapes to paint. */
  pieceCount: number;
};

export type PaintingStep = {
  id: string;
  swatchId: string;
  technique: Technique;
  regions: PaintedRegion[];
};

export type PhotoAnalysis = {
  /** Every colour found, including ones removed since. Labels are indexes into this list. */
  colors: Omit<PaletteColor, 'share'>[];
  /** Colours in use, largest share first. */
  palette: PaletteColor[];
  nails: AnalyzedNail[];
  /** In painting order. */
  steps: PaintingStep[];
};
