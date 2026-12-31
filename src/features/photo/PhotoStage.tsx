import type { ReactNode } from 'react';
import { Image, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';

import { Icon, type IconName } from '@/components';
import { fingerNames } from '@/domain/fingers';
import type { NailShape } from '@/domain/types';
import type { NailFrame } from '@/photo-analysis';
import { lightColors, radius, touchTarget, useTheme } from '@/theme';

import {
  FRAME_HANDLES,
  frameOnStage,
  handlePosition,
  type DragTarget,
  type FrameHandle,
  type Stage,
} from './frameGeometry';
import { FrameOutlines } from './FrameOutlines';
import { useFrameDrag, type FrameDrag } from './useFrameDrag';

/** Finds the drag gestures in tests. */
export const dragTestId = (target: DragTarget, frameId: string) => `${target}-${frameId}`;

type PhotoStageProps = {
  photoUri: string;
  stage: Stage;
  frames: readonly NailFrame[];
  selectedFrameId: string;
  shape: NailShape;
  onSelect: (frameId: string) => void;
  onChange: (frame: NailFrame) => void;
};

const handleIcons: Record<FrameHandle, IconName> = {
  turn: 'turn',
  width: 'stretchAcross',
  length: 'stretchDown',
};

/** Points a finger moves before it drags, so that a tap does not nudge the frame. */
const DRAG_START = 2;
const KNOB_SIZE = 28;
const KNOB_ICON_SIZE = 15;

/** The photo with an outline for each nail, which can be dragged, resized and turned. */
export function PhotoStage({
  photoUri,
  stage: restingStage,
  frames,
  selectedFrameId,
  shape,
  onSelect,
  onChange,
}: PhotoStageProps) {
  const colors = useTheme();
  const { stage, ...drag } = useFrameDrag({ stage: restingStage, onChange });
  const { size, photo, scale, left, top } = stage;
  const selected = frames.find(({ id }) => id === selectedFrameId);
  // Drawn last, so that it can be grabbed where frames overlap.
  const ordered = [
    ...frames.filter((frame) => frame !== selected),
    ...(selected ? [selected] : []),
  ];

  return (
    <View style={[styles.stage, size, { backgroundColor: colors.surfaceStrong }]}>
      <Image
        source={{ uri: photoUri }}
        accessible
        accessibilityRole="image"
        accessibilityLabel="Your photo"
        style={[
          styles.placed,
          { left, top, width: photo.width * scale, height: photo.height * scale },
        ]}
      />
      <FrameOutlines
        frames={ordered}
        selectedFrameId={selectedFrameId}
        shape={shape}
        stage={stage}
      />
      {ordered.map((frame) => (
        <FrameBody
          key={frame.id}
          frame={frame}
          stage={stage}
          selected={frame === selected}
          drag={drag}
          onSelect={() => onSelect(frame.id)}
        />
      ))}
      {selected &&
        FRAME_HANDLES.map((handle) => (
          <Handle
            key={`${selected.id}-${handle}`}
            handle={handle}
            frame={selected}
            stage={stage}
            drag={drag}
          />
        ))}
    </View>
  );
}

type DraggableProps = {
  target: DragTarget;
  frame: NailFrame;
  drag: FrameDrag;
  onStart?: () => void;
  style: StyleProp<ViewStyle>;
  hidden?: boolean;
  children: ReactNode;
};

function Draggable({ target, frame, drag, onStart, style, hidden, children }: DraggableProps) {
  const pan = usePanGesture({
    testID: dragTestId(target, frame.id),
    runOnJS: true,
    minDistance: DRAG_START,
    onActivate: () => {
      onStart?.();
      drag.start(frame);
    },
    onUpdate: ({ translationX, translationY }) =>
      drag.move(target, { x: translationX, y: translationY }),
    onFinalize: drag.end,
  });
  return (
    <GestureDetector gesture={pan}>
      <View
        style={style}
        accessibilityElementsHidden={hidden}
        importantForAccessibility={hidden ? 'no-hide-descendants' : 'auto'}
      >
        {children}
      </View>
    </GestureDetector>
  );
}

type FrameBodyProps = {
  frame: NailFrame;
  stage: Stage;
  selected: boolean;
  drag: FrameDrag;
  onSelect: () => void;
};

/** The nail itself: tap to select it, drag to move it. */
function FrameBody({ frame, stage, selected, drag, onSelect }: FrameBodyProps) {
  const { center, rotation, ...size } = frameOnStage(frame, stage);
  const width = Math.max(size.width, touchTarget.minimum);
  const height = Math.max(size.height, touchTarget.minimum);
  return (
    <Draggable
      target="move"
      frame={frame}
      drag={drag}
      onStart={onSelect}
      style={[
        styles.placed,
        {
          left: center.x - width / 2,
          top: center.y - height / 2,
          width,
          height,
          transform: [{ rotate: `${rotation}rad` }],
        },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${fingerNames[frame.finger]} nail outline`}
        accessibilityHint="Selects this nail. Adjust it with the controls below the photo."
        accessibilityState={{ selected }}
        onPress={onSelect}
        style={styles.fill}
      />
    </Draggable>
  );
}

type HandleProps = { handle: FrameHandle; frame: NailFrame; stage: Stage; drag: FrameDrag };

/** Hidden from VoiceOver, which uses the controls below the photo instead. */
function Handle({ handle, frame, stage, drag }: HandleProps) {
  const { x, y } = handlePosition(frame, handle, stage);
  return (
    <Draggable
      target={handle}
      frame={frame}
      drag={drag}
      hidden
      style={[
        styles.placed,
        styles.handle,
        {
          left: x - touchTarget.minimum / 2,
          top: y - touchTarget.minimum / 2,
          transform: [{ rotate: `${frame.rotation}rad` }],
        },
      ]}
    >
      <View style={styles.knob}>
        <Icon name={handleIcons[handle]} size={KNOB_ICON_SIZE} color={lightColors.text} />
      </View>
    </Draggable>
  );
}

const styles = StyleSheet.create({
  stage: { overflow: 'hidden', borderRadius: radius.md },
  placed: { position: 'absolute' },
  fill: { flex: 1 },
  handle: {
    width: touchTarget.minimum,
    height: touchTarget.minimum,
    alignItems: 'center',
    justifyContent: 'center',
  },
  /** White with a dark edge in both themes, like the outline, as it sits on a photo. */
  knob: {
    width: KNOB_SIZE,
    height: KNOB_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: lightColors.text,
    backgroundColor: lightColors.surface,
  },
});
