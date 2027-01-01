/** Why there is no drawing, and the HTTP status that the app gets. */
const statuses = {
  'not-configured': 503,
  'key-refused': 503,
  'limit-reached': 429,
  unavailable: 502,
  'no-drawing': 502,
} as const;

export type ArtistErrorCode = keyof typeof statuses;

export class ArtistError extends Error {
  readonly status: number;

  /** `detail` is for the server's log only, so it must not hold the key or the picture. */
  constructor(
    readonly code: ArtistErrorCode,
    readonly detail = '',
  ) {
    super(code);
    this.name = 'ArtistError';
    this.status = statuses[code];
  }
}
