import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components';
import { setProgress, type SetProgress } from '@/domain/setProgress';
import type { SavedSet } from '@/domain/types';
import { spacing, useTheme } from '@/theme';

const tallies: readonly { status: SetProgress['status']; label: string }[] = [
  { status: 'finished', label: 'finished' },
  { status: 'in-progress', label: 'in progress' },
];

/** How many sets someone has painted and is painting, side by side. */
export function PaintingTally({ sets }: { sets: readonly SavedSet[] }) {
  const colors = useTheme();
  const statuses = sets.map((set) => setProgress(set).status);
  return (
    <View style={[styles.row, { borderColor: colors.text }]}>
      {tallies.map(({ status, label }, index) => {
        const count = statuses.filter((each) => each === status).length;
        return (
          <View
            key={status}
            accessible
            accessibilityLabel={`${count} ${count === 1 ? 'set' : 'sets'} ${label}`}
            style={[styles.tally, index > 0 && [styles.divided, { borderColor: colors.text }]]}
          >
            <AppText variant="display" accessibilityRole="text">
              {count}
            </AppText>
            <AppText>{`${count === 1 ? 'Set' : 'Sets'} ${label}`}</AppText>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', borderTopWidth: 1, borderBottomWidth: 1 },
  tally: { flex: 1, paddingVertical: spacing.md },
  divided: { borderLeftWidth: 1, paddingLeft: spacing.md },
});
