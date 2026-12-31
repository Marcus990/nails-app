import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText, Card, useContentWidth } from '@/components';
import { difficultyNames, formatDuration, spokenDuration } from '@/domain/labels';
import type { Guide } from '@/domain/types';
import { NailSet } from '@/nail-art';
import { spacing, useTheme } from '@/theme';

const CARD_PADDING = spacing.md;

export type GuideCardProps = { guide: Guide; onOpen: (guideId: string) => void };

/** Memoised, so changing the filter does not redraw the sets that stay in the list. */
export const GuideCard = memo(function GuideCard({ guide, onOpen }: GuideCardProps) {
  const { id, title, difficulty, minutes } = guide;
  const colors = useTheme();
  const setWidth = useContentWidth() - 2 * (CARD_PADDING + StyleSheet.hairlineWidth);
  const difficultyName = difficultyNames[difficulty];

  return (
    <Card
      label={`${title}, ${difficultyName}, ${spokenDuration(minutes)}`}
      onPress={() => onOpen(id)}
      style={styles.card}
    >
      <NailSet guide={guide} width={setWidth} outlineColor={colors.text} />
      <View>
        <AppText variant="title">{title}</AppText>
        <AppText tone="muted">{`${difficultyName}, ${formatDuration(minutes)}`}</AppText>
      </View>
    </Card>
  );
});

const styles = StyleSheet.create({
  card: { padding: CARD_PADDING, gap: spacing.md },
});
