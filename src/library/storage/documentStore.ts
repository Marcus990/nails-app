import type { KeyValueStore } from './keyValueStore';
import { readDocument, serialise, type DocumentDefinition, type Recovery } from './readDocument';

export type DocumentStatus = 'loading' | 'ready' | 'error';

export type DocumentSnapshot<T> = {
  status: DocumentStatus;
  /** The initial data until the status is `ready`. */
  data: T;
  /** Why loading failed. Nothing can be changed until a retry succeeds. */
  loadError?: Error;
  /** Why the latest change is not on the phone yet. It is still in memory. */
  saveError?: Error;
  /** Set when stored data was damaged or unknown, until dismissed. */
  recovery?: Recovery;
};

export type DocumentStore<T> = {
  getSnapshot: () => DocumentSnapshot<T>;
  subscribe: (listener: () => void) => () => void;
  /** Loads the stored data. Does nothing while loading or once loaded, so it also serves as a retry. */
  load: () => Promise<void>;
  /** Applies a change at once and saves it in the background. Throws unless the status is `ready`. */
  update: (change: (data: T) => T) => void;
  retrySave: () => void;
  dismissRecovery: () => void;
};

function toError(reason: unknown): Error {
  return reason instanceof Error ? reason : new Error(String(reason));
}

/** One stored document held in memory. The memory copy is the truth; the phone catches up. */
export function createDocumentStore<T>(
  store: KeyValueStore,
  definition: DocumentDefinition<T>,
  now: () => Date,
): DocumentStore<T> {
  let snapshot: DocumentSnapshot<T> = { status: 'loading', data: definition.initial };
  let loading: Promise<void> | undefined;
  let saving = false;
  let unsaved = false;
  const listeners = new Set<() => void>();

  function set(changes: Partial<DocumentSnapshot<T>>) {
    snapshot = { ...snapshot, ...changes };
    listeners.forEach((listener) => listener());
  }

  async function read() {
    if (snapshot.status === 'error') set({ status: 'loading', loadError: undefined });
    try {
      set({ status: 'ready', ...(await readDocument(store, definition, now)) });
    } catch (reason) {
      set({ status: 'error', loadError: toError(reason) });
    }
  }

  /** Writes one version at a time. Changes made during a write are saved together after it. */
  async function save() {
    unsaved = true;
    if (saving) return;
    saving = true;
    while (unsaved) {
      unsaved = false;
      try {
        await store.setItem(definition.key, serialise(definition, snapshot.data));
        if (snapshot.saveError) set({ saveError: undefined });
      } catch (reason) {
        set({ saveError: toError(reason) });
      }
    }
    saving = false;
  }

  return {
    getSnapshot: () => snapshot,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    load() {
      if (snapshot.status === 'ready') return Promise.resolve();
      loading ??= read().finally(() => {
        loading = undefined;
      });
      return loading;
    },
    update(change) {
      if (snapshot.status !== 'ready')
        throw new Error(`Cannot change ${definition.key} before it has loaded`);
      const data = change(snapshot.data);
      if (data === snapshot.data) return;
      set({ data });
      void save();
    },
    retrySave() {
      if (snapshot.saveError) void save();
    },
    dismissRecovery() {
      if (snapshot.recovery) set({ recovery: undefined });
    },
  };
}
