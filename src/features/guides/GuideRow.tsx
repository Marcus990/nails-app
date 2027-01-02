import { memo } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { AppText, Icon, pressedStyle } from '@/components';
import { difficultyNames, formatDuration, spokenDuration } from '@/domain/labels';
import type { Guide } from '@/domain/types';
import { NailSet } from '@/nail-art';
import { spacing, useTheme } from '@/theme';

const NAILS_WIDTH = 136;
/** From this text size on, a long name needs the full width, so the nails move above it. */
const STACKED_FONT_SCALE = 1.3;

export type GuideRowProps = { guide: Guide; onOpen: (guideId: string) => void };

/** Memoised, so changing the filter does not redraw the sets that stay in the list. */
export const GuideRow = memo(function GuideRow({ guide, onOpen }: GuideRowProps) {
  const { id, title, difficulty, minutes } = guide;
  const colors = useTheme();
  const isStacked = useWindowDimensions().fontScale >= STACKED_FONT_SCALE;
  const difficultyName = difficultyNames[difficulty];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${difficultyName}, ${spokenDuration(minutes)}`}
      onPress={() => onOpen(id)}
      style={({ pressed }) => [
        styles.row,
        !isStacked && styles.sideBySide,
        { borderBottomColor: colors.border },
        pressedStyle(pressed),
      ]}
    >
      <NailSet guide={guide} width={NAILS_WIDTH} outlineColor={colors.text} />
      <View style={[styles.details, !isStacked && styles.besideNails]}>
        <View style={styles.text}>
          <AppText variant="name">{title}</AppText>
          <AppText tone="muted">{`${difficultyName}, ${formatDuration(minutes)}`}</AppText>
        </View>
        <Icon name="next" color={colors.text} />
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: { gap: spacing.md, paddingBottom: spacing.md, borderBottomWidth: 1 },
  sideBySide: { flexDirection: 'row', alignItems: 'center' },
  details: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  besideNails: { flex: 1 },
  text: { flex: 1 },
});
