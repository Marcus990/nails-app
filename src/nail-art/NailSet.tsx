import { Canvas, Group } from '@shopify/react-native-skia';
import { memo, useMemo } from 'react';

import type { Guide } from '@/domain/types';

import { nailSetLayout } from './geometry';
import { imageAccessibility } from './imageAccessibility';
import { NailScene, type NailSceneProps } from './NailScene';

export type NailSetProps = Pick<
  NailSceneProps,
  'throughStepId' | 'highlightStepId' | 'mode' | 'outlineColor' | 'mirrored'
> & {
  guide: Pick<Guide, 'shape' | 'length' | 'swatches' | 'steps' | 'nails'>;
  /** Width of the whole row in points. Its height follows from the nails. */
  width: number;
  /** Describes the set to screen readers. Leave it out only when nearby text already does. */
  accessibilityLabel?: string;
};

/** The nails of a guide side by side, thumb first. One canvas draws them all. */
export const NailSet = memo(function NailSet({
  guide,
  width,
  accessibilityLabel,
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

  return (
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
});
