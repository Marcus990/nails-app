import { validateGuide } from '@/domain/validateGuide';

import { filterGuides, getGuide, guides, themes } from './index';
import { anchorPoints, isOnNail } from './testing/markBounds';

/** Step text that names a colour itself would be wrong once someone changes that colour. */
const COLOUR_WORDS =
  /\b(red|pink|rose|peach|orange|yellow|gold|cream|green|blue|navy|teal|purple|lilac|plum|brown|amber|honey|espresso|nude|champagne|white|silver|grey|black)\b/i;

const FINISHING_STEP = 'top-coat';

describe.each(guides.map((guide) => [guide.title, guide] as const))('%s', (_, guide) => {
  const layers = guide.nails.flatMap((nail) => nail.layers);

  it('passes validation', () => {
    expect(validateGuide(guide)).toEqual([]);
  });

  it('is a themed catalogue guide with five different fingers', () => {
    expect(guide.source).toBe('catalogue');
    expect(themes.map(({ id }) => id)).toContain(guide.theme);
    expect(new Set(guide.nails.map(({ finger }) => finger)).size).toBe(5);
  });

  it('has four to seven steps that end with the top coat', () => {
    expect(guide.steps.length).toBeGreaterThanOrEqual(4);
    expect(guide.steps.length).toBeLessThanOrEqual(7);
    expect(guide.steps[guide.steps.length - 1]?.id).toBe(FINISHING_STEP);
  });

  it('draws something in every step except the finishing one', () => {
    const painted = new Set(layers.map(({ stepId }) => stepId));
    const expected = guide.steps.map(({ id }) => id).filter((id) => id !== FINISHING_STEP);
    expect(expected.filter((id) => !painted.has(id))).toEqual([]);
  });

  it('names colours only by their swatch', () => {
    const texts = guide.steps.flatMap(({ title, instruction, tip = '' }) => [
      title,
      instruction,
      tip,
    ]);
    const withoutReferences = texts.map((text) => text.replace(/\{[^}]+\}/g, ''));
    expect(withoutReferences.filter((text) => COLOUR_WORDS.test(text))).toEqual([]);
  });

  it('uses every colour in a palette of three to six', () => {
    const used = new Set(layers.map(({ swatchId }) => swatchId));
    expect(guide.swatches.filter(({ id }) => !used.has(id))).toEqual([]);
    expect(guide.swatches.length).toBeGreaterThanOrEqual(3);
    expect(guide.swatches.length).toBeLessThanOrEqual(6);
  });

  it('keeps its marks on the nail', () => {
    const strays = layers.filter(({ mark }) => !anchorPoints(mark).every(isOnNail));
    expect(strays).toEqual([]);
  });
});

describe('catalogue', () => {
  it('has unique ids', () => {
    const ids = guides.map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('finds a guide by id', () => {
    expect(getGuide('cherry-milk')?.title).toBe('Cherry Milk');
    expect(getGuide('missing')).toBeUndefined();
  });

  it('returns every guide without a filter', () => {
    expect(filterGuides()).toEqual(guides);
    expect(filterGuides({})).toEqual(guides);
  });

  it('filters by theme and by difficulty', () => {
    const sweet = filterGuides({ theme: 'sweet' });
    expect(sweet.length).toBeGreaterThan(0);
    expect(sweet.every(({ theme }) => theme === 'sweet')).toBe(true);
    const easy = filterGuides({ difficulty: 'easy' });
    expect(easy.length).toBeGreaterThan(0);
    expect(easy.every(({ difficulty }) => difficulty === 'easy')).toBe(true);
  });

  it('combines filters and allows an empty result', () => {
    const easySweet = filterGuides({ theme: 'sweet', difficulty: 'easy' });
    expect(easySweet).toEqual(
      guides.filter((guide) => guide.theme === 'sweet' && guide.difficulty === 'easy'),
    );
    expect(filterGuides({ theme: 'sweet', difficulty: 'advanced' })).toEqual([]);
  });
});

describe('themes', () => {
  it('lists each theme once, and each has a guide', () => {
    expect(new Set(themes.map(({ id }) => id)).size).toBe(themes.length);
    expect(themes.filter(({ id }) => filterGuides({ theme: id }).length === 0)).toEqual([]);
  });
});
