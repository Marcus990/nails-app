import { Canvas } from '@shopify/react-native-skia';
import { memo, useMemo } from 'react';

import { nailSetLayout } from './geometry';
import { imageAccessibility } from './imageAccessibility';
import { NailSetScene, type NailSetSceneProps } from './NailSetScene';

export type NailSetProps = Omit<NailSetSceneProps, 'layout'> & {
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

  return (
    <Canvas style={{ width, height: layout.height }} {...imageAccessibility(accessibilityLabel)}>
      <NailSetScene {...scene} guide={guide} layout={layout} />
    </Canvas>
  );
});
