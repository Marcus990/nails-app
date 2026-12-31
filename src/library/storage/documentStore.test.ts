import { MemoryStore } from '../testing/memoryStore';
import { createDocumentStore } from './documentStore';
import type { KeyValueStore } from './keyValueStore';
import type { DocumentDefinition } from './readDocument';

const KEY = 'words';
const NOW = '2026-01-02T03:04:05.000Z';
const BACKUP_KEY = `${KEY}.backup.${NOW}`;

/** Version 1 stored one string, version 2 a list, version 3 a list inside an object. */
const words: DocumentDefinition<{ words: string[] }> = {
  key: KEY,
  version: 3,
  initial: { words: [] },
  migrations: {
    1: (data) => String(data).split(' '),
    2: (data) => ({ words: data }),
  },
  parse(data) {
    const list = (data as { words?: unknown }).words;
    if (!Array.isArray(list)) return undefined;
    const valid = list.filter((word) => typeof word === 'string');
    return { data: { words: valid }, complete: valid.length === list.length };
  },
};

const stored = (version: unknown, data: unknown) => JSON.stringify({ version, data });
const open = (store: KeyValueStore) => createDocumentStore(store, words, () => new Date(NOW));
const add = (word: string) => (data: { words: string[] }) => ({ words: [...data.words, word] });
const flush = () => new Promise<void>((resolve) => setImmediate(() => resolve()));

describe('loading', () => {
  it('starts with the initial data and writes nothing on first run', async () => {
    const store = new MemoryStore();
    const document = open(store);
    expect(document.getSnapshot().status).toBe('loading');
    await document.load();
    expect(document.getSnapshot()).toEqual({ status: 'ready', data: { words: [] } });
    expect(store.items.size).toBe(0);
  });

  it.each([
    ['one version old', stored(2, ['a', 'b'])],
    ['two versions old', stored(1, 'a b')],
    ['current', stored(3, { words: ['a', 'b'] })],
  ])('reads data that is %s', async (_name, raw) => {
    const document = open(new MemoryStore({ [KEY]: raw }));
    await document.load();
    expect(document.getSnapshot()).toEqual({ status: 'ready', data: { words: ['a', 'b'] } });
  });

  it.each([
    ['unreadable', 'not JSON', '{"version":3,'],
    ['unreadable', 'not a document', '"hello"'],
    ['unreadable', 'JSON null', 'null'],
    ['unreadable', 'without a valid version', stored('3', { words: [] })],
    ['unreadable', 'without a migration', stored(0, 'a')],
    ['unreadable', 'the wrong shape', stored(3, { words: 'a' })],
    ['unreadable', 'something the parser throws on', stored(3, null)],
    ['newer-version', 'from a newer app', stored(4, { words: ['a'] })],
  ])('backs up %s data (%s) and starts fresh', async (reason, _name, raw) => {
    const store = new MemoryStore({ [KEY]: raw });
    const document = open(store);
    await document.load();
    expect(document.getSnapshot()).toEqual({
      status: 'ready',
      data: { words: [] },
      recovery: { reason, backupKey: BACKUP_KEY },
    });
    expect(store.items.get(BACKUP_KEY)).toBe(raw);
  });

  it('keeps the valid part of partly damaged data and backs up the original', async () => {
    const raw = stored(3, { words: ['a', 7, 'b'] });
    const store = new MemoryStore({ [KEY]: raw });
    const document = open(store);
    await document.load();
    expect(document.getSnapshot().data).toEqual({ words: ['a', 'b'] });
    expect(document.getSnapshot().recovery?.reason).toBe('partial');
    expect(store.items.get(BACKUP_KEY)).toBe(raw);
  });

  it('reports a recovery once, not again on the next launch', async () => {
    const store = new MemoryStore({ [KEY]: 'broken' });
    const first = open(store);
    await first.load();
    first.dismissRecovery();
    expect(first.getSnapshot().recovery).toBeUndefined();

    const second = open(store);
    await second.load();
    expect(second.getSnapshot().recovery).toBeUndefined();
  });

  it('leaves damaged data in place when the backup cannot be written', async () => {
    const store = new MemoryStore({ [KEY]: 'broken' });
    store.failNextWrite();
    const document = open(store);
    await document.load();
    expect(document.getSnapshot().status).toBe('error');
    expect(store.items.get(KEY)).toBe('broken');
  });

  it('reports a failed read, refuses changes, and can retry', async () => {
    const raw = stored(3, { words: ['a'] });
    const store = new MemoryStore({ [KEY]: raw });
    store.failNextRead(new Error('Locked'));
    const document = open(store);
    await document.load();
    expect(document.getSnapshot()).toMatchObject({ status: 'error', loadError: Error('Locked') });
    expect(() => document.update(add('b'))).toThrow('before it has loaded');
    expect(store.items.get(KEY)).toBe(raw);

    await document.load();
    expect(document.getSnapshot()).toEqual({ status: 'ready', data: { words: ['a'] } });
  });

  it('reads once when loaded twice at the same time', async () => {
    const store = new MemoryStore();
    const getItem = jest.spyOn(store, 'getItem');
    const document = open(store);
    await Promise.all([document.load(), document.load()]);
    await document.load();
    expect(getItem).toHaveBeenCalledTimes(1);
  });
});

describe('saving', () => {
  /** A store whose writes finish only when the test says so. */
  function slowStore() {
    const written: string[][] = [];
    const finish: (() => void)[] = [];
    const store: KeyValueStore = {
      getItem: async () => null,
      setItem: (_key, value) =>
        new Promise((resolve) => {
          written.push(JSON.parse(value).data.words);
          finish.push(resolve);
        }),
    };
    return { store, written, finish };
  }

  it('waits for each write, then saves the latest data', async () => {
    const { store, written, finish } = slowStore();
    const document = open(store);
    await document.load();

    ['a', 'b', 'c'].forEach((word) => document.update(add(word)));
    await flush();
    expect(written).toEqual([['a']]);

    finish[0]!();
    await flush();
    expect(written).toEqual([['a'], ['a', 'b', 'c']]);

    finish[1]!();
    await flush();
    expect(written).toHaveLength(2);
  });

  it('does not write when a change returns the same data', async () => {
    const store = new MemoryStore();
    const setItem = jest.spyOn(store, 'setItem');
    const document = open(store);
    await document.load();
    document.update((data) => data);
    await flush();
    expect(setItem).not.toHaveBeenCalled();
  });

  it('keeps a change that could not be saved, reports it, and can retry', async () => {
    const store = new MemoryStore();
    const document = open(store);
    await document.load();
    store.failNextWrite(new Error('Disk full'));
    document.update(add('a'));
    await flush();
    expect(document.getSnapshot()).toMatchObject({
      status: 'ready',
      data: { words: ['a'] },
      saveError: Error('Disk full'),
    });

    document.retrySave();
    await flush();
    expect(document.getSnapshot().saveError).toBeUndefined();
    expect(store.items.get(KEY)).toBe(stored(3, { words: ['a'] }));
  });

  it('clears the error when a later change saves', async () => {
    const store = new MemoryStore();
    const document = open(store);
    await document.load();
    store.failNextWrite();
    document.update(add('a'));
    document.update(add('b'));
    await flush();
    expect(document.getSnapshot().saveError).toBeUndefined();
    expect(store.items.get(KEY)).toBe(stored(3, { words: ['a', 'b'] }));
  });
});
