/** Adds an opacity from 0 to 1 to a #RRGGBB colour. */
export function withAlpha(hex: string, opacity: number): string {
  const alpha = Math.round(Math.min(1, Math.max(0, opacity)) * 255);
  return `${hex}${alpha.toString(16).padStart(2, '0').toUpperCase()}`;
}
