export type Guard<T> = (value: unknown) => value is T;

/** One guard per property, so adding a property to a type without checking it fails to compile. */
export type Shape<T> = { [Key in keyof T]-?: Guard<T[Key]> };

export const isString: Guard<string> = (value) => typeof value === 'string';
export const isBoolean: Guard<boolean> = (value) => typeof value === 'boolean';
export const isNumber: Guard<number> = (value): value is number => Number.isFinite(value);

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function optional<T>(guard: Guard<T>): Guard<T | undefined> {
  return (value): value is T | undefined => value === undefined || guard(value);
}

export function arrayOf<T>(guard: Guard<T>): Guard<T[]> {
  return (value): value is T[] => Array.isArray(value) && value.every(guard);
}

export function oneOf<T extends string | number>(options: readonly T[]): Guard<T> {
  return (value): value is T => options.some((option) => option === value);
}

/** The members of a string union. The record makes the compiler check that none is missing. */
export function membersOf<T extends string>(members: Record<T, true>): T[] {
  return Object.keys(members) as T[];
}

export function shapeOf<T>(shape: Shape<T>): Guard<T> {
  const guards = Object.entries<Guard<unknown>>(shape);
  return (value): value is T =>
    isRecord(value) && guards.every(([key, guard]) => guard(value[key]));
}
