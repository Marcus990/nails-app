import { useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ReactElement, ReactNode } from 'react';
import { FlatList, StyleSheet, View, type FlatListProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme';

import { contentLayout, fullBleed } from './contentLayout';
import { ScreenTitle } from './ScreenTitle';
import { useHeroScroll } from './useHeroScroll';

export type ListScreenProps<Item> = Pick<
  FlatListProps<Item>,
  | 'data'
  | 'keyExtractor'
  | 'renderItem'
  | 'initialNumToRender'
  | 'maxToRenderPerBatch'
  | 'windowSize'
> & {
  /** Left out when a `hero` opens the screen. */
  title?: string;
  /** A dark picture that fills the top of the screen, from edge to edge and behind the clock. */
  hero?: ReactNode;
  /** A control shown beside the title, such as an `IconButton`. */
  titleAction?: ReactNode;
  /** Scrolls with the list, between the title and the first item. */
  header?: ReactNode;
  /** Shown in place of the items when there are none. */
  empty?: ReactElement;
};

/** A `Screen` whose content is a virtualised list. The title scrolls away with the items. */
export function ListScreen<Item>({
  title,
  hero,
  titleAction,
  header,
  empty,
  ...list
}: ListScreenProps<Item>) {
  const colors = useTheme();
  const { top } = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const { isBehindClock, onHeroLayout, onScroll } = useHeroScroll(hero !== undefined, top);
  return (
    <View style={styles.screen}>
      <FlatList
        {...list}
        onScroll={hero ? onScroll : undefined}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <View style={styles.header}>
            {hero && (
              <View
                onLayout={onHeroLayout}
                style={[fullBleed, { marginTop: -top - contentLayout.paddingVertical }]}
              >
                {hero}
              </View>
            )}
            {title !== undefined && <ScreenTitle title={title} action={titleAction} />}
            {header}
          </View>
        }
        ListEmptyComponent={empty}
      />
      {isBehindClock ? (
        // A tab that is not on screen stays mounted, and must not change the clock.
        isFocused && <StatusBar style="light" />
      ) : (
        <View
          pointerEvents="none"
          style={[styles.clockStrip, { height: top, backgroundColor: colors.background }]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { ...contentLayout, flexGrow: 1 },
  screen: { flex: 1 },
  /** Keeps the items from running through the clock. */
  clockStrip: { position: 'absolute', top: 0, left: 0, right: 0 },
  header: { gap: contentLayout.gap },
});
