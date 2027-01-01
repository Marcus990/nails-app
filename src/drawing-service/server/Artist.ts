import type { Picture } from '..';
import type { Positions } from './positions';

/** Something to ask a model about one or more pictures. */
export type Question = {
  instructions: string;
  pictures: { name: string; picture: Picture }[];
  /** Comes after the pictures. */
  task: string;
  /** JSON Schema of the answer. Not every company accepts limits on numbers and lengths. */
  schema: (options: { withLimits: boolean }) => object;
};

/** A company's AI model. What to ask it is up to `drawNails` and `findNails`. */
export type Artist = {
  positions: Positions;
  /** Resolves to the model's JSON, which nobody has checked yet. Rejects with an `ArtistError`. */
  ask: (question: Question) => Promise<unknown>;
};
