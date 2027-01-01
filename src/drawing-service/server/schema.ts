/** Pieces of JSON Schema that the questions share. */
export const text = { type: 'string' };

export const oneOfTexts = (options: readonly string[]) => ({ type: 'string', enum: [...options] });

export const object = (properties: Record<string, unknown>, optional: readonly string[] = []) => ({
  type: 'object',
  properties,
  required: Object.keys(properties).filter((name) => !optional.includes(name)),
  additionalProperties: false,
});

/**
 * Limits on numbers and lengths help a model, but Claude refuses a schema that has them. The app
 * checks them in any case.
 */
export const limitsIf = (withLimits: boolean) => (values: Record<string, number>) =>
  withLimits ? values : {};

/** Two numbers, in the order that the model's `Positions` ask for. */
export const pointSchema = (withLimits: boolean) => ({
  type: 'array',
  items: { type: 'number' },
  ...limitsIf(withLimits)({ minItems: 2, maxItems: 2 }),
});
