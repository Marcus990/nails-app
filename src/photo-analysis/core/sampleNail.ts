import { rgbToLab } from './color';
import { PhotoAnalysisError } from './errors';
import type { IsInside, Lab, NailFrame, PixelImage } from './types';

/** Cells across each nail. A 0.4 mm line on a 12 mm nail is about three cells. */
export const GRID_WIDTH = 96;
/** Skin and shadow blur into the polish along the edge, so colours there are not trusted. */
const RIM = 0.03;
/** Share of a nail that may fall outside the photo. Users often crop tightly. */
const MAX_SHARE_OUTSIDE = 0.1;
/** Limits the samples averaged per cell, per axis, when the photo is finer than the grid. */
const MAX_SUBSAMPLES = 4;
const CHANNELS = 4;

export type SampledNail = {
  frame: NailFrame;
  width: number;
  height: number;
  /** Three Lab values per cell. */
  lab: Float32Array;
  /** 1 where the cell lies on the nail. */
  mask: Uint8Array;
  /** 1 where the colour can be relied on. Always 0 outside the mask. */
  trusted: Uint8Array;
};

/** The colour of one cell. */
export function labAt({ lab }: Pick<SampledNail, 'lab'>, cell: number): Lab {
  return [lab[cell * 3] ?? 0, lab[cell * 3 + 1] ?? 0, lab[cell * 3 + 2] ?? 0];
}

/** Averages 0-255 RGB into `target`; false when the point is outside the photo. */
function readBilinear(image: PixelImage, x: number, y: number, target: Float64Array): boolean {
  if (x < 0 || y < 0 || x >= image.width || y >= image.height) return false;
  // Pixel centres sit at half coordinates. This runs for every sample, so it avoids calls.
  const left = x < 0.5 ? 0 : x - 0.5;
  const top = y < 0.5 ? 0 : y - 0.5;
  const column = Math.floor(left);
  const row = Math.floor(top);
  const nextColumn = column + 1 < image.width ? column + 1 : column;
  const nextRow = row + 1 < image.height ? row + 1 : row;
  const weightX = left - column;
  const weightY = top - row;
  const topLeft = (row * image.width + column) * CHANNELS;
  const topRight = (row * image.width + nextColumn) * CHANNELS;
  const bottomLeft = (nextRow * image.width + column) * CHANNELS;
  const bottomRight = (nextRow * image.width + nextColumn) * CHANNELS;
  for (let channel = 0; channel < 3; channel++) {
    const upper =
      (image.data[topLeft + channel] ?? 0) * (1 - weightX) +
      (image.data[topRight + channel] ?? 0) * weightX;
    const lower =
      (image.data[bottomLeft + channel] ?? 0) * (1 - weightX) +
      (image.data[bottomRight + channel] ?? 0) * weightX;
    target[channel] = (target[channel] ?? 0) + upper * (1 - weightY) + lower * weightY;
  }
  return true;
}

/**
 * 3 x 3 median per channel: removes sensor noise without blurring edges. The outermost cells stay
 * as they are; they lie in the rim, which is not trusted anyway.
 */
function medianSmooth(values: Float32Array, mask: Uint8Array, width: number): Float32Array {
  const result = values.slice();
  const height = mask.length / width;
  const offsets = [-width - 1, -width, -width + 1, -1, 0, 1, width - 1, width, width + 1];
  const middle = (offsets.length - 1) / 2;
  const window = new Float32Array(offsets.length);
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const cell = y * width + x;
      if (mask[cell] !== 1) continue;
      for (let channel = 0; channel < 3; channel++) {
        for (let index = 0; index < offsets.length; index++) {
          const value = values[(cell + (offsets[index] ?? 0)) * 3 + channel] ?? 0;
          // Insertion sort: the quickest way to order nine values.
          let slot = index;
          while (slot > 0 && (window[slot - 1] ?? 0) > value) {
            window[slot] = window[slot - 1] ?? 0;
            slot--;
          }
          window[slot] = value;
        }
        result[cell * 3 + channel] = window[middle] ?? 0;
      }
    }
  }
  return result;
}

/** Reads the photo at a cell of the straightened nail. Nothing outside the photo has a colour. */
export type ReadCell = (column: number, row: number) => Lab | undefined;

/** Rows of the grid for a nail. */
export const heightOf = (frame: NailFrame) => Math.max(1, Math.round(GRID_WIDTH * frame.aspect));

/** Straightens the photo around one nail, tip at the top. Cells may also lie beside the nail. */
export function createCellReader(image: PixelImage, frame: NailFrame): ReadCell {
  const cellSize = (frame.width * image.width) / GRID_WIDTH;
  const subsamples = Math.min(MAX_SUBSAMPLES, Math.max(1, Math.round(cellSize)));
  const cos = Math.cos(frame.rotation) * cellSize;
  const sin = Math.sin(frame.rotation) * cellSize;
  const centerX = frame.center.x * image.width;
  const centerY = frame.center.y * image.height;
  const height = heightOf(frame);
  const sum = new Float64Array(3);

  return (column, row) => {
    sum.fill(0);
    let hits = 0;
    for (let down = 0; down < subsamples; down++) {
      const localY = row + (down + 0.5) / subsamples - height / 2;
      for (let across = 0; across < subsamples; across++) {
        const localX = column + (across + 0.5) / subsamples - GRID_WIDTH / 2;
        const x = centerX + localX * cos - localY * sin;
        const y = centerY + localX * sin + localY * cos;
        if (readBilinear(image, x, y, sum)) hits++;
      }
    }
    if (hits === 0) return undefined;
    return rgbToLab((sum[0] ?? 0) / hits, (sum[1] ?? 0) / hits, (sum[2] ?? 0) / hits);
  };
}

/** Straightens one nail out of the photo into a grid with the tip at the top. */
export function sampleNail(image: PixelImage, frame: NailFrame, isInside: IsInside): SampledNail {
  const width = GRID_WIDTH;
  const height = heightOf(frame);
  const readCell = createCellReader(image, frame);

  const lab = new Float32Array(width * height * 3);
  const mask = new Uint8Array(width * height);
  const trusted = new Uint8Array(width * height);
  let insideCount = 0;
  let missingCount = 0;

  /** The rim is measured by asking whether points a little further out are still on the nail. */
  const isInRim = (x: number, y: number) =>
    !isInside({ x: x - RIM, y }) ||
    !isInside({ x: x + RIM, y }) ||
    !isInside({ x, y: y - RIM / frame.aspect }) ||
    !isInside({ x, y: y + RIM / frame.aspect });

  for (let row = 0; row < height; row++) {
    for (let column = 0; column < width; column++) {
      const nailX = (column + 0.5) / width;
      const nailY = (row + 0.5) / height;
      if (!isInside({ x: nailX, y: nailY })) continue;
      const cell = row * width + column;
      mask[cell] = 1;
      insideCount++;

      const color = readCell(column, row);
      if (!color) {
        missingCount++;
        continue;
      }
      lab.set(color, cell * 3);
      if (!isInRim(nailX, nailY)) trusted[cell] = 1;
    }
  }

  if (insideCount === 0) throw new PhotoAnalysisError('invalid-frame');
  if (missingCount > insideCount * MAX_SHARE_OUTSIDE)
    throw new PhotoAnalysisError('frame-outside-image');
  return { frame, width, height, lab: medianSmooth(lab, mask, width), mask, trusted };
}
