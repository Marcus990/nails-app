import { useRef, useState } from 'react';
import {
  StyleSheet,
  View,
  type AccessibilityActionEvent,
  type GestureResponderEvent,
} from 'react-native';

import { AppText } from '@/components';
import { radius, spacing, touchTarget, useTheme } from '@/theme';

const THUMB_SIZE = 28;
const TRACK_HEIGHT = 16;
/** How far one swipe up or down in VoiceOver moves the slider, as a share of its range. */
const ACCESSIBLE_STEP = 0.05;

export type ColourSliderProps = {
  label: string;
  value: number;
  max: number;
  /** Such as "120°". Shown beside the label and read by VoiceOver. */
  valueText: string;
  /** Colours along the track from 0 to `max`, so people can see where to go. */
  trackColours: readonly string[];
  onChange: (value: number) => void;
};

/**
 * A slider from 0 to `max` in whole steps. It uses touch events instead of a native slider, which
 * could not show colours on its track.
 */
export function ColourSlider({
  label,
  value,
  max,
  valueText,
  trackColours,
  onChange,
}: ColourSliderProps) {
  const colors = useTheme();
  const [width, setWidth] = useState(0);
  const grabbed = useRef({ x: 0, pageX: 0 });
  const range = Math.max(1, width - THUMB_SIZE);

  const change = (next: number) => {
    const rounded = Math.round(Math.min(max, Math.max(0, next)));
    if (rounded !== value) onChange(rounded);
  };
  const moveTo = (x: number) => change(((x - THUMB_SIZE / 2) / range) * max);

  const onGrab = ({ nativeEvent }: GestureResponderEvent) => {
    grabbed.current = { x: nativeEvent.locationX, pageX: nativeEvent.pageX };
    moveTo(nativeEvent.locationX);
  };
  const onDrag = ({ nativeEvent }: GestureResponderEvent) =>
    moveTo(grabbed.current.x + nativeEvent.pageX - grabbed.current.pageX);

  const onAccessibilityAction = ({ nativeEvent }: AccessibilityActionEvent) => {
    const direction = nativeEvent.actionName === 'increment' ? 1 : -1;
    change(value + direction * max * ACCESSIBLE_STEP);
  };

  return (
    <View>
      <View style={styles.labels} accessibilityElementsHidden importantForAccessibility="no">
        <AppText variant="label">{label}</AppText>
        <AppText variant="label" tone="muted">
          {valueText}
        </AppText>
      </View>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        accessibilityValue={{ min: 0, max, now: Math.round(value), text: valueText }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={onAccessibilityAction}
        onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        // Keeps the page from scrolling once the slider is held.
        onResponderTerminationRequest={() => false}
        onResponderGrant={onGrab}
        onResponderMove={onDrag}
        style={styles.touchArea}
      >
        <View pointerEvents="none" style={[styles.track, { borderColor: colors.border }]}>
          {trackColours.map((colour, index) => (
            <View key={index} style={[styles.trackPart, { backgroundColor: colour }]} />
          ))}
        </View>
        <View
          pointerEvents="none"
          style={[
            styles.thumb,
            {
              left: (value / max) * range,
              backgroundColor: colors.surface,
              borderColor: colors.text,
            },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  labels: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    columnGap: spacing.md,
  },
  touchArea: { height: touchTarget.minimum, justifyContent: 'center' },
  track: {
    height: TRACK_HEIGHT,
    marginHorizontal: (THUMB_SIZE - TRACK_HEIGHT) / 2,
    flexDirection: 'row',
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  trackPart: { flex: 1 },
  thumb: {
    position: 'absolute',
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: THUMB_SIZE / 2,
    borderWidth: 3,
  },
});
