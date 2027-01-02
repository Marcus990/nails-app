import type { NailShape } from '@/domain/types';

import { checkFrames } from './checkFrames';
import { hexToLab } from './color';
import type { NailDrawing } from './nailDrawing';
import { createNailMask } from './nailMask';
import { assembleDrawing } from './planDrawing';
import { GRID_WIDTH, heightOf } from './sampleNail';
import type { DrawnAnalysis, NailFrame, PaintedNail } from './types';

export type AnalyzeDrawingInput = {
  drawing: NailDrawing;
  frames: readonly NailFrame[];
  shape: NailShape;
};

function maskOf(shape: NailShape, frame: NailFrame): Uint8Array {
  const isInside = createNailMask(shape, frame.aspect);
  const height = heightOf(frame);
  return Uint8Array.from({ length: GRID_WIDTH * height }, (_, cell) => {
    const x = ((cell % GRID_WIDTH) + 0.5) / GRID_WIDTH;
    const y = (Math.floor(cell / GRID_WIDTH) + 0.5) / height;
    return isInside({ x, y }) ? 1 : 0;
  });
}

const capitalise = (name: string) => name.charAt(0).toUpperCase() + name.slice(1);

/**
 * Turns a drawing of the framed nails into a shared palette and ordered painting steps. Undefined
 * when the drawing leaves out a framed nail. Nails without a frame are ignored.
 */
export function analyzeDrawing({
  drawing,
  frames,
  shape,
}: AnalyzeDrawingInput): DrawnAnalysis | undefined {
  checkFrames(frames);
  const labelOf = (name: string) => drawing.colors.findIndex((color) => color.name === name);
  const nails = frames.flatMap((frame): PaintedNail[] => {
    const drawn = drawing.nails.find(({ finger }) => finger === frame.finger);
    if (!drawn) return [];
    return [
      {
        frameId: frame.id,
        finger: frame.finger,
        gridWidth: GRID_WIDTH,
        mask: maskOf(shape, frame),
        base: labelOf(drawn.base),
        shapes: drawn.shapes.map(({ color, ...paint }) => ({ label: labelOf(color), ...paint })),
      },
    ];
  });
  if (nails.length < frames.length) return undefined;
  const colors = drawing.colors.map(({ name, hex }, index) => ({
    id: `color-${index + 1}`,
    name: capitalise(name.trim()),
    hex,
    lab: hexToLab(hex),
  }));
  return assembleDrawing(colors, nails);
}
