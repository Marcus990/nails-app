import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { useWindowDimensions } from 'react-native';

import { AppText, Button, Screen } from '@/components';
import type { SavedSet } from '@/domain/types';
import { NailSet } from '@/nail-art';
import { spacing, useTheme } from '@/theme';

type FinishedViewProps = {
  set: SavedSet;
  onBack: () => void;
  /** Shown below the message, such as a timer that is still running. */
  children?: ReactNode;
};

export function FinishedView({ set, onBack, children }: FinishedViewProps) {
  const colors = useTheme();
  const { width } = useWindowDimensions();
  // Both screens are usually open underneath this one, so go back to them where possible.
  const viewSet = () => router.dismissTo({ pathname: '/set/[setId]', params: { setId: set.id } });
  const viewMySets = () => router.dismissTo('/sets');

  return (
    <Screen
      title="Your set is finished"
      scroll
      footer={
        <>
          <Button label="View this set" onPress={viewSet} />
          <Button label="Go to My sets" variant="secondary" onPress={viewMySets} />
        </>
      }
    >
      <NailSet
        guide={set.guide}
        width={width - 2 * spacing.md}
        outlineColor={colors.text}
        accessibilityLabel={`Your finished set, ${set.guide.title}`}
      />
      <AppText variant="heading">{set.guide.title}</AppText>
      <AppText tone="muted">
        Every step is painted. Let the last coat set fully before you wear your nails.
      </AppText>
      {children}
      <Button label="Back to the last step" variant="quiet" onPress={onBack} />
    </Screen>
  );
}
