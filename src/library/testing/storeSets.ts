import AsyncStorage from '@react-native-async-storage/async-storage';

import { buildGuide } from '@/domain/testing/buildGuide';
import type { SavedSet } from '@/domain/types';

import { setsDocument } from '../setsDocument';
import { serialise } from '../storage/readDocument';

/** A saved set for tests, made from the guide of `buildGuide`. */
export function buildSet(overrides: Partial<SavedSet> = {}): SavedSet {
  return {
    id: 'set-1',
    guide: buildGuide(),
    completedStepIds: [],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

/** Puts sets on the "phone" before an app under test starts. */
export async function storeSets(sets: readonly SavedSet[]): Promise<void> {
  await AsyncStorage.setItem(setsDocument.key, serialise(setsDocument, sets));
}

/** Puts data on the "phone" that no version of the app can read. */
export async function storeDamagedSets(): Promise<void> {
  await AsyncStorage.setItem(setsDocument.key, 'damaged');
}

/** The sets as they are on the "phone" now. */
export async function readStoredSets(): Promise<readonly SavedSet[]> {
  const raw = await AsyncStorage.getItem(setsDocument.key);
  return raw === null ? [] : JSON.parse(raw).data;
}
