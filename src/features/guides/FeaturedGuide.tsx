import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components';
import { difficultyNames, formatDuration, spokenDuration } from '@/domain/labels';
import type { Guide } from '@/domain/types';
import { CroppedNails } from '@/nail-art';
import { radius, spacing, touchTarget, useTheme } from '@/theme';

const PICTURE_HEIGHT = 250;

type FeaturedGuideProps = { guide: Guide; onOpen: (guideId: string) => void };

/** One guide as the opening picture of the screen. */
export function FeaturedGuide({ guide, onOpen }: FeaturedGuideProps) {
  const colors = useTheme();
  const { top } = useSafeAreaInsets();
  const { id, title, difficulty, minutes } = guide;
  const difficultyName = difficultyNames[difficulty];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Design of the week: ${title}, ${difficultyName}, ${spokenDuration(minutes)}`}
      onPress={() => onOpen(id)}
      style={{ backgroundColor: colors.feature, paddingTop: top }}
    >
      <CroppedNails guide={guide} height={PICTURE_HEIGHT} outlineColor={colors.onFeature} />
      <View style={[styles.caption, { backgroundColor: colors.feature }]}>
        <View style={styles.text}>
          <AppText style={{ color: colors.onFeature }}>Design of the week</AppText>
          <AppText variant="display" style={{ color: colors.onFeature }}>
            {title}
          </AppText>
          <AppText style={{ color: colors.onFeature }}>
            {`${difficultyName}, ${formatDuration(minutes)}`}
          </AppText>
        </View>
        {/* Looks like a button, but the whole picture is one. */}
        <View style={[styles.action, { backgroundColor: colors.highlight }]}>
          <AppText variant="label" style={{ color: colors.onHighlight }}>
            Paint it
          </AppText>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  caption: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: spacing.md,
    padding: spacing.md,
    paddingBottom: spacing.lg,
  },
  text: { flex: 1 },
  action: {
    minHeight: touchTarget.comfortable,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
  },
});
