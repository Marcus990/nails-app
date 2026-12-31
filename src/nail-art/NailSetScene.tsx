import { Group } from '@shopify/react-native-skia';
import { useMemo } from 'react';

import type { Guide } from '@/domain/types';

import type { NailSetLayout } from './geometry';
import { NailScene, type NailSceneProps } from './NailScene';

export type NailSetSceneProps = Pick<
  NailSceneProps,
  'throughStepId' | 'highlightStepId' | 'highlightColor' | 'mode' | 'outlineColor' | 'mirrored'
> & {
  guide: Pick<Guide, 'shape' | 'length' | 'swatches' | 'steps' | 'nails'>;
  layout: NailSetLayout;
};

/** Skia elements for the nails of a guide. Draw it inside a `Canvas` or offscreen. */
export function NailSetScene({ guide, layout, ...scene }: NailSetSceneProps) {
  const { shape, length, swatches, steps, nails } = guide;
  const stepIds = useMemo(() => steps.map(({ id }) => id), [steps]);
  return layout.positions.map(({ finger, x, y, width }) => (
    <Group key={finger} transform={[{ translateX: x }, { translateY: y }]}>
      <NailScene
        {...scene}
        shape={shape}
        length={length}
        swatches={swatches}
        stepIds={stepIds}
        layers={nails.find((nail) => nail.finger === finger)?.layers ?? []}
        width={width}
      />
    </Group>
  ));
}
