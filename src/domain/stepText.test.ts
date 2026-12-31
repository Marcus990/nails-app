import { stepText, stepTextProblems } from './stepText';
import type { Swatch } from './types';

const swatch = (id: string, name: string): Swatch => ({ id, name, hex: '#000000' });
const swatches = [
  swatch('cherry', 'Cherry red'),
  swatch('leaf', 'Olive'),
  swatch('brand', 'Big Apple Red'),
  swatch('yolk', 'Egg-yolk yellow'),
];

describe('stepText', () => {
  it.each([
    ['Add the {cherry} tips', 'Add the cherry red tips'],
    ['{cherry} goes on first.', 'Cherry red goes on first.'],
    ['Let it dry. {cherry} is next! {leaf}?', 'Let it dry. Cherry red is next! Olive?'],
    ['One point: {cherry}, then {yolk}.', 'One point: cherry red, then egg-yolk yellow.'],
    ['Use {brand} here.', 'Use Big Apple Red here.'],
    ['Paint a {leaf} leaf and an {cherry} dot.', 'Paint an olive leaf and a cherry red dot.'],
    ['A {leaf} dot. A {cherry} dot.', 'An olive dot. A cherry red dot.'],
    ['Paint a small {leaf} leaf.', 'Paint a small olive leaf.'],
    ['Paint a banana {leaf}.', 'Paint a banana olive.'],
  ])('writes "%s" as "%s"', (text, words) => expect(stepText(text, swatches)).toBe(words));

  it('follows a colour that was changed', () => {
    const changed = [swatch('cherry', 'Aubergine')];
    expect(stepText('Paint a {cherry} tip.', changed)).toBe('Paint an aubergine tip.');
  });

  it('leaves plain text from older sets as it is', () => {
    const text = 'Paint a curved red tip. A thin coat is enough.';
    expect(stepText(text, swatches)).toBe(text);
  });

  it('never shows braces, even for an unknown colour', () => {
    expect(stepText('Add {gold}.', swatches)).toBe('Add gold.');
  });

  it('inserts names literally', () => {
    expect(stepText('Use {x}.', [swatch('x', '$& {cherry}')])).toBe('Use $& {cherry}.');
  });
});

describe('stepTextProblems', () => {
  const step = { title: 'Tips', instruction: 'Paint {cherry}.' };

  it('accepts plain text and known colours', () => {
    expect(stepTextProblems({ ...step, tip: 'Let it dry.' }, ['cherry'])).toEqual([]);
  });

  it('reports each unknown colour once, wherever it is used', () => {
    const text = { title: 'Add {gold}', instruction: 'Paint {gold}.', tip: 'More {navy}?' };
    expect(stepTextProblems(text, ['cherry'])).toEqual([
      'refers to unknown swatch "gold"',
      'refers to unknown swatch "navy"',
    ]);
  });

  it.each(['Paint {cherry.', 'Paint cherry}.', 'Paint {}.', 'Paint {{cherry}}.'])(
    'reports the stray brace in "%s"',
    (instruction) => {
      expect(stepTextProblems({ ...step, instruction }, ['cherry'])).toEqual([
        'has a brace that is not part of a colour reference',
      ]);
    },
  );
});
