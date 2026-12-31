import { rgbToLab } from './color';
import { PhotoAnalysisError } from './errors';
import type { IsInside, NailFrame, PixelImage } from './types';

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

/** Averages 0-255 RGB into `target`; false when the point is outside the photo. */
function readBilinear(image: PixelImage, x: number, y: number, target: Float64Array): boolean {
  if (x < 0 || y < 0 || x > image.width || y > image.height) return false;
  // Pixel centres sit at half coordinates.
  const left = Math.min(image.width - 1, Math.max(0, x - 0.5));
  const top = Math.min(image.height - 1, Math.max(0, y - 0.5));
  const column = Math.floor(left);
  const row = Math.floor(top);
  const nextColumn = Math.min(image.width - 1, column + 1);
  const nextRow = Math.min(image.height - 1, row + 1);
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

const MEDIAN_WINDOW = 9;

/** 3 x 3 median per channel: removes sensor noise without blurring edges. */
function medianSmooth(values: Float32Array, width: number, height: number): Float32Array {
  const result = new Float32Array(values.length);
  const window = new Float32Array(MEDIAN_WINDOW);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      for (let channel = 0; channel < 3; channel++) {
        for (let index = 0; index < MEDIAN_WINDOW; index++) {
          const column = Math.min(width - 1, Math.max(0, x + (index % 3) - 1));
          const row = Math.min(height - 1, Math.max(0, y + Math.floor(index / 3) - 1));
          const value = values[(row * width + column) * 3 + channel] ?? 0;
          let slot = index;
          while (slot > 0 && (window[slot - 1] ?? 0) > value) {
            window[slot] = window[slot - 1] ?? 0;
            slot--;
          }
          window[slot] = value;
        }
        result[(y * width + x) * 3 + channel] = window[(MEDIAN_WINDOW - 1) / 2] ?? 0;
      }
    }
  }
  return result;
}

/** Straightens one nail out of the photo into a grid with the tip at the top. */
export function sampleNail(image: PixelImage, frame: NailFrame, isInside: IsInside): SampledNail {
  const width = GRID_WIDTH;
  const height = Math.max(1, Math.round(GRID_WIDTH * frame.aspect));
  const cellSize = (frame.width * image.width) / width;
  const subsamples = Math.min(MAX_SUBSAMPLES, Math.max(1, Math.round(cellSize)));
  const cos = Math.cos(frame.rotation) * cellSize;
  const sin = Math.sin(frame.rotation) * cellSize;
  const centerX = frame.center.x * image.width;
  const centerY = frame.center.y * image.height;

  const lab = new Float32Array(width * height * 3);
  const mask = new Uint8Array(width * height);
  const trusted = new Uint8Array(width * height);
  const sum = new Float64Array(3);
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

      sum.fill(0);
      let hits = 0;
      for (let sample = 0; sample < subsamples * subsamples; sample++) {
        const localX = column + ((sample % subsamples) + 0.5) / subsamples - width / 2;
        const localY = row + (Math.floor(sample / subsamples) + 0.5) / subsamples - height / 2;
        const x = centerX + localX * cos - localY * sin;
        const y = centerY + localX * sin + localY * cos;
        if (readBilinear(image, x, y, sum)) hits++;
      }
      if (hits === 0) {
        missingCount++;
        continue;
      }
      lab.set(rgbToLab((sum[0] ?? 0) / hits, (sum[1] ?? 0) / hits, (sum[2] ?? 0) / hits), cell * 3);
      if (!isInRim(nailX, nailY)) trusted[cell] = 1;
    }
  }

  if (insideCount === 0) throw new PhotoAnalysisError('invalid-frame');
  if (missingCount > insideCount * MAX_SHARE_OUTSIDE)
    throw new PhotoAnalysisError('frame-outside-image');
  return { frame, width, height, lab: medianSmooth(lab, width, height), mask, trusted };
}
