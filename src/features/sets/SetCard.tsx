import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText, Card } from '@/components';
import { paintedSoFar, progressText, setProgress } from '@/domain/setProgress';
import type { SavedSet } from '@/domain/types';
import { NailSet } from '@/nail-art';
import { spacing, useTheme } from '@/theme';

type SetCardProps = {
  set: SavedSet;
  /** Width of the nails in points. */
  nailsWidth: number;
  onPress: () => void;
};

export function SetCard({ set, nailsWidth, onPress }: SetCardProps) {
  const colors = useTheme();
  const painted = useMemo(() => paintedSoFar(set), [set]);
  const progress = progressText(setProgress(set));
  return (
    <Card label={`${set.guide.title}, ${progress}`} onPress={onPress} style={styles.card}>
      <NailSet guide={painted} width={nailsWidth} outlineColor={colors.text} />
      <View>
        <AppText variant="heading">{set.guide.title}</AppText>
        <AppText tone="muted">{progress}</AppText>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({ card: { gap: spacing.md } });
