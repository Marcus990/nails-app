import { Children, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { spacing } from '@/theme';

export type ButtonRowProps = {
  /** The buttons, with the main one last. */
  children: ReactNode;
  /** Makes the last button wider, so that it is the easiest to hit. */
  widenLast?: boolean;
};

/**
 * Buttons that share the width of the screen. They move below each other when their labels do
 * not fit next to each other, for example with large text.
 */
export function ButtonRow({ children, widenLast = false }: ButtonRowProps) {
  const buttons = Children.toArray(children);
  return (
    <View style={styles.row}>
      {buttons.map((button, index) => (
        <View
          key={index}
          style={[styles.cell, widenLast && index === buttons.length - 1 && styles.wide]}
        >
          {button}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  /** Starts from the width of the label, because a fixed share would break long words. */
  cell: { flexGrow: 1, flexShrink: 0, flexBasis: 'auto', maxWidth: '100%' },
  wide: { flexGrow: 4 },
});
