import { useRouter } from 'expo-router';
import { Linking, View } from 'react-native';

import { getGuide } from '@/catalogue';
import { AppText, Button, fullBleed, LinkRow, Notice, Screen } from '@/components';
import { CroppedNails } from '@/nail-art';
import { useTheme } from '@/theme';

import { ON_PHONE_ONLY, usePhotoArtist } from './photoArtist';
import { usePhotoDraft } from './PhotoDraftProvider';
import { usePhotoSource, type PhotoSourceProblem } from './usePhotoSource';

const problemMessages: Record<PhotoSourceProblem, string> = {
  'camera-refused':
    'Coat by Coat is not allowed to use the camera. Allow it in Settings, or choose a photo you already have.',
  'camera-failed': 'The camera did not open. Try again, or choose a photo you already have.',
  'library-failed': 'Your photos did not open. Try again.',
  unreadable: 'This photo could not be read. Try another one.',
};

const PICTURE_HEIGHT = 260;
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
      <AppText>Pick a photo. Get the colours and steps.</AppText>
      {problem && (
        <Notice
          tone="problem"
          message={problemMessages[problem]}
          actions={problem === 'camera-refused' ? [openSettings] : []}
        />
      )}
      {isUnfinished && (
        <Notice
          message="You have an unfinished photo."
          actions={[{ label: 'Continue', onPress: () => router.navigate('/photo/mark') }]}
        />
      )}
      <View>
        <AppText variant="caption" tone="muted">
          {(artist?.photoUse ?? ON_PHONE_ONLY).summary}
        </AppText>
        <LinkRow title="Photo tips and privacy" onPress={() => router.navigate('/photo/tips')} />
      </View>
    </Screen>
  );
}
