import type { PolishColour } from '@/library';

import { hexToHsb } from './hsb';

export type Polish = Required<PolishColour>;
export type PolishFamily = { name: string; polishes: readonly Polish[] };

/** Everyday polish shades by colour family, light to dark within each one. */
export const POLISH_FAMILIES: readonly PolishFamily[] = [
  {
    name: 'Reds',
    polishes: [
      { name: 'Poppy', hex: '#E8352E' },
      { name: 'Classic red', hex: '#C8102E' },
      { name: 'Ruby', hex: '#A50E2D' },
      { name: 'Brick', hex: '#9C3A2C' },
      { name: 'Wine', hex: '#6E1428' },
      { name: 'Black cherry', hex: '#3F0D1A' },
    ],
  },
  {
    name: 'Pinks',
    polishes: [
      { name: 'Ballet pink', hex: '#F9DDE1' },
      { name: 'Baby pink', hex: '#F7BFCB' },
      { name: 'Bubblegum pink', hex: '#F48FB1' },
      { name: 'Dusty rose', hex: '#C98A93' },
      { name: 'Hot pink', hex: '#EC3F86' },
      { name: 'Raspberry', hex: '#B3195A' },
    ],
  },
  {
    name: 'Oranges',
    polishes: [
      { name: 'Apricot', hex: '#FBCBA4' },
      { name: 'Peach', hex: '#FFAE86' },
      { name: 'Coral', hex: '#FF7761' },
      { name: 'Tangerine', hex: '#F9822B' },
      { name: 'Burnt orange', hex: '#C8551B' },
      { name: 'Terracotta', hex: '#A8513A' },
    ],
  },
  {
    name: 'Yellows',
    polishes: [
      { name: 'Buttercream', hex: '#FFF0B8' },
      { name: 'Lemon', hex: '#FBE25A' },
      { name: 'Sunflower', hex: '#F6BF26' },
      { name: 'Champagne gold', hex: '#E2C893' },
      { name: 'Gold', hex: '#D0A043' },
      { name: 'Mustard', hex: '#B98A1E' },
    ],
  },
  {
    name: 'Greens',
    polishes: [
      { name: 'Mint', hex: '#BFE8D2' },
      { name: 'Pistachio', hex: '#C5D99A' },
      { name: 'Sage', hex: '#9DB08E' },
      { name: 'Emerald', hex: '#0F8A5F' },
      { name: 'Olive', hex: '#6B7336' },
      { name: 'Forest', hex: '#1F4A36' },
    ],
  },
  {
    name: 'Blues',
    polishes: [
      { name: 'Powder blue', hex: '#C6DDF0' },
      { name: 'Sky blue', hex: '#82BCE8' },
      { name: 'Turquoise', hex: '#2FB5B5' },
      { name: 'Cobalt', hex: '#1F4FC4' },
      { name: 'Denim', hex: '#47658F' },
      { name: 'Navy', hex: '#172549' },
    ],
  },
  {
    name: 'Purples',
    polishes: [
      { name: 'Lavender', hex: '#D9CDF2' },
      { name: 'Lilac', hex: '#BFA2DE' },
      { name: 'Violet', hex: '#7A4FC0' },
      { name: 'Mauve', hex: '#9A7089' },
      { name: 'Orchid', hex: '#B14FA8' },
      { name: 'Aubergine', hex: '#3D1B40' },
    ],
  },
  {
    name: 'Nudes',
    polishes: [
      { name: 'Porcelain', hex: '#F8E9DF' },
      { name: 'Blush nude', hex: '#EBCFC3' },
      { name: 'Beige', hex: '#DDBFA3' },
      { name: 'Caramel', hex: '#BE8A60' },
      { name: 'Mocha', hex: '#87604B' },
      { name: 'Espresso', hex: '#3B241B' },
    ],
  },
  {
    name: 'Neutrals',
    polishes: [
      { name: 'White', hex: '#FFFFFF' },
      { name: 'Milky white', hex: '#FBF6F0' },
      { name: 'Silver', hex: '#C4C9D1' },
      { name: 'Dove grey', hex: '#A3A2A8' },
      { name: 'Charcoal', hex: '#45444C' },
      { name: 'Black', hex: '#111014' },
    ],
  },
];

function isSameColour(first: string, second: string): boolean {
  return first.toUpperCase() === second.toUpperCase();
}

export function findPolish(hex: string): Polish | undefined {
  return POLISH_FAMILIES.flatMap(({ polishes }) => polishes).find((polish) =>
    isSameColour(polish.hex, hex),
  );
}

/**
 * A place in the cone of colours: round it by hue, out from its axis by strength, up by brightness.
 * Unlike the distance between red, green and blue, this keeps dark blues away from greys.
 */
function conePosition(hex: string): [number, number, number] {
  const { hue, saturation, brightness } = hexToHsb(hex);
  const angle = (hue / 180) * Math.PI;
  const strength = (saturation * brightness) / 100;
  return [Math.cos(angle) * strength, Math.sin(angle) * strength, brightness];
}

function distance(first: string, second: string): number {
  const other = conePosition(second);
  return Math.hypot(...conePosition(first).map((value, axis) => value - (other[axis] ?? 0)));
}

/** The family holding the shade closest to a colour, so the picker opens in the right place. */
export function closestFamily(hex: string): string {
  const shades = POLISH_FAMILIES.flatMap(({ name, polishes }) =>
    polishes.map((polish) => ({ family: name, distance: distance(polish.hex, hex) })),
  );
  return shades.reduce((best, shade) => (shade.distance < best.distance ? shade : best)).family;
}
