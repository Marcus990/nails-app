import { Circle, Fill, Group, Paragraph } from '@shopify/react-native-skia';

import type { Guide } from '@/domain/types';
import { fitNailSet, NailSetScene } from '@/nail-art';
import { lightColors } from '@/theme';

import { CONTENT_WIDTH, shareImageLayout, SWATCH_NAME_WIDTH } from './shareImageLayout';
import type { ShareImageText } from './shareImageText';

const SWATCH_RING_WIDTH = 2;

type ShareImageProps = { guide: Guide; text: ShareImageText };

/** The picture people share: the finished nails, large, with their name and colours. Always light. */
export function ShareImage({ guide, text }: ShareImageProps) {
  const layout = shareImageLayout({
    titleHeight: text.title.getHeight(),
    swatchCount: text.colours.length,
    wordmarkHeight: text.wordmark.getHeight(),
  });
  const nails = fitNailSet(
    guide.nails.map(({ finger }) => finger),
    guide.length,
    layout.nails,
  );

  return (
    <>
      <Fill color={lightColors.background} />
      <Paragraph paragraph={text.title} {...layout.title} width={CONTENT_WIDTH} />
      <Group transform={[{ translateX: layout.nails.x }, { translateY: layout.nails.y }]}>
        <NailSetScene guide={guide} layout={nails} />
      </Group>
      {layout.swatches.map(({ dot, name }, index) => {
        const colour = text.colours[index];
        if (!colour) return null;
        // Without a dot the text starts where the dot would have been.
        const x = colour.hex ? name.x : dot.x - layout.swatchRadius;
        return (
          <Group key={index}>
            {colour.hex && (
              <>
                <Circle cx={dot.x} cy={dot.y} r={layout.swatchRadius} color={colour.hex} />
                <Circle
                  cx={dot.x}
                  cy={dot.y}
                  r={layout.swatchRadius}
                  style="stroke"
                  strokeWidth={SWATCH_RING_WIDTH}
                  color={lightColors.border}
                />
              </>
            )}
            <Paragraph
              paragraph={colour.name}
              x={x}
              y={name.y - colour.name.getHeight() / 2}
              width={SWATCH_NAME_WIDTH}
            />
          </Group>
        );
      })}
      <Paragraph
        paragraph={text.wordmark}
        x={layout.wordmark.x}
        y={layout.wordmark.y - text.wordmark.getHeight()}
        width={CONTENT_WIDTH}
      />
    </>
  );
}
