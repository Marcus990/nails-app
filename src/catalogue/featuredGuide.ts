import type { Guide } from '@/domain/types';

const MS_PER_WEEK = 7 * 24 * 60 * 60 * 1000;

/** One guide to put first for a week. Every guide has its turn before one comes back. */
export function featuredGuide(guides: readonly Guide[], now: Date): Guide | undefined {
  return guides[Math.floor(now.getTime() / MS_PER_WEEK) % guides.length];
}
