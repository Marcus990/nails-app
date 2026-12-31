import { useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, View } from 'react-native';

import { AppText, Button, ChipGroup, SwatchDot } from '@/components';
import { mergeColors, removeColor, type PaletteColor, type PhotoAnalysis } from '@/photo-analysis';
import { radius, spacing, touchTarget, useTheme } from '@/theme';

type ColourListProps = {
  analysis: PhotoAnalysis;
  onChange: (analysis: PhotoAnalysis) => void;
  /** Left out when there is nothing to undo. */
  onUndo?: () => void;
};

const DOT_SIZE = 32;

function describeShare(share: number): string {
  const percent = Math.round(share * 100);
  return percent === 0 ? 'under 1%' : `${percent}%`;
}

/** The colours of the draft. Tapping one shows what can be done with it. */
export function ColourList({ analysis, onChange, onUndo }: ColourListProps) {
  const colors = useTheme();
  const [openId, setOpenId] = useState<string>();
  const { palette } = analysis;

  const apply = (changed: PhotoAnalysis, announcement: string) => {
    setOpenId(undefined);
    onChange(changed);
    AccessibilityInfo.announceForAccessibility(announcement);
  };

  return (
    <View style={styles.list}>
      {palette.map((color) => {
        const isOpen = color.id === openId;
        return (
          <View key={color.id} style={isOpen && [styles.open, { borderColor: colors.border }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${color.name}, ${describeShare(color.share)} of the design`}
              accessibilityState={{ expanded: isOpen }}
              onPress={() => setOpenId(isOpen ? undefined : color.id)}
              style={styles.row}
            >
              <SwatchDot hex={color.hex} name={color.name} size={DOT_SIZE} />
              <AppText variant="label" style={styles.name}>
                {color.name}
              </AppText>
              <AppText tone="muted">{describeShare(color.share)}</AppText>
            </Pressable>
            {isOpen && (
              <ColourActions
                others={palette.filter(({ id }) => id !== color.id)}
                onRemove={() => apply(removeColor(analysis, color.id), `${color.name} removed`)}
                onMerge={(into) =>
                  apply(
                    mergeColors(analysis, color.id, into.id),
                    `${color.name} merged into ${into.name}`,
                  )
                }
              />
            )}
          </View>
        );
      })}
      {onUndo && (
        <Button label="Undo the last colour change" variant="secondary" onPress={onUndo} />
      )}
    </View>
  );
}

type ColourActionsProps = {
  others: PaletteColor[];
  onRemove: () => void;
  onMerge: (into: PaletteColor) => void;
};

function ColourActions({ others, onRemove, onMerge }: ColourActionsProps) {
  if (others.length === 0)
    return (
      <AppText tone="muted">This is the only colour, so it cannot be removed or merged.</AppText>
    );
  return (
    <View style={styles.actions}>
      <AppText tone="muted">
        Remove it if it is skin, a shadow or a reflection: the colours around it fill the gap. Merge
        it if it is the same polish as another colour.
      </AppText>
      <Button label="Remove this colour" variant="secondary" onPress={onRemove} />
      <ChipGroup<PaletteColor | undefined>
        label="Merge it into"
        options={others.map((color) => ({ value: color, label: color.name }))}
        value={undefined}
        onChange={(into) => into && onMerge(into)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.xs },
  row: {
    minHeight: touchTarget.comfortable,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  name: { flex: 1 },
  open: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
    borderWidth: 1,
    borderRadius: radius.md,
  },
  actions: { gap: spacing.md },
});
