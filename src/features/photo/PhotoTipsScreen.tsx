import { StyleSheet, View } from 'react-native';

import { AppText, Screen } from '@/components';
import { spacing } from '@/theme';

import { ON_PHONE_ONLY, usePhotoArtist } from './photoArtist';

/** What the Create screen leaves out to stay short. */
export function PhotoTipsScreen() {
  const { detail } = usePhotoArtist()?.photoUse ?? ON_PHONE_ONLY;
  return (
    <Screen title="Photo tips" scroll>
      <Tip title="Works best">One hand, straight on, in even light.</Tip>
      <Tip title="Hard to copy">Glitter, chrome, 3D gems and blurry photos.</Tip>
      <Tip title="Another artist’s design">Keep it for your own practice.</Tip>
      <Tip title="Your privacy">{detail}</Tip>
    </Screen>
  );
}

function Tip({ title, children }: { title: string; children: string }) {
  return (
    <View style={styles.tip}>
      <AppText variant="heading">{title}</AppText>
      <AppText tone="muted">{children}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({ tip: { gap: spacing.xs } });
