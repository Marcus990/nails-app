import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-screens/experimental';

import { spacing, useTheme } from '@/theme';

import { AppText } from './AppText';

export type ScreenProps = {
  children: ReactNode;
  title?: string;
  /** A control shown beside the title, such as an `IconButton`. Needs a `title`. */
  titleAction?: ReactNode;
  /** Scrolls the title and content together. Turn off for canvases and virtualised lists. */
  scroll?: boolean;
  /** Stays at the bottom of the screen, below the content. Use it for the main action. */
  footer?: ReactNode;
};

/**
 * The frame of every screen. Insets come from the native container (stack screen or tab), so
 * they already account for a navigation header or tab bar and callers never need to.
 */
export function Screen({ children, title, titleAction, scroll = false, footer }: ScreenProps) {
  const colors = useTheme();
  const background = { backgroundColor: colors.background };

  const content = (
    <>
      {title !== undefined && (
        <View style={styles.titleRow}>
          <AppText variant="display" style={styles.title}>
            {title}
          </AppText>
          {titleAction}
        </View>
      )}
      {children}
    </>
  );

  return (
    <View style={[styles.fill, background]}>
      {scroll ? (
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.scrollContent}
        >
          {content}
        </ScrollView>
      ) : (
        <SafeAreaView edges={{ top: true, bottom: !footer }}>
          <View style={[styles.fill, styles.content]}>{content}</View>
        </SafeAreaView>
      )}
      {footer && (
        <SafeAreaView
          edges={{ bottom: true }}
          style={[styles.footer, background, { borderTopColor: colors.border }]}
        >
          <View style={styles.footerContent}>{footer}</View>
        </SafeAreaView>
      )}
    </View>
  );
}

const contentLayout = {
  gap: spacing.md,
  paddingHorizontal: spacing.md,
  paddingVertical: spacing.md,
};

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: contentLayout,
  scrollContent: { ...contentLayout, flexGrow: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  title: { flex: 1 },
  footer: { flex: 0, borderTopWidth: StyleSheet.hairlineWidth },
  footerContent: { gap: spacing.sm, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
});
