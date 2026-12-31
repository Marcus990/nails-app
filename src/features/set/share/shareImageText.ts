import {
  FontWeight,
  type Skia,
  type SkParagraph,
  type SkTypefaceFontProvider,
} from '@shopify/react-native-skia';

import type { Guide } from '@/domain/types';
import { lightColors } from '@/theme';

import { SHARE_FONT_FAMILY } from './shareFonts';
import { CONTENT_WIDTH, SWATCH_NAME_WIDTH } from './shareImageLayout';

const WORDMARK = 'Coat by Coat';
/** More colours than this would take the space of the nails, so the last place counts the rest. */
export const MAX_SHARED_COLOURS = 8;

type TextStyle = {
  size: number;
  lineHeight: number;
  weight: FontWeight;
  color: string;
  letterSpacing?: number;
  maxLines?: number;
  width: number;
};

/** Long titles try each smaller size in turn before they are shortened. */
const TITLE_SIZES = [104, 86, 70] as const;

const styles = {
  title: {
    size: TITLE_SIZES[0],
    lineHeight: 1.05,
    weight: FontWeight.ExtraBold,
    color: lightColors.text,
    letterSpacing: -2,
    maxLines: 2,
    width: CONTENT_WIDTH,
  },
  swatch: {
    size: 38,
    lineHeight: 1.2,
    weight: FontWeight.SemiBold,
    color: lightColors.text,
    maxLines: 1,
    width: SWATCH_NAME_WIDTH,
  },
  wordmark: {
    size: 34,
    lineHeight: 1.2,
    weight: FontWeight.SemiBold,
    color: lightColors.textMuted,
    maxLines: 1,
    width: CONTENT_WIDTH,
  },
} satisfies Record<string, TextStyle>;

export type ShareImageText = {
  title: SkParagraph;
  /** `hex` is missing for the line that counts the colours left out. */
  colours: { name: SkParagraph; hex?: string }[];
  wordmark: SkParagraph;
};

export type SkiaApi = Pick<typeof Skia, 'ParagraphBuilder' | 'Color'>;

function colourLines({ swatches }: Pick<Guide, 'swatches'>): { name: string; hex?: string }[] {
  if (swatches.length <= MAX_SHARED_COLOURS)
    return swatches.map(({ name, hex }) => ({ name, hex }));
  const shown = swatches.slice(0, MAX_SHARED_COLOURS - 1);
  return [...shown, { name: `and ${swatches.length - shown.length} more` }];
}

/**
 * Sets the text of the picture. Paragraphs wrap and shorten long names, and on a phone they borrow
 * its own fonts for letters and emoji that ours does not have.
 */
export function shareImageText(
  skia: SkiaApi,
  fonts: SkTypefaceFontProvider,
  guide: Pick<Guide, 'title' | 'swatches'>,
): ShareImageText {
  const paragraph = (text: string, style: TextStyle) => {
    const built = skia.ParagraphBuilder.Make(
      style.maxLines === undefined ? {} : { maxLines: style.maxLines, ellipsis: '…' },
      fonts,
    )
      .pushStyle({
        fontFamilies: [SHARE_FONT_FAMILY],
        fontSize: style.size,
        fontStyle: { weight: style.weight },
        heightMultiplier: style.lineHeight,
        letterSpacing: style.letterSpacing ?? 0,
        color: skia.Color(style.color),
      })
      .addText(text)
      .pop()
      .build();
    built.layout(style.width);
    return built;
  };

  const titleStyles = TITLE_SIZES.map((size) => ({ ...styles.title, size }));
  const fits = (style: TextStyle & { maxLines: number }) => {
    const unlimited = paragraph(guide.title, { ...style, maxLines: undefined });
    return unlimited.getHeight() < (style.maxLines + 0.5) * style.size * style.lineHeight;
  };
  const titleStyle = titleStyles.find(fits) ?? titleStyles[titleStyles.length - 1] ?? styles.title;

  return {
    title: paragraph(guide.title, titleStyle),
    colours: colourLines(guide).map(({ name, hex }) => ({
      name: paragraph(name, styles.swatch),
      hex,
    })),
    wordmark: paragraph(WORDMARK, styles.wordmark),
  };
}
