import { Canvas } from '@shopify/react-native-skia';
import { memo, useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { Finger } from '@/domain/types';

import { nailSetLayout } from './geometry';
import { imageAccessibility } from './imageAccessibility';
import { NailSetScene, type NailSetSceneProps } from './NailSetScene';

export type NailButtons = {
  /** Says what pressing a nail does, such as "Enlarge the thumb nail". */
  label: (finger: Finger) => string;
  onPress: (finger: Finger) => void;
};

export type NailSetProps = Omit<NailSetSceneProps, 'layout'> & {
  /** Width of the whole row in points. Its height follows from the nails. */
  width: number;
  /** Describes the set to screen readers. Leave it out only when nearby text already does. */
  accessibilityLabel?: string;
  /** Makes every nail a button. */
  nailButtons?: NailButtons;
};

/** The nails of a guide side by side, thumb first. One canvas draws them all. */
export const NailSet = memo(function NailSet({
  guide,
  width,
  accessibilityLabel,
  nailButtons,
  ...scene
}: NailSetProps) {
  const { length, nails } = guide;
  const layout = useMemo(
    () =>
      nailSetLayout(
        nails.map(({ finger }) => finger),
        length,
        width,
      ),
    [nails, length, width],
  );

  const drawing = (
    <Canvas style={{ width, height: layout.height }} {...imageAccessibility(accessibilityLabel)}>
      <NailSetScene {...scene} guide={guide} layout={layout} />
    </Canvas>
  );
  if (!nailButtons) return drawing;

  return (
    <View style={{ width, height: layout.height }}>
      {drawing}
      {layout.positions.map(({ finger, x, width: nailWidth }) => (
        <Pressable
          key={finger}
          accessibilityRole="button"
          accessibilityLabel={nailButtons.label(finger)}
          onPress={() => nailButtons.onPress(finger)}
          // Each button takes half the gap on both sides, so narrow nails are easier to hit.
          style={[
            styles.nailButton,
            { left: x - layout.gap / 2, width: nailWidth + layout.gap, height: layout.height },
          ]}
        />
      ))}
    </View>
  );
});

const styles = StyleSheet.create({ nailButton: { position: 'absolute', top: 0 } });
