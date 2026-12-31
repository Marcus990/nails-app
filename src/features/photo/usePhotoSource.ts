import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';

import { PhotoAnalysisError, preparePhoto } from '@/photo-analysis';

import { usePhotoDraft } from './PhotoDraftProvider';

export type PhotoSource = 'library' | 'camera';
export type PhotoSourceProblem =
  'camera-refused' | 'camera-failed' | 'library-failed' | 'unreadable';

const OPTIONS: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1 };

const failures = { library: 'library-failed', camera: 'camera-failed' } as const;

/** Opens the system picker, which needs no permission, or the camera, which does. */
async function askForPhoto(source: PhotoSource): Promise<string | 'camera-refused' | undefined> {
  if (source === 'library') {
    const { assets } = await ImagePicker.launchImageLibraryAsync(OPTIONS);
    return assets?.[0]?.uri;
  }
  const { granted } = await ImagePicker.requestCameraPermissionsAsync();
  if (!granted) return 'camera-refused';
  const { assets } = await ImagePicker.launchCameraAsync(OPTIONS);
  return assets?.[0]?.uri;
}

/** Gets a photo from the user, starts a draft with it and opens the next step. */
export function usePhotoSource() {
  const router = useRouter();
  const { dispatch } = usePhotoDraft();
  const [opening, setOpening] = useState<PhotoSource>();
  const [problem, setProblem] = useState<PhotoSourceProblem>();
  /** Set at once, unlike state, so a second tap cannot open a second picker. */
  const isOpening = useRef(false);

  const open = async (source: PhotoSource) => {
    if (isOpening.current) return;
    isOpening.current = true;
    setOpening(source);
    setProblem(undefined);
    try {
      const answer = await askForPhoto(source);
      if (answer === 'camera-refused') {
        setProblem('camera-refused');
      } else if (answer !== undefined) {
        const photo = await preparePhoto(answer);
        dispatch({ type: 'photoChosen', id: `photo-${Date.now()}`, photo });
        router.navigate('/photo/mark');
      }
    } catch (error) {
      setProblem(error instanceof PhotoAnalysisError ? 'unreadable' : failures[source]);
    } finally {
      isOpening.current = false;
      setOpening(undefined);
    }
  };

  return { open, opening, problem };
}
