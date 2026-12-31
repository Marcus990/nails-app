import { Canvas } from '@shopify/react-native-skia';
import { memo } from 'react';

import { nailSize } from './geometry';
import { imageAccessibility } from './imageAccessibility';
import { NailScene, type NailSceneProps } from './NailScene';

export type NailViewProps = NailSceneProps & {
  /** Describes the nail to screen readers. Leave it out only when nearby text already does. */
  accessibilityLabel?: string;
};

/** One nail, exactly `width` points wide, tip at the top. */
export const NailView = memo(function NailView({ accessibilityLabel, ...scene }: NailViewProps) {
  return (
    <Canvas style={nailSize(scene.length, scene.width)} {...imageAccessibility(accessibilityLabel)}>
      <NailScene {...scene} />
    </Canvas>
  );
});
