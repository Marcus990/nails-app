import {
  createContext,
  use,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';

import type { SavedSet, Settings } from '@/domain/types';

import {
  createLibrary,
  type Library,
  type LibraryDependencies,
  type SetActions,
} from './createLibrary';
import { createLocalId } from './createLocalId';
import type { Sets } from './sets';
import type { DocumentSnapshot, DocumentStore } from './storage/documentStore';
import { asyncStorageStore } from './storage/keyValueStore';

const LibraryContext = createContext<Library | undefined>(undefined);

type LibraryProviderProps = Partial<LibraryDependencies> & { children: ReactNode };

/** Loads saved sets and settings. The dependencies are read once, when the provider mounts. */
export function LibraryProvider({
  children,
  storage = asyncStorageStore,
  now = () => new Date(),
  createId = createLocalId,
}: LibraryProviderProps) {
  const [library] = useState(() => createLibrary({ storage, now, createId }));

  useEffect(() => {
    void library.sets.load();
    void library.settings.load();
  }, [library]);

  return <LibraryContext value={library}>{children}</LibraryContext>;
}

function useLibraryContext(): Library {
  const library = use(LibraryContext);
  if (!library) throw new Error('useLibrary and useSettings need a LibraryProvider above them');
  return library;
}

/** Loading and saving state, shared by both hooks. */
type DocumentState = Omit<DocumentSnapshot<unknown>, 'data'> & {
  /** Loads again after `status` became `error`. */
  retryLoad: () => void;
  /** Saves again after `saveError`. */
  retrySave: () => void;
  dismissRecovery: () => void;
};

function useDocument<T>(document: DocumentStore<T>): [T, DocumentState] {
  const snapshot = useSyncExternalStore(document.subscribe, document.getSnapshot);
  return useMemo(() => {
    const { data, ...state } = snapshot;
    const { load, retrySave, dismissRecovery } = document;
    return [data, { ...state, retryLoad: () => void load(), retrySave, dismissRecovery }];
  }, [document, snapshot]);
}

export type UseLibrary = DocumentState &
  SetActions & {
    /** Newest first. Empty until `status` is `ready`. */
    sets: Sets;
    getSet: (setId: string) => SavedSet | undefined;
  };

/** Saved sets. The actions throw unless `status` is `ready`. */
export function useLibrary(): UseLibrary {
  const library = useLibraryContext();
  const [sets, state] = useDocument(library.sets);
  return useMemo(
    () => ({
      ...state,
      ...library.setActions,
      sets,
      getSet: (setId) => sets.find((set) => set.id === setId),
    }),
    [library, sets, state],
  );
}

export type UseSettings = DocumentState & {
  /** The defaults until `status` is `ready`. */
  settings: Settings;
  /** Throws when a value is invalid or `status` is not `ready`. */
  updateSettings: (changes: Partial<Settings>) => void;
};

export function useSettings(): UseSettings {
  const library = useLibraryContext();
  const [settings, state] = useDocument(library.settings);
  return useMemo(
    () => ({ ...state, settings, updateSettings: library.updateSettings }),
    [library, settings, state],
  );
}
