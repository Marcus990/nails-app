import { polishDistance } from './color';
import type { DetailSettings } from './detailSettings';
import { UNKNOWN } from './grid';
import type { SampledNail } from './sampleNail';
import type { Lab } from './types';

/** More starting colours than any design needs; similar ones are merged afterwards. */
const MAX_SEEDS = 16;
const MAX_ITERATIONS = 12;
/** Similar cells are grouped into Lab cubes of this size, so clustering cost is bounded. */
const BIN_SIZE = 3;
/** Lab difference to a neighbour at which a cell counts half: it is probably an edge blend. */
const EDGE_CONTRAST = 6;
/** Two colours fade into each other if the step where they meet is below this share of their gap. */
const FADE_STEP = 0.4;
/** Fewer touching cells than this say nothing about the edge between two colours. */
const MIN_CONTACT = 12;
/**
 * Two colours are one polish in changing light only if they share nails over at least this part of
 * the rarer one. A little shine on a navy nail can look like the blue of another nail.
 */
const MIN_OVERLAP = 0.5;

type WeightedColor = { lab: Lab; weight: number };
/** A colour with the number of cells it covers on each nail. */
type SpreadColor = WeightedColor & { cells: readonly number[] };

function labAt(values: Float32Array, cell: number): Lab {
  return [values[cell * 3] ?? 0, values[cell * 3 + 1] ?? 0, values[cell * 3 + 2] ?? 0];
}

function averageOf(colors: WeightedColor[]): WeightedColor {
  let weight = 0;
  const sum = [0, 0, 0] as [number, number, number];
  colors.forEach((color) => {
    weight += color.weight;
    sum[0] += color.lab[0] * color.weight;
    sum[1] += color.lab[1] * color.weight;
    sum[2] += color.lab[2] * color.weight;
  });
  return { lab: [sum[0] / weight, sum[1] / weight, sum[2] / weight], weight };
}

function contrastBetween({ lab, trusted }: SampledNail, cell: number, neighbor: number): number {
  if (trusted[neighbor] !== 1) return 0;
  return (
    Math.abs((lab[cell * 3] ?? 0) - (lab[neighbor * 3] ?? 0)) +
    Math.abs((lab[cell * 3 + 1] ?? 0) - (lab[neighbor * 3 + 1] ?? 0)) +
    Math.abs((lab[cell * 3 + 2] ?? 0) - (lab[neighbor * 3 + 2] ?? 0))
  );
}

/** Largest colour change to a neighbour. High on edges, where the camera mixes two polishes. */
export function edgeContrast(nail: SampledNail, cell: number): number {
  return Math.max(
    contrastBetween(nail, cell, cell - 1),
    contrastBetween(nail, cell, cell + 1),
    contrastBetween(nail, cell, cell - nail.width),
    contrastBetween(nail, cell, cell + nail.width),
  );
}

/** 1 on flat colour, falling towards 0 on edges. */
function flatness(nail: SampledNail, cell: number): number {
  return 1 / (1 + (edgeContrast(nail, cell) / EDGE_CONTRAST) ** 2);
}

/** Falls back to every cell on the nail when none can be trusted, as on very narrow shapes. */
function usableCells(nail: SampledNail): Uint8Array {
  return nail.trusted.includes(1) ? nail.trusted : nail.mask;
}

function binColors(nails: SampledNail[]): WeightedColor[] {
  const bins = new Map<number, WeightedColor[]>();
  nails.forEach((nail) => {
    usableCells(nail).forEach((usable, cell) => {
      if (usable !== 1) return;
      const lab = labAt(nail.lab, cell);
      // Lab stays within -128 to 127, so eight bits per axis make a unique key.
      const key = lab.reduce((sum, value) => sum * 256 + Math.round(value / BIN_SIZE) + 128, 0);
      const color = { lab, weight: flatness(nail, cell) };
      const bin = bins.get(key);
      if (bin) bin.push(color);
      else bins.set(key, [color]);
    });
  });
  return [...bins.values()].map(averageOf);
}

function nearestIndex(colors: readonly Lab[], lab: Lab): number {
  let nearest = 0;
  let shortest = Infinity;
  colors.forEach((color, index) => {
    const distance = polishDistance(color, lab);
    if (distance >= shortest) return;
    shortest = distance;
    nearest = index;
  });
  return nearest;
}

/** Starts at the most common colour, then keeps adding the most common, least covered one. */
function chooseSeeds(bins: WeightedColor[], minDistance: number): Lab[] {
  const seeds: Lab[] = [];
  const distances = bins.map(() => Infinity);
  while (seeds.length < MAX_SEEDS) {
    let best = -1;
    let bestScore = 0;
    bins.forEach((bin, index) => {
      const distance = distances[index] ?? 0;
      if (distance < minDistance) return;
      const score = bin.weight * (distance === Infinity ? 1 : distance ** 2);
      if (score <= bestScore) return;
      bestScore = score;
      best = index;
    });
    const seed = bins[best]?.lab;
    if (!seed) break;
    seeds.push(seed);
    bins.forEach((bin, index) => {
      distances[index] = Math.min(distances[index] ?? 0, polishDistance(bin.lab, seed));
    });
  }
  return seeds;
}

/** K-means over the bins. Clusters that end up empty are dropped. */
function cluster(bins: WeightedColor[], seeds: Lab[]): WeightedColor[] {
  let clusters: WeightedColor[] = seeds.map((lab) => ({ lab, weight: 0 }));
  let previous = '';
  for (let iteration = 0; iteration < MAX_ITERATIONS; iteration++) {
    const centers = clusters.map(({ lab }) => lab);
    const members: WeightedColor[][] = centers.map(() => []);
    const assignment = bins.map((bin) => {
      const index = nearestIndex(centers, bin.lab);
      members[index]?.push(bin);
      return index;
    });
    clusters = members.filter((group) => group.length > 0).map(averageOf);
    const signature = assignment.join();
    if (signature === previous) break;
    previous = signature;
  }
  return clusters;
}

/** The colour change where two clusters touch, summed over all touching cells. */
type Contact = {
  count: number;
  step: [number, number, number];
  /** The nails on which they touch. */
  nails: ReadonlySet<number>;
};

const contactKey = (from: number, to: number) => from * MAX_SEEDS + to;

function addContact(contacts: Map<number, Contact>, key: number, added: Contact, sign: 1 | -1) {
  const contact = contacts.get(key) ?? { count: 0, step: [0, 0, 0], nails: new Set() };
  contact.count += added.count;
  contact.nails = new Set([...contact.nails, ...added.nails]);
  contact.step = [
    contact.step[0] + sign * added.step[0],
    contact.step[1] + sign * added.step[1],
    contact.step[2] + sign * added.step[2],
  ];
  contacts.set(key, contact);
}

/** Measured over four cells, so that a slightly soft photo still shows its painted edges. */
function measureContacts(nails: SampledNail[], nailLabels: Uint8Array[]): Map<number, Contact> {
  const contacts = new Map<number, Contact>();
  nails.forEach(({ width, lab }, nail) => {
    const labels = nailLabels[nail] ?? new Uint8Array();
    const touched = new Set([nail]);
    for (let cell = 0; cell < labels.length; cell++) {
      for (const stride of [1, width]) {
        const next = cell + stride;
        const from = labels[cell] ?? UNKNOWN;
        const to = labels[next] ?? UNKNOWN;
        if (from === to || from === UNKNOWN || to === UNKNOWN) continue;
        // Leaves out the narrow blends along painted edges, which are not where two colours meet.
        if (labels[cell - stride] !== from || labels[next + stride] !== to) continue;
        const before = labAt(lab, cell - stride);
        const after = labAt(lab, next + stride);
        const step: Contact['step'] = [
          after[0] - before[0],
          after[1] - before[1],
          after[2] - before[2],
        ];
        // Stored from the lower to the higher index, so opposite sides of a shape add up.
        const key = from < to ? contactKey(from, to) : contactKey(to, from);
        addContact(contacts, key, { count: 1, step, nails: touched }, from < to ? 1 : -1);
      }
    }
  });
  return contacts;
}

const sumOf = (values: readonly number[]) => values.reduce((sum, value) => sum + value, 0);

/** Whether two colours appear side by side, in similar amounts, on the nails where they touch. */
function overlaps(first: SpreadColor, second: SpreadColor, { nails }: Contact): boolean {
  const shared = sumOf(
    [...nails].map((nail) => Math.min(first.cells[nail] ?? 0, second.cells[nail] ?? 0)),
  );
  return shared >= MIN_OVERLAP * Math.min(sumOf(first.cells), sumOf(second.cells));
}

function fades({ lab: first }: SpreadColor, { lab: second }: SpreadColor, contact: Contact) {
  if (contact.count < MIN_CONTACT) return false;
  const gap = [second[0] - first[0], second[1] - first[1], second[2] - first[2]] as const;
  const gapSquared = gap[0] ** 2 + gap[1] ** 2 + gap[2] ** 2;
  // Only the part of the step that leads from one colour to the other matters.
  const along =
    (contact.step[0] * gap[0] + contact.step[1] * gap[1] + contact.step[2] * gap[2]) /
    contact.count;
  return along < FADE_STEP * gapSquared;
}

function joinColors(first: SpreadColor, second: SpreadColor): SpreadColor {
  const cells = first.cells.map((count, nail) => count + (second.cells[nail] ?? 0));
  return { ...averageOf([first, second]), cells };
}

/** Repeatedly joins the closest pair of clusters that count as the same polish. */
function mergeSimilar(
  nails: SampledNail[],
  clusters: WeightedColor[],
  settings: DetailSettings,
): WeightedColor[] {
  const centers = clusters.map(({ lab }) => lab);
  const labels = nails.map((nail) => labelCells(nail, centers));
  const contacts = measureContacts(nails, labels);
  const merged = new Map<number, SpreadColor>(
    clusters.map((color, index) => [
      index,
      {
        ...color,
        cells: labels.map((nail) => nail.filter((label) => label === index).length),
      },
    ]),
  );
  const isOnePolish = (into: number, first: SpreadColor, from: number, second: SpreadColor) => {
    const contact = contacts.get(contactKey(into, from));
    return (
      contact !== undefined && fades(first, second, contact) && overlaps(first, second, contact)
    );
  };
  for (;;) {
    let closest: { from: number; into: number } | undefined;
    let shortest = Infinity;
    merged.forEach((first, into) =>
      merged.forEach((second, from) => {
        if (from <= into) return;
        const distance = polishDistance(first.lab, second.lab);
        if (distance >= shortest) return;
        const isSame =
          distance < settings.mergeDistance ||
          (distance < settings.fadeDistance && isOnePolish(into, first, from, second));
        if (!isSame) return;
        shortest = distance;
        closest = { from, into };
      }),
    );
    if (!closest) return [...merged.values()];

    const { from, into } = closest;
    const [kept, joined] = [merged.get(into), merged.get(from)];
    if (kept && joined) merged.set(into, joinColors(kept, joined));
    merged.delete(from);
    merged.forEach((_, other) => {
      if (other === into) return;
      const contact = contacts.get(contactKey(Math.min(from, other), Math.max(from, other)));
      if (!contact) return;
      // Turning `from` into `into` can swap which of the two has the lower index.
      const sign = from < other === into < other ? 1 : -1;
      addContact(contacts, contactKey(Math.min(into, other), Math.max(into, other)), contact, sign);
    });
  }
}

/** Finds the polishes used across all nails together. Equal input always gives equal output. */
export function findPalette(nails: SampledNail[], settings: DetailSettings): Lab[] {
  const bins = binColors(nails);
  const clusters = cluster(bins, chooseSeeds(bins, settings.mergeDistance / 2));
  return mergeSimilar(nails, clusters, settings).map(({ lab }) => lab);
}

/** Index of the nearest palette colour for each trusted cell, and `UNKNOWN` elsewhere. */
export function labelCells(nail: SampledNail, palette: readonly Lab[]): Uint8Array {
  return usableCells(nail).map((usable, cell) =>
    usable === 1 ? nearestIndex(palette, labAt(nail.lab, cell)) : UNKNOWN,
  );
}
