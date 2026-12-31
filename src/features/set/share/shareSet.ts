import { File, Paths } from 'expo-file-system';
import { isAvailableAsync, shareAsync } from 'expo-sharing';

import type { Guide } from '@/domain/types';

import { drawShareImage } from './drawShareImage';

/** One name for every picture, so each one replaces the last instead of filling up the phone. */
const FILE_NAME = 'coat-by-coat.png';

export type ShareOutcome = 'shared' | 'unavailable';

/** Opens the share sheet with a picture of the set. Rejects when the picture cannot be made. */
export async function shareSet(guide: Guide): Promise<ShareOutcome> {
  if (!(await isAvailableAsync())) return 'unavailable';
  const picture = await drawShareImage(guide);
  const file = new File(Paths.cache, FILE_NAME);
  file.create({ overwrite: true });
  await file.write(picture);
  await shareAsync(file.uri);
  return 'shared';
}
