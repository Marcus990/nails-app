import { useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';

import { AppText } from '@/components';
import { spacing, touchTarget, useTheme } from '@/theme';

/** Finds the drag gesture in tests. */
export const CARD_EDGE_TEST_ID = 'card-edge';

type CardOutlineProps = {
  /** Distance between the outer edges in points: the length that is compared with the card. */
  width: number;
  onChange: (width: number) => void;
};

const OUTLINE_HEIGHT = 132;
const EDGE_WIDTH = 3;
/** How far a finger moves sideways before it drags, and up or down before the page scrolls instead. */
const DRAG_START = 3;
const SCROLL_START = 10;

/** A shape as wide as the short side of a bank card, with a right edge that can be dragged. */
export function CardOutline({ width, onChange }: CardOutlineProps) {
  const colors = useTheme();
  const widthAtStart = useRef(width);
  const drag = usePanGesture({
    testID: CARD_EDGE_TEST_ID,
    runOnJS: true,
    activeOffsetX: [-DRAG_START, DRAG_START],
    failOffsetY: [-SCROLL_START, SCROLL_START],
    onBegin: () => {
      widthAtStart.current = width;
    },
    onUpdate: ({ translationX }) => onChange(widthAtStart.current + translationX),
  });

  return (
    <View
      testID="card-outline"
      style={[
        styles.outline,
        { width, backgroundColor: colors.surfaceStrong, borderColor: colors.text },
      ]}
    >
      <AppText variant="label" style={styles.label}>
        Short side of the card
      </AppText>
      <GestureDetector gesture={drag}>
        <View style={styles.handle}>
          <View style={[styles.grip, { backgroundColor: colors.text }]} />
        </View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  outline: {
    height: OUTLINE_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    borderLeftWidth: EDGE_WIDTH,
    borderRightWidth: EDGE_WIDTH,
  },
  label: { textAlign: 'center', paddingHorizontal: touchTarget.minimum },
  /** Centred on the right edge, so it can be grabbed from either side of the line. */
  handle: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: -(touchTarget.minimum + EDGE_WIDTH) / 2,
    width: touchTarget.minimum,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grip: { width: spacing.sm + spacing.xs, height: spacing.xxl, borderRadius: spacing.sm },
});
