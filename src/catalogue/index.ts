import type { Difficulty, Guide, Theme } from '@/domain/types';

import { auraGlow } from './guides/auraGlow';
import { blueberryGingham } from './guides/blueberryGingham';
import { bowSeason } from './guides/bowSeason';
import { checkerHeart } from './guides/checkerHeart';
import { cherryMilk } from './guides/cherryMilk';
import { daisyMeadow } from './guides/daisyMeadow';
import { goldCountdown } from './guides/goldCountdown';
import { midnightWeb } from './guides/midnightWeb';
import { snowDay } from './guides/snowDay';
import { starChrome } from './guides/starChrome';
import { strawberryFields } from './guides/strawberryFields';
import { tortoiseshell } from './guides/tortoiseshell';

export { featuredGuide } from './featuredGuide';

/** Built-in guides in the order the gallery shows them. */
export const guides: readonly Guide[] = [
  cherryMilk,
  bowSeason,
  midnightWeb,
  blueberryGingham,
  daisyMeadow,
  starChrome,
  snowDay,
  strawberryFields,
  tortoiseshell,
  auraGlow,
  checkerHeart,
  goldCountdown,
];

export const themes: readonly { id: Theme; name: string }[] = [
  { id: 'sweet', name: 'Sweet' },
  { id: 'dark', name: 'Dark' },
  { id: 'retro', name: 'Retro' },
  { id: 'nature', name: 'Nature' },
  { id: 'winter', name: 'Winter' },
  { id: 'party', name: 'Party' },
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
