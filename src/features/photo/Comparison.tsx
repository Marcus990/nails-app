import { useImage } from '@shopify/react-native-skia';
import type { ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { AppText, useContentWidth } from '@/components';
import { fingerNames } from '@/domain/fingers';
import { FINGERS, type Guide, type Layer } from '@/domain/types';
import { nailAspect, NailView } from '@/nail-art';
import type { NailFrame } from '@/photo-analysis';
import { spacing, useTheme } from '@/theme';

import type { PhotoDraft } from './photoDraft';
import { PhotoNail } from './PhotoNail';

type ComparisonProps = {
  draft: Pick<PhotoDraft, 'photo' | 'frames'>;
  /** Nails without layers are shown bare. */
  guide: Pick<Guide, 'shape' | 'length' | 'swatches' | 'nails'>;
};

/** Of the window for each row, so that both rows leave room for the controls below. */
const MAX_NAIL_HEIGHT = 0.16;

/** Always the same list, so that nails that did not change are not drawn again. */
const NO_LAYERS: Layer[] = [];

/** Every nail from the photo with its drawing right below it. */
export function Comparison({ draft: { photo, frames }, guide }: ComparisonProps) {
  const colors = useTheme();
  const contentWidth = useContentWidth();
  const { height: windowHeight } = useWindowDimensions();
  const image = useImage(photo.uri);
  const { shape, length, swatches } = guide;

  const width = Math.floor(
    Math.min(
      (contentWidth - spacing.sm * (FINGERS.length - 1)) / FINGERS.length,
      (windowHeight * MAX_NAIL_HEIGHT) / nailAspect(length),
    ),
  );
  const ordered = FINGERS.flatMap((finger) => frames.filter((frame) => frame.finger === finger));
  const row = (draw: (frame: NailFrame) => ReactNode) => (
    <View style={styles.row}>
      {ordered.map((frame) => (
        <View key={frame.id}>{draw(frame)}</View>
      ))}
    </View>
  );

  return (
    <View style={styles.comparison}>
      <AppText variant="label">Photo</AppText>
      {row((frame) => (
        <PhotoNail
          image={image}
          photo={photo}
          frame={frame}
          shape={shape}
          length={length}
          width={width}
          accessibilityLabel={`${fingerNames[frame.finger]} nail in the photo`}
        />
      ))}
      <AppText variant="label">Drawing</AppText>
      {row(({ finger }) => {
        const layers = guide.nails.find((nail) => nail.finger === finger)?.layers;
        return (
          <NailView
            shape={shape}
            length={length}
            swatches={swatches}
            layers={layers ?? NO_LAYERS}
            width={width}
            outlineColor={colors.text}
            accessibilityLabel={`${fingerNames[finger]} nail ${layers ? 'as drawn' : 'not drawn yet'}`}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  comparison: { gap: spacing.xs },
  row: { flexDirection: 'row', justifyContent: 'center', gap: spacing.sm },
});
