import { Image, StyleSheet } from 'react-native';

import { AppText, Button, LoadingState, Screen } from '@/components';
import type { PreparedPhoto } from '@/photo-analysis';

type SearchViewProps = {
  title: string;
  photo: PreparedPhoto;
  /** The space that the photo also has once the nails are marked, so that it stays in place. */
  size: { width: number; height: number };
  onSkip: () => void;
};

/** Shown while the artist finds the nails. Nobody has to wait for it. */
export function SearchView({ title, photo, size, onSkip }: SearchViewProps) {
  return (
    <Screen
      title={title}
      scroll
      pinned={
        <Image
          source={{ uri: photo.uri }}
          accessible
          accessibilityRole="image"
          accessibilityLabel="Your photo"
          resizeMode="contain"
          style={size}
        />
      }
      footer={<Button label="Mark them myself" variant="secondary" onPress={onSkip} />}
    >
      <LoadingState label="Finding the nails" />
      <AppText tone="muted" style={styles.centered}>
        An AI is placing an outline on each nail. This can take up to a minute.
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({ centered: { textAlign: 'center' } });
