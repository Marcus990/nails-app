import type { KeyValueStore } from '../storage/keyValueStore';

/** An in-memory store for tests. `failNext*` makes the next call of that kind reject once. */
export class MemoryStore implements KeyValueStore {
  readonly items: Map<string, string>;
  private readError?: Error;
  private writeError?: Error;

  constructor(items: Record<string, string> = {}) {
    this.items = new Map(Object.entries(items));
  }

  failNextRead(error = new Error('Cannot read')) {
    this.readError = error;
  }

  failNextWrite(error = new Error('Disk full')) {
    this.writeError = error;
  }

  async getItem(key: string) {
    const error = this.readError;
    this.readError = undefined;
    if (error) throw error;
    return this.items.get(key) ?? null;
  }

  async setItem(key: string, value: string) {
    const error = this.writeError;
    this.writeError = undefined;
    if (error) throw error;
    this.items.set(key, value);
  }
}
