import type { Fade, Finger, Mark, Point } from '@/domain/types';

import type { DrawnPaint } from './nailDrawing';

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

/**
 * How a region is painted; each maps to a tool and wording in `techniques.ts`. In the order to use
 * them within a step: from large to small, and dots last, as they are thick and smudge easily.
 */
export const TECHNIQUES = [
  'base',
  'fade',
  'french-tip',
  'large-area',
  'lines',
  'details',
  'dots',
] as const;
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

/** A nail of a drawing. Never mutated. */
export type PaintedNail = {
  frameId: string;
  finger: Finger;
  gridWidth: number;
  /** 1 for each cell that lies on the nail. */
  mask: Uint8Array;
  /** Index into `PhotoAnalysis.colors`, like every label. */
  base: number;
  /** Later ones are painted on top. */
  shapes: ({ label: number } & DrawnPaint)[];
};

/** One colour painted with one technique on one nail. */
export type PaintedRegion = {
  frameId: string;
  finger: Finger;
  swatchId: string;
  technique: Technique;
  mark: Mark;
  fade?: Fade;
  /** Separate shapes to paint. */
  pieceCount: number;
};

/** Everything to paint before the next wait: all base coats, or shapes in one colour. */
export type PaintingStep = { id: string; regions: PaintedRegion[] };

type AnalysisResult = {
  /** Every colour found, including ones removed since. Labels are indexes into this list. */
  colors: Omit<PaletteColor, 'share'>[];
  /** Colours in use, largest share first. */
  palette: PaletteColor[];
  /** In painting order. */
  steps: PaintingStep[];
};

/** Worked out from the colours in the photo. */
export type TracedAnalysis = AnalysisResult & { source: 'traced'; nails: AnalyzedNail[] };
/** Worked out from a `NailDrawing`. */
export type DrawnAnalysis = AnalysisResult & { source: 'drawn'; nails: PaintedNail[] };
export type PhotoAnalysis = TracedAnalysis | DrawnAnalysis;
