import { featuredGuide, guides } from '.';

const DAY = 24 * 60 * 60 * 1000;
const after = (days: number) => new Date(days * DAY);

describe('featuredGuide', () => {
  it('stays the same for a week and then changes', () => {
    const first = featuredGuide(guides, after(0));
    expect(featuredGuide(guides, after(6.9))).toBe(first);
    expect(featuredGuide(guides, after(7))).not.toBe(first);
  });

  it('gives every guide a turn', () => {
    const shown = guides.map((_, week) => featuredGuide(guides, after(week * 7)));
    expect(new Set(shown).size).toBe(guides.length);
  });

  it('has none without guides', () => {
    expect(featuredGuide([], after(0))).toBeUndefined();
  });
});
