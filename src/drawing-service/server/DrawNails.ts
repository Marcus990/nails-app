import type { DrawingRequest } from '..';

/** Asks a model to redraw the nails. Resolves to its answer, which nobody has checked yet. */
export type DrawNails = (request: DrawingRequest) => Promise<unknown>;
