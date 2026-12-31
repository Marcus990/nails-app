import { hexToLab, labDistance } from './color';
import type { Lab } from './types';

/** Polish colours as people would describe them. Add a row to teach the app a new name. */
const NAMED_COLORS: readonly (readonly [name: string, hex: string])[] = [
  ['White', '#FBFBFA'],
  // Cameras expose white polish below pure white.
  ['White', '#E9E9E9'],
  ['Ivory', '#F7F0E0'],
  ['Cream', '#F3E3C3'],
  ['Milky pink', '#F5D6DA'],
  ['Pale nude', '#F0D9CB'],
  ['Nude', '#DDB69F'],
  ['Beige', '#CDB08E'],
  ['Peach', '#FBC2A0'],
  ['Blush', '#EDB3B5'],
  ['Baby pink', '#F8B9CB'],
  ['Bubblegum pink', '#F587AF'],
  ['Hot pink', '#EC2D87'],
  ['Magenta', '#C2187A'],
  ['Rose', '#D4647C'],
  ['Dusty rose', '#BC8086'],
  ['Mauve', '#A67F94'],
  ['Coral', '#F9745F'],
  ['Red', '#DB1F2E'],
  ['Cherry red', '#B3122D'],
  ['Burgundy', '#6E1428'],
  ['Dark plum', '#43162F'],
  ['Orange', '#F47B20'],
  ['Burnt orange', '#BF5522'],
  ['Terracotta', '#B5654A'],
  ['Mustard', '#D3A02B'],
  ['Yellow', '#F9D836'],
  ['Pale yellow', '#FAEE9F'],
  ['Neon yellow', '#E4F72D'],
  ['Gold', '#C8A04F'],
  ['Champagne', '#E2CDA4'],
  ['Lime green', '#9CCB3B'],
  ['Pistachio', '#C3D8A2'],
  ['Mint', '#B5E5CF'],
  ['Sage', '#9CAF92'],
  ['Olive', '#767537'],
  ['Green', '#2F9B50'],
  ['Emerald', '#0E7355'],
  ['Forest green', '#22462F'],
  ['Turquoise', '#35BFBA'],
  ['Teal', '#127079'],
  ['Baby blue', '#B9DAF0'],
  ['Sky blue', '#6DB6E8'],
  ['Blue', '#2B6BD0'],
  ['Cobalt', '#1C3FB0'],
  ['Denim blue', '#567A9F'],
  ['Navy', '#1B2A4A'],
  ['Periwinkle', '#949FE0'],
  ['Lilac', '#D2BDE6'],
  ['Lavender', '#B093D6'],
  ['Purple', '#7A40A8'],
  ['Deep purple', '#44206B'],
  ['Light grey', '#CBCBCD'],
  ['Silver', '#B2B4B8'],
  ['Grey', '#88898C'],
  ['Charcoal', '#46474B'],
  ['Black', '#151416'],
  ['Taupe', '#9A877A'],
  ['Caramel', '#B67C48'],
  ['Brown', '#744A33'],
  ['Chocolate', '#432A21'],
];

const NAMED_LABS = NAMED_COLORS.map(([name, hex]) => ({ name, lab: hexToLab(hex) }));

function nearestName(color: Lab): string {
  return NAMED_LABS.reduce((best, named) =>
    labDistance(named.lab, color) < labDistance(best.lab, color) ? named : best,
  ).name;
}

/** Names each colour, numbering repeats: "Navy", "Navy 2". */
export function nameColors(colors: readonly Lab[]): string[] {
  const uses = new Map<string, number>();
  return colors.map((color) => {
    const name = nearestName(color);
    const use = (uses.get(name) ?? 0) + 1;
    uses.set(name, use);
    return use === 1 ? name : `${name} ${use}`;
  });
}
