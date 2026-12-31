import { StyleSheet, View } from 'react-native';

import type { Guide } from '@/domain/types';
import { NailView } from '@/nail-art';
import { lightColors } from '@/theme';

import { hasLines, type TraceContent } from './traceContent';

export type TraceMode = 'outline' | 'color';

type LifeSizeNailProps = {
  guide: Pick<Guide, 'shape' | 'length' | 'swatches' | 'steps'>;
  content: TraceContent;
  stepId?: string;
  mode: TraceMode;
  mirrored: boolean;
  /** Life-size width in points. */
  width: number;
  accessibilityLabel: string;
};

/** Light enough to tell apart from the lines to trace, dark enough to line a sheet up with. */
const EARLIER_LINE_COLOR = '#C3BDD1';

/** The nail to trace. Its lines use the light theme, as it is always drawn on white. */
export function LifeSizeNail({
  guide: { shape, length, swatches, steps },
  content: { allLayers, layers, earlierLayers },
  stepId,
  mode,
  mirrored,
  width,
  accessibilityLabel,
}: LifeSizeNailProps) {
  const nail = { shape, length, swatches, mirrored, width };

  if (mode === 'color')
    return (
      <NailView
        {...nail}
        layers={allLayers}
        throughStepId={stepId}
        stepIds={steps.map(({ id }) => id)}
        highlightStepId={stepId}
        highlightColor={lightColors.text}
        accessibilityLabel={accessibilityLabel}
      />
    );

  return (
    <View>
      {hasLines(earlierLayers) && (
        <View style={styles.earlier}>
          <NailView
            {...nail}
            layers={earlierLayers}
            mode="outline"
            outlineColor={EARLIER_LINE_COLOR}
          />
        </View>
      )}
      <NailView
        {...nail}
        layers={layers}
        mode="outline"
        outlineColor={lightColors.text}
        accessibilityLabel={accessibilityLabel}
      />
    </View>
  );
}

const styles = StyleSheet.create({ earlier: { position: 'absolute', top: 0, left: 0 } });
