import { useRef } from 'react';
import {
  ScrollView,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type ScrollViewInstance,
} from 'react-native';

import { spacing } from '@/theme';

import { AppText } from './AppText';
import { Chip } from './Chip';

export type ChipGroupProps<T> = {
  /** Names the choice, above the chips. */
  label: string;
  options: readonly { value: T; label: string }[];
  /** The chosen value. No chip is selected when it is not one of the options. */
  value: T;
  onChange: (value: T) => void;
  /** Keeps the chips on one line that scrolls sideways, instead of wrapping onto more lines. */
  scroll?: boolean;
};

/** One choice out of a few. */
export function ChipGroup<T>({
  label,
  options,
  value,
  onChange,
  scroll = false,
}: ChipGroupProps<T>) {
  const scrollView = useRef<ScrollViewInstance>(null);
  const revealChip = ({ nativeEvent }: LayoutChangeEvent) =>
    scrollView.current?.scrollTo({ x: nativeEvent.layout.x, animated: false });

  const chips = options.map((option, index) => {
    const selected = option.value === value;
    return (
      <View key={index} onLayout={scroll && selected ? revealChip : undefined}>
        <Chip label={option.label} selected={selected} onPress={() => onChange(option.value)} />
      </View>
    );
  });

  return (
    <View style={styles.group}>
      <AppText variant="label" tone="muted">
        {label}
      </AppText>
      {scroll ? (
        <ScrollView
          ref={scrollView}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.line}
        >
          {chips}
        </ScrollView>
      ) : (
        <View style={[styles.line, styles.wrap]}>{chips}</View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing.sm },
  line: { flexDirection: 'row', gap: spacing.sm },
  wrap: { flexWrap: 'wrap' },
});
