import { hexToLab, labDistance } from './color';
import type { Lab } from './types';

/** A polish as someone saw it on one nail. `hex` is `#RRGGBB`. */
export type SeenPolish = { name: string; hex: string };

/**
 * How far apart (`labDistance`) two sightings of one polish may be. AI models that read a photo
 * again put a polish of the same name at most about 15 away nine times out of ten, while two
 * polishes in one answer can be as close as 9. So a shared name allows more.
 */
const MAX_DISTANCE_SAME_NAME = 20;
const MAX_DISTANCE_OTHER_NAME = 8;

type Sighting = SeenPolish & { nail: number; lab: Lab };
type Group = readonly Sighting[];

const keyOf = (name: string) => name.trim().toLowerCase();

const shareName = (first: Group, second: Group) =>
  first.some(({ name }) => second.some((other) => keyOf(other.name) === keyOf(name)));

/** The largest distance between members of two groups, or undefined when they must stay apart. */
function distanceBetween(first: Group, second: Group): number | undefined {
  const pairs = first.flatMap((one) => second.map((other) => [one, other] as const));
  // Seen side by side on one nail, they were told apart.
  if (pairs.some(([one, other]) => one.nail === other.nail)) return undefined;
  const distance = Math.max(...pairs.map(([one, other]) => labDistance(one.lab, other.lab)));
  const limit = shareName(first, second) ? MAX_DISTANCE_SAME_NAME : MAX_DISTANCE_OTHER_NAME;
  return distance <= limit ? distance : undefined;
}

function closestPair(groups: readonly Group[]): [Group, Group] | undefined {
  let closest: [Group, Group] | undefined;
  let shortest = Infinity;
  groups.forEach((first, index) =>
    groups.slice(index + 1).forEach((second) => {
      const distance = distanceBetween(first, second);
      if (distance === undefined || distance >= shortest) return;
      shortest = distance;
      closest = [first, second];
    }),
  );
  return closest;
}

function groupSightings(sightings: readonly Sighting[]): Group[] {
  let groups: Group[] = sightings.map((sighting) => [sighting]);
  for (let pair = closestPair(groups); pair; pair = closestPair(groups)) {
    const [kept, joined] = pair;
    groups = groups
      .filter((group) => group !== joined)
      .map((group) => (group === kept ? [...kept, ...joined] : group));
  }
  return groups;
}

/** The member nearest to all others, so that one odd reading does not decide the colour. */
function mostTypical(group: Group): SeenPolish | undefined {
  const spread = ({ lab }: Sighting) =>
    group.reduce((sum, other) => sum + labDistance(lab, other.lab), 0);
  return [...group].sort((first, second) => spread(first) - spread(second))[0];
}

function uniqueName(name: string, taken: ReadonlySet<string>): string {
  let unique = name;
  for (let count = 2; taken.has(keyOf(unique)); count++) unique = `${name} ${count}`;
  return unique;
}

export type MatchedPolishes = {
  /** Every polish once, with a name of its own. */
  colors: SeenPolish[];
  /** For each nail, the shared name of each name that was used on it. */
  names: ReadonlyMap<string, string>[];
};

/** Finds the polishes that nails share when each nail was read without seeing the others. */
export function matchPolishes(nails: readonly (readonly SeenPolish[])[]): MatchedPolishes {
  const sightings = nails.flatMap((polishes, nail) =>
    polishes.map((polish) => ({ ...polish, nail, lab: hexToLab(polish.hex) })),
  );
  const names = nails.map(() => new Map<string, string>());
  const taken = new Set<string>();
  const colors = groupSightings(sightings).flatMap((group) => {
    const typical = mostTypical(group);
    if (!typical) return [];
    const name = uniqueName(typical.name, taken);
    taken.add(keyOf(name));
    group.forEach((member) => names[member.nail]?.set(member.name, name));
    return [{ name, hex: typical.hex }];
  });
  return { colors, names };
}
