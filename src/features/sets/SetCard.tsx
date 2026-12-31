import { memo, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText, Card, useContentWidth } from '@/components';
import { paintedSoFar, progressText, setProgress } from '@/domain/setProgress';
import type { SavedSet } from '@/domain/types';
import { NailSet } from '@/nail-art';
import { spacing, useTheme } from '@/theme';

const CARD_PADDING = spacing.md;

type SetCardProps = { set: SavedSet; onOpen: (setId: string) => void };

/** Memoised, so a change to one set does not redraw the others. */
export const SetCard = memo(function SetCard({ set, onOpen }: SetCardProps) {
  const colors = useTheme();
  const nailsWidth = useContentWidth() - 2 * (CARD_PADDING + StyleSheet.hairlineWidth);
  const painted = useMemo(() => paintedSoFar(set), [set]);
  const progress = progressText(setProgress(set));
  return (
    <Card
      label={`${set.guide.title}, ${progress}`}
      onPress={() => onOpen(set.id)}
      style={styles.card}
    >
      <NailSet guide={painted} width={nailsWidth} outlineColor={colors.text} />
      <View>
        <AppText variant="heading">{set.guide.title}</AppText>
        <AppText tone="muted">{progress}</AppText>
      </View>
    </Card>
  );
});

const styles = StyleSheet.create({ card: { padding: CARD_PADDING, gap: spacing.md } });
