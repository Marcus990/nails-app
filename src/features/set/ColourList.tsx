import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Icon, SwatchDot } from '@/components';
import type { Swatch } from '@/domain/types';
import { spacing, touchTarget, useTheme } from '@/theme';

const NEXT_ICON_SIZE = 16;

type ColourListProps = {
  swatches: readonly Swatch[];
  onPick: (swatch: Swatch) => void;
};

export function ColourList({ swatches, onPick }: ColourListProps) {
  const colors = useTheme();
  return (
    <View>
      {swatches.map((swatch) => (
        <Pressable
          key={swatch.id}
          accessibilityRole="button"
          accessibilityLabel={`Change ${swatch.name}`}
          onPress={() => onPick(swatch)}
          style={({ pressed }) => [
            styles.row,
            { borderBottomColor: colors.border },
            pressed && { backgroundColor: colors.surfaceStrong },
          ]}
        >
          <SwatchDot hex={swatch.hex} name={swatch.name} />
          <AppText style={styles.name}>{swatch.name}</AppText>
          <Icon name="next" color={colors.textMuted} size={NEXT_ICON_SIZE} />
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: touchTarget.comfortable,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  name: { flex: 1 },
});
