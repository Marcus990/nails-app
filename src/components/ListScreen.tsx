import type { ReactElement, ReactNode } from 'react';
import { FlatList, StyleSheet, View, type FlatListProps } from 'react-native';

import { useTheme } from '@/theme';

import { contentLayout } from './contentLayout';
import { ScreenTitle } from './ScreenTitle';

export type ListScreenProps<Item> = Pick<
  FlatListProps<Item>,
  | 'data'
  | 'keyExtractor'
  | 'renderItem'
  | 'initialNumToRender'
  | 'maxToRenderPerBatch'
  | 'windowSize'
> & {
  title: string;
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
  titleAction,
  header,
  empty,
  ...list
}: ListScreenProps<Item>) {
  const colors = useTheme();
  return (
    <FlatList
      {...list}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
      ListHeaderComponent={
        <View style={styles.header}>
          <ScreenTitle title={title} action={titleAction} />
          {header}
        </View>
      }
      ListEmptyComponent={empty}
    />
  );
}

const styles = StyleSheet.create({
  content: { ...contentLayout, flexGrow: 1 },
  header: { gap: contentLayout.gap },
});
