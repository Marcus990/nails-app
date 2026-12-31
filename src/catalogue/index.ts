import type { Difficulty, Guide, Theme } from '@/domain/types';

import { auraGlow } from './guides/auraGlow';
import { blueberryGingham } from './guides/blueberryGingham';
import { bowSeason } from './guides/bowSeason';
import { checkerHeart } from './guides/checkerHeart';
import { cherryMilk } from './guides/cherryMilk';
import { strawberryFields } from './guides/strawberryFields';

/** Built-in guides in the order the gallery shows them. */
export const guides: readonly Guide[] = [
  cherryMilk,
  bowSeason,
  blueberryGingham,
  strawberryFields,
  auraGlow,
  checkerHeart,
];

export const themes: readonly { id: Theme; name: string }[] = [
  { id: 'sweet', name: 'Sweet' },
  { id: 'retro', name: 'Retro' },
];

export function getGuide(id: string): Guide | undefined {
  return guides.find((guide) => guide.id === id);
}

export type GuideFilter = { theme?: Theme; difficulty?: Difficulty };

/** Returns the guides that match every given field; an empty filter returns them all. */
export function filterGuides({ theme, difficulty }: GuideFilter = {}): Guide[] {
  return guides.filter(
    (guide) =>
      (theme === undefined || guide.theme === theme) &&
      (difficulty === undefined || guide.difficulty === difficulty),
  );
}
