import { Canvas, Group } from '@shopify/react-native-skia';
import { memo, useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { Finger, Guide } from '@/domain/types';

import { nailSetLayout } from './geometry';
import { imageAccessibility } from './imageAccessibility';
import { NailScene, type NailSceneProps } from './NailScene';

export type NailButtons = {
  /** Says what pressing a nail does, such as "Enlarge the thumb nail". */
  label: (finger: Finger) => string;
  onPress: (finger: Finger) => void;
};

export type NailSetProps = Pick<
  NailSceneProps,
  'throughStepId' | 'highlightStepId' | 'highlightColor' | 'mode' | 'outlineColor' | 'mirrored'
> & {
  guide: Pick<Guide, 'shape' | 'length' | 'swatches' | 'steps' | 'nails'>;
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
  const { shape, length, swatches, steps, nails } = guide;
  const layout = useMemo(
    () =>
      nailSetLayout(
        nails.map(({ finger }) => finger),
        length,
        width,
      ),
    [nails, length, width],
  );
  const stepIds = useMemo(() => steps.map(({ id }) => id), [steps]);

  const drawing = (
    <Canvas style={{ width, height: layout.height }} {...imageAccessibility(accessibilityLabel)}>
      {layout.positions.map(({ finger, x, y, width: nailWidth }) => (
        <Group key={finger} transform={[{ translateX: x }, { translateY: y }]}>
          <NailScene
            {...scene}
            shape={shape}
            length={length}
            swatches={swatches}
            stepIds={stepIds}
            layers={nails.find((nail) => nail.finger === finger)?.layers ?? []}
            width={nailWidth}
          />
        </Group>
      ))}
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
