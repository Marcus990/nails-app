import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-screens/experimental';

import { spacing, useTheme } from '@/theme';

import { contentLayout, fullBleed } from './contentLayout';
import { ScreenTitle } from './ScreenTitle';

export type ScreenProps = {
  children: ReactNode;
  title?: string;
  /** A control shown beside the title, such as an `IconButton`. Needs a `title`. */
  titleAction?: ReactNode;
  /** Scrolls the title and content together. Turn off for canvases, and use `ListScreen` for long lists. */
  scroll?: boolean;
  /** Stays above the content while it scrolls. Use it for a drawing the content refers to. */
  pinned?: ReactNode;
  /** A white page below the children that fills the rest of a scrolling screen. For reading. */
  sheet?: ReactNode;
  /** Stays at the bottom of the screen, below the content. Use it for the main action. */
  footer?: ReactNode;
};

/**
 * The frame of every screen. Insets come from the native container (stack screen or tab), so
 * they already account for a navigation header or tab bar and callers never need to.
 */
export function Screen({
  children,
  title,
  titleAction,
  scroll = false,
  pinned,
  sheet,
  footer,
}: ScreenProps) {
  const colors = useTheme();
  const background = { backgroundColor: colors.background };

  const content = (
    <>
      {title !== undefined && <ScreenTitle title={title} action={titleAction} />}
      {children}
    </>
  );

  return (
    <View style={[styles.fill, background]}>
      {pinned && (
        <SafeAreaView edges={{ top: true }} style={styles.pinned}>
          <View style={styles.pinnedContent}>{pinned}</View>
        </SafeAreaView>
      )}
      {scroll ? (
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          automaticallyAdjustKeyboardInsets
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.scrollContent, sheet !== undefined && styles.aboveSheet]}
        >
          {content}
          {sheet && (
            <View style={[styles.sheet, { backgroundColor: colors.surface }]}>{sheet}</View>
          )}
        </ScrollView>
      ) : (
        <SafeAreaView edges={{ top: !pinned, bottom: !footer }}>
          <View style={[styles.fill, styles.content]}>{content}</View>
        </SafeAreaView>
      )}
      {footer && (
        // The colour is on a view of its own, because the safe area leaves its inset bare.
        <View
          style={[
            styles.footer,
            {
              backgroundColor: sheet ? colors.surface : colors.background,
              borderTopColor: colors.border,
            },
          ]}
        >
          <SafeAreaView edges={{ bottom: true }} style={styles.footerInset}>
            <View style={styles.footerContent}>{footer}</View>
          </SafeAreaView>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: contentLayout,
  scrollContent: { ...contentLayout, flexGrow: 1 },
  /** The sheet ends where the screen ends. */
  aboveSheet: { paddingBottom: 0 },
  sheet: { ...contentLayout, ...fullBleed, flexGrow: 1, paddingVertical: spacing.lg },
  pinned: { flex: 0 },
  pinnedContent: contentLayout,
  footer: { borderTopWidth: StyleSheet.hairlineWidth },
  footerInset: { flex: 0 },
  footerContent: { gap: spacing.sm, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
});
