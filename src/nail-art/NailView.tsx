import { memo } from 'react';

import { nailSize } from './geometry';
import { NailCanvas } from './NailCanvas';
import { NailScene, type NailSceneProps } from './NailScene';

export type NailViewProps = NailSceneProps & {
  /** Describes the nail to screen readers. Leave it out only when nearby text already does. */
  accessibilityLabel?: string;
};

/** One nail, exactly `width` points wide, tip at the top. */
export const NailView = memo(function NailView({ accessibilityLabel, ...scene }: NailViewProps) {
  return (
    <NailCanvas size={nailSize(scene.length, scene.width)} accessibilityLabel={accessibilityLabel}>
      <NailScene {...scene} />
    </NailCanvas>
  );
});
