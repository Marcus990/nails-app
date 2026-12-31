import type { Size } from '@/nail-art';

/** The size of Instagram stories and TikTok pictures, in pixels. */
export const SHARE_IMAGE_SIZE: Size = { width: 1080, height: 1920 };

/** Both apps cover the top and bottom of a picture with their own controls. */
const SAFE_TOP = 230;
const SAFE_BOTTOM = 270;
const MARGIN = 84;
const SECTION_GAP = 72;

const SWATCH_COLUMNS = 2;
const COLUMN_GAP = 40;
const SWATCH_ROW_HEIGHT = 78;
const SWATCH_RADIUS = 26;
const SWATCH_NAME_GAP = 22;

export const CONTENT_WIDTH = SHARE_IMAGE_SIZE.width - MARGIN * 2;
const COLUMN_WIDTH = (CONTENT_WIDTH - COLUMN_GAP * (SWATCH_COLUMNS - 1)) / SWATCH_COLUMNS;
export const SWATCH_NAME_WIDTH = COLUMN_WIDTH - SWATCH_RADIUS * 2 - SWATCH_NAME_GAP;

type Place = { x: number; y: number };

export type ShareImageLayout = {
  title: Place;
  nails: Place & Size;
  /** The centre of each dot, and the left edge and middle of the name beside it. */
  swatches: { dot: Place; name: Place }[];
  swatchRadius: number;
  /** Left edge and bottom of the wordmark. */
  wordmark: Place;
};

type ShareImageContents = { titleHeight: number; swatchCount: number; wordmarkHeight: number };

/** Title at the top, colours and wordmark at the bottom, and all space in between for the nails. */
export function shareImageLayout({
  titleHeight,
  swatchCount,
  wordmarkHeight,
}: ShareImageContents): ShareImageLayout {
  const wordmarkBottom = SHARE_IMAGE_SIZE.height - SAFE_BOTTOM;
  const swatchesBottom = wordmarkBottom - wordmarkHeight - SECTION_GAP;
  const swatchesTop = swatchesBottom - Math.ceil(swatchCount / SWATCH_COLUMNS) * SWATCH_ROW_HEIGHT;
  const nailsTop = SAFE_TOP + titleHeight + SECTION_GAP;

  return {
    title: { x: MARGIN, y: SAFE_TOP },
    nails: {
      x: MARGIN,
      y: nailsTop,
      width: CONTENT_WIDTH,
      height: swatchesTop - SECTION_GAP - nailsTop,
    },
    swatches: Array.from({ length: swatchCount }, (_, index) => {
      const x = MARGIN + (index % SWATCH_COLUMNS) * (COLUMN_WIDTH + COLUMN_GAP);
      const row = Math.floor(index / SWATCH_COLUMNS);
      const y = swatchesTop + (row + 0.5) * SWATCH_ROW_HEIGHT;
      return {
        dot: { x: x + SWATCH_RADIUS, y },
        name: { x: x + SWATCH_RADIUS * 2 + SWATCH_NAME_GAP, y },
      };
    }),
    swatchRadius: SWATCH_RADIUS,
    wordmark: { x: MARGIN, y: wordmarkBottom },
  };
}
