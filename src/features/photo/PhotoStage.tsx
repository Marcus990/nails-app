import { Image, Pressable, StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';

import { Icon, type IconName } from '@/components';
import { fingerNames } from '@/domain/fingers';
import type { NailShape } from '@/domain/types';
import type { NailFrame } from '@/photo-analysis';
import { lightColors, radius, touchTarget, useTheme } from '@/theme';

import {
  FRAME_HANDLES,
  frameOnStage,
  HANDLE_SIZE,
  handlePosition,
  type FrameHandle,
  type Stage,
} from './frameGeometry';
import { FrameOutlines } from './FrameOutlines';
import { useFrameDrag } from './useFrameDrag';

/** Find the drag gesture and the handles in tests. */
export const DRAG_TEST_ID = 'frame-drag';
export const handleTestId = (handle: FrameHandle) => `${handle}-handle`;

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
const HANDLE_ICON_SIZE = 15;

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
  const { stage, ...drag } = useFrameDrag({
    stage: restingStage,
    frames,
    selectedFrameId,
    onSelect,
    onChange,
  });
  // One gesture for the whole photo: with one for each nail and handle, their touch areas overlap.
  const pan = usePanGesture({
    testID: DRAG_TEST_ID,
    runOnJS: true,
    minDistance: DRAG_START,
    onBegin: ({ x, y }) => drag.touch({ x, y }),
    onActivate: ({ x, y }) => drag.start({ x, y }),
    onUpdate: ({ x, y }) => drag.move({ x, y }),
    onFinalize: drag.end,
  });
  const { size, photo, scale, left, top } = stage;
  const selected = frames.find(({ id }) => id === selectedFrameId);
  // Drawn last, so that it is on top where frames overlap.
  const ordered = [
    ...frames.filter((frame) => frame !== selected),
    ...(selected ? [selected] : []),
  ];

  return (
    <GestureDetector gesture={pan}>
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
          <FrameButton
            key={frame.id}
            frame={frame}
            stage={stage}
            selected={frame === selected}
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
            />
          ))}
      </View>
    </GestureDetector>
  );
}

type FrameButtonProps = {
  frame: NailFrame;
  stage: Stage;
  selected: boolean;
  onSelect: () => void;
};

/** Tapping the nail itself selects it. */
function FrameButton({ frame, stage, selected, onSelect }: FrameButtonProps) {
  const { center, rotation, ...size } = frameOnStage(frame, stage);
  const width = Math.max(size.width, touchTarget.minimum);
  const height = Math.max(size.height, touchTarget.minimum);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${fingerNames[frame.finger]} nail outline`}
      accessibilityHint="Selects this nail. Adjust it with the controls below the photo."
      accessibilityState={{ selected }}
      onPress={onSelect}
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
    />
  );
}

type HandleProps = { handle: FrameHandle; frame: NailFrame; stage: Stage };

/** Hidden from VoiceOver, which uses the controls below the photo instead. */
function Handle({ handle, frame, stage }: HandleProps) {
  const { x, y } = handlePosition(frame, handle, stage);
  return (
    <View
      testID={handleTestId(handle)}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.placed,
        styles.handle,
        {
          left: x - HANDLE_SIZE / 2,
          top: y - HANDLE_SIZE / 2,
          transform: [{ rotate: `${frame.rotation}rad` }],
        },
      ]}
    >
      <Icon name={handleIcons[handle]} size={HANDLE_ICON_SIZE} color={lightColors.text} />
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { overflow: 'hidden', borderRadius: radius.md },
  placed: { position: 'absolute' },
  /** White with a dark edge in both themes, like the outline, as it sits on a photo. */
  handle: {
    width: HANDLE_SIZE,
    height: HANDLE_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: lightColors.text,
    backgroundColor: lightColors.surface,
  },
});
