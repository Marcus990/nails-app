import type { KeyValueStore } from './keyValueStore';

/** `complete` is false when some of the stored data had to be left out. */
export type Parsed<T> = { data: T; complete: boolean };

export type DocumentDefinition<T> = {
  key: string;
  /** Raise this when the stored shape changes, and add a migration from the previous version. */
  version: number;
  initial: T;
  /** `migrations[n]` turns data of version n into data of version n + 1. */
  migrations: Readonly<Record<number, (data: unknown) => unknown>>;
  /** Checks data of the current version. Returns undefined when nothing in it is usable. */
  parse: (data: unknown) => Parsed<T> | undefined;
};

/**
 * - `unreadable`: the stored data was damaged, so the document started fresh.
 * - `newer-version`: it was written by a newer version of the app, so the document started fresh.
 * - `partial`: some of it was damaged; the rest was kept.
 */
export type RecoveryReason = 'unreadable' | 'newer-version' | 'partial';

/** Stored data that could not be used in full. The original is kept unchanged under `backupKey`. */
export type Recovery = { reason: RecoveryReason; backupKey: string };

type Outcome<T> = { data: T; problem?: RecoveryReason };

export function serialise<T>(definition: DocumentDefinition<T>, data: T): string {
  return JSON.stringify({ version: definition.version, data });
}

function parseEnvelope(raw: string): { version: number; data: unknown } | undefined {
  const value: unknown = JSON.parse(raw);
  if (typeof value !== 'object' || value === null) return undefined;
  if (!('version' in value) || !('data' in value)) return undefined;
  const { version, data } = value;
  return typeof version === 'number' && Number.isInteger(version) ? { version, data } : undefined;
}

function migrate<T>(definition: DocumentDefinition<T>, from: number, data: unknown): unknown {
  let migrated = data;
  for (let version = from; version < definition.version; version += 1) {
    const step = definition.migrations[version];
    if (!step) throw new Error(`No migration from version ${version} of ${definition.key}`);
    migrated = step(migrated);
  }
  return migrated;
}

function interpret<T>(definition: DocumentDefinition<T>, raw: string): Outcome<T> {
  const unreadable: Outcome<T> = { data: definition.initial, problem: 'unreadable' };
  try {
    const envelope = parseEnvelope(raw);
    if (!envelope) return unreadable;
    if (envelope.version > definition.version)
      return { data: definition.initial, problem: 'newer-version' };

    const parsed = definition.parse(migrate(definition, envelope.version, envelope.data));
    if (!parsed) return unreadable;
    return parsed.complete ? { data: parsed.data } : { data: parsed.data, problem: 'partial' };
  } catch {
    // Invalid JSON and failed migrations are damaged data. The caller keeps a backup and reports it.
    return unreadable;
  }
}

/**
 * Reads a document. Data that cannot be used in full is copied to a backup key before the usable part
 * replaces it. Rejects when the store fails, in which case the stored data has not been replaced.
 */
export async function readDocument<T>(
  store: KeyValueStore,
  definition: DocumentDefinition<T>,
  now: () => Date,
): Promise<{ data: T; recovery?: Recovery }> {
  const raw = await store.getItem(definition.key);
  if (raw === null) return { data: definition.initial };

  const { data, problem } = interpret(definition, raw);
  if (!problem) return { data };

  const backupKey = `${definition.key}.backup.${now().toISOString()}`;
  await store.setItem(backupKey, raw);
  await store.setItem(definition.key, serialise(definition, data));
  return { data, recovery: { reason: problem, backupKey } };
}
