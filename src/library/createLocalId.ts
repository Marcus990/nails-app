const RADIX = 36;

/** An id that is unique on this phone: the time, then random characters. Not for use as a secret. */
export function createLocalId(): string {
  const random = Math.random().toString(RADIX).slice(2);
  return `${Date.now().toString(RADIX)}-${random}`;
}
