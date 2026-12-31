import { ScrollView, StyleSheet } from 'react-native';

import { themes } from '@/catalogue';
import { Chip, contentLayout, fullBleed } from '@/components';
import type { Theme } from '@/domain/types';
import { spacing } from '@/theme';

export type ThemeFilterProps = {
  /** Undefined shows every theme. */
  selected: Theme | undefined;
  onSelect: (theme: Theme | undefined) => void;
};

const options: readonly { id: Theme | undefined; name: string }[] = [
  { id: undefined, name: 'All' },
  ...themes,
];

export function ThemeFilter({ selected, onSelect }: ThemeFilterProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={fullBleed}
      contentContainerStyle={styles.chips}
    >
      {options.map(({ id, name }) => (
        <Chip key={name} label={name} selected={id === selected} onPress={() => onSelect(id)} />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  chips: { gap: spacing.sm, paddingHorizontal: contentLayout.paddingHorizontal },
});
