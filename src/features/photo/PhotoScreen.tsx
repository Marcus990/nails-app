import { useRouter } from 'expo-router';
import { Linking, StyleSheet, View } from 'react-native';

import { getGuide } from '@/catalogue';
import { AppText, Button, fullBleed, Notice, Screen } from '@/components';
import { CroppedNails } from '@/nail-art';
import { spacing, useTheme } from '@/theme';

import { usePhotoArtist } from './photoArtist';
import { usePhotoDraft } from './PhotoDraftProvider';
import { usePhotoSource, type PhotoSourceProblem } from './usePhotoSource';

const problemMessages: Record<PhotoSourceProblem, string> = {
  'camera-refused':
    'Coat by Coat is not allowed to use the camera. Allow it in Settings, or choose a photo you already have.',
  'camera-failed': 'The camera did not open. Try again, or choose a photo you already have.',
  'library-failed': 'Your photos did not open. Try again.',
  unreadable: 'This photo could not be read. Try another one.',
};

const PICTURE_HEIGHT = 200;
const exampleGuide = getGuide('strawberry-fields');

const openSettings = { label: 'Open Settings', onPress: () => void Linking.openSettings() };

export function PhotoScreen() {
  const colors = useTheme();
  const router = useRouter();
  const { draft } = usePhotoDraft();
  const artist = usePhotoArtist();
  const { open, opening, problem } = usePhotoSource();
  const isUnfinished = draft !== undefined && draft.savedSetId === undefined;

  return (
    <Screen
      title="Create"
      scroll
      footer={
        <>
          <Button
            label="Choose a photo"
            loading={opening === 'library'}
            disabled={opening === 'camera'}
            onPress={() => void open('library')}
          />
          <Button
            label="Take a photo"
            variant="secondary"
            loading={opening === 'camera'}
            disabled={opening === 'library'}
            onPress={() => void open('camera')}
          />
        </>
      }
    >
      {exampleGuide && (
        <View style={[fullBleed, { backgroundColor: colors.feature }]}>
          <CroppedNails
            guide={exampleGuide}
            height={PICTURE_HEIGHT}
            outlineColor={colors.onFeature}
          />
        </View>
      )}
      <AppText variant="title">Copy nails you love</AppText>
      <AppText>Pick a photo and get its colours, painting steps and outlines in life size.</AppText>
      {problem && (
        <Notice
          tone="problem"
          message={problemMessages[problem]}
          actions={problem === 'camera-refused' ? [openSettings] : []}
        />
      )}
      {isUnfinished && (
        <Notice
          message="Your last photo is still here. Another photo replaces it."
          actions={[{ label: 'Continue with it', onPress: () => router.navigate('/photo/mark') }]}
        />
      )}
      <Advice title="Your photo">{artist?.photoUse ?? 'The photo stays on your phone.'}</Advice>
      <Advice title="Works well">
        One hand, photographed straight on in even light. Flat painted designs with clear edges.
      </Advice>
      <Advice title="Hard to read">
        Strong glitter, chrome, 3D gems, blur and bright reflections.
      </Advice>
      <Advice title="Someone else’s design">
        If another artist made the design, keep your copy for your own practice.
      </Advice>
    </Screen>
  );
}

function Advice({ title, children }: { title: string; children: string }) {
  return (
    <View style={styles.advice}>
      <AppText variant="heading">{title}</AppText>
      <AppText tone="muted">{children}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({ advice: { gap: spacing.xs } });
