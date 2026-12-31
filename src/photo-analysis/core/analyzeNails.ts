import type { NailShape } from '@/domain/types';
import { cleanLabels, dropRareColors } from './cleanLabels';
import { labToHex } from './color';
import { nameColors } from './colorNames';
import { DETAIL_SETTINGS } from './detailSettings';
import { PhotoAnalysisError } from './errors';
import { distrustGlare } from './glare';
import { fillUnknown, maskLabels, UNKNOWN } from './grid';
import { createNailMask } from './nailMask';
import { findPalette, labelCells } from './palette';
import { assembleAnalysis } from './planSteps';
import { sampleNail } from './sampleNail';
import { typicalColor } from './typicalColor';
import type { Detail, IsInside, NailFrame, PhotoAnalysis, PixelImage } from './types';

const MAX_FRAMES = 5;
const BYTES_PER_PIXEL = 4;
/** A nail is never more than this many times longer than wide, or wider than long. */
const MAX_ASPECT = 6;

export type AnalyzeNailsInput = {
  image: PixelImage;
  frames: readonly NailFrame[];
  shape: NailShape;
  detail: Detail;
  /** Replaces the rough built-in outlines, for example with the ones the app draws. */
  createMask?: (shape: NailShape, aspect: number) => IsInside;
};

function isUsableFrame({ center, width, aspect, rotation }: NailFrame): boolean {
  return (
    [center.x, center.y, width, aspect, rotation].every(Number.isFinite) &&
    width > 0 &&
    aspect >= 1 / MAX_ASPECT &&
    aspect <= MAX_ASPECT
  );
}

function checkInput(image: PixelImage, frames: readonly NailFrame[]): void {
  const pixelCount = image.width * image.height;
  if (!(pixelCount > 0) || image.data.length !== pixelCount * BYTES_PER_PIXEL)
    throw new PhotoAnalysisError('invalid-image');
  if (frames.length === 0) throw new PhotoAnalysisError('no-frames');
  if (frames.length > MAX_FRAMES) throw new PhotoAnalysisError('too-many-frames');
  if (new Set(frames.map(({ finger }) => finger)).size < frames.length)
    throw new PhotoAnalysisError('repeated-finger');
  if (!frames.every(isUsableFrame)) throw new PhotoAnalysisError('invalid-frame');
}

/** Renumbers the labels in use from the most to the least common. */
function rankLabels(labels: Uint8Array[]): number[] {
  const counts = new Map<number, number>();
  labels.forEach((nail) =>
    nail.forEach((label) => {
      if (label !== UNKNOWN) counts.set(label, (counts.get(label) ?? 0) + 1);
    }),
  );
  return [...counts].sort((a, b) => b[1] - a[1] || a[0] - b[0]).map(([label]) => label);
}

/** Turns the framed nails of a photo into a shared palette and ordered painting steps. */
export function analyzeNails(input: AnalyzeNailsInput): PhotoAnalysis {
  const { image, frames, shape, detail, createMask = createNailMask } = input;
  checkInput(image, frames);
  const settings = DETAIL_SETTINGS[detail];
  const nails = frames.map((frame) =>
    distrustGlare(sampleNail(image, frame, createMask(shape, frame.aspect))),
  );
  const areas = nails.map(({ mask }) => mask.reduce((sum, inside) => sum + inside, 0));

  const found = findPalette(nails, settings);
  const cleaned = nails.map((nail, index) => {
    const labels = maskLabels(fillUnknown(labelCells(nail, found), nail.width), nail.mask);
    return cleanLabels(labels, nail.width, areas[index] ?? 0, found, settings);
  });
  const labels = dropRareColors(
    cleaned.map((nailLabels, index) => ({
      labels: nailLabels,
      width: nails[index]?.width ?? 1,
      area: areas[index] ?? 1,
    })),
    settings.minColorShare,
  );
  // Filling gaps also fills the cells around the nail, so the mask is applied again.
  const masked = labels.map((nailLabels, index) =>
    maskLabels(nailLabels, nails[index]?.mask ?? nailLabels),
  );

  const ranked = rankLabels(masked);
  const labs = ranked.map((label) => typicalColor(nails, masked, label));
  const names = nameColors(labs);
  const colors = labs.map((lab, index) => ({
    id: `color-${index + 1}`,
    name: names[index] ?? '',
    hex: labToHex(lab),
    lab,
  }));
  return assembleAnalysis(
    colors,
    nails.map(({ frame, width }, index) => ({
      frameId: frame.id,
      finger: frame.finger,
      gridWidth: width,
      labels: (masked[index] ?? new Uint8Array()).map((label) =>
        label === UNKNOWN ? UNKNOWN : ranked.indexOf(label),
      ),
    })),
  );
}
