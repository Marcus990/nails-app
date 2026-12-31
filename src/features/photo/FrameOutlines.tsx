import { Group, Path } from '@shopify/react-native-skia';
import { StyleSheet, View } from 'react-native';

import type { NailShape } from '@/domain/types';
import { NailCanvas, nailOutlinePath } from '@/nail-art';
import type { NailFrame } from '@/photo-analysis';

import { frameOnStage, type Stage } from './frameGeometry';

type FrameOutlinesProps = {
  frames: readonly NailFrame[];
  selectedFrameId: string;
  shape: NailShape;
  stage: Stage;
};

/** A light line on a dark one stays visible on any polish or skin, in light and dark mode. */
const LINE = '#FFFFFF';
const LINE_EDGE = '#1F1330';
const lineWidths = { selected: 2.5, other: 1.25 };
const EDGE_WIDTH = 2;

/** The outline of every frame, drawn over the photo. */
export function FrameOutlines(props: FrameOutlinesProps) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <NailCanvas size={props.stage.size}>
        <FrameOutlinesScene {...props} />
      </NailCanvas>
    </View>
  );
}

/** The same outlines as Skia elements, to draw inside a `NailCanvas`. */
export function FrameOutlinesScene({ frames, selectedFrameId, shape, stage }: FrameOutlinesProps) {
  return frames.map((frame) => {
    const { center, width, height, rotation } = frameOnStage(frame, stage);
    const path = nailOutlinePath(shape, { width, height });
    const lineWidth = lineWidths[frame.id === selectedFrameId ? 'selected' : 'other'];
    return (
      <Group
        key={frame.id}
        transform={[
          { translateX: center.x },
          { translateY: center.y },
          { rotate: rotation },
          { translateX: -width / 2 },
          { translateY: -height / 2 },
        ]}
      >
        <Path path={path} style="stroke" strokeWidth={lineWidth + EDGE_WIDTH} color={LINE_EDGE} />
        <Path path={path} style="stroke" strokeWidth={lineWidth} color={LINE} />
      </Group>
    );
  });
}
