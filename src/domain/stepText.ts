import type { Step, Swatch } from './types';

/**
 * Step text refers to a colour by its swatch id in braces: "Paint a curved {cherry} tip." It is
 * turned into words only when it is shown, so it names the right colour after a swatch is changed.
 */
const REFERENCE = /\{([^{}]+)\}/g;
/** A reference with the article right before it, if there is one. */
const ARTICLE_AND_REFERENCE = /(?:\b(an?) )?\{([^{}]+)\}/gi;
/** What comes before the first word of a sentence: nothing, or the end of another sentence. */
const SENTENCE_START = /(?:^|[.!?]["'”’)]*\s)\s*$/;

/** Names are written like "Cherry red". Names with more capitals, like "Big Apple Red", are proper names. */
function midSentence(name: string): string {
  const rest = name.slice(1);
  return rest === rest.toLowerCase() ? name.charAt(0).toLowerCase() + rest : name;
}

function capitalise(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Keeps the capital of "A" at the start of a sentence. */
function articleFor(name: string, written: string): string {
  const article = /^[aeiou]/i.test(name) ? 'an' : 'a';
  return /^A/.test(written) ? capitalise(article) : article;
}

/**
 * Step text in words, with the current name of every colour it refers to. "a" and "an" right before a
 * colour follow its name. Text without references is returned as it is.
 */
export function stepText(text: string, swatches: readonly Swatch[]): string {
  return text.replace(
    ARTICLE_AND_REFERENCE,
    (_match, article: string | undefined, id: string, position: number) => {
      const name = swatches.find((swatch) => swatch.id === id)?.name ?? id;
      if (article) return `${articleFor(name, article)} ${midSentence(name)}`;
      const startsSentence = SENTENCE_START.test(text.slice(0, position));
      return startsSentence ? capitalise(name) : midSentence(name);
    },
  );
}

/** Problems with the colours a step refers to. */
export function stepTextProblems(
  { title, instruction, tip = '' }: Pick<Step, 'title' | 'instruction' | 'tip'>,
  swatchIds: readonly string[],
): string[] {
  const texts = [title, instruction, tip];
  const ids = texts.flatMap((text) => [...text.matchAll(REFERENCE)].map((match) => match[1] ?? ''));
  const unknown = [...new Set(ids)].filter((id) => !swatchIds.includes(id));
  const hasStrayBrace = texts.some((text) => /[{}]/.test(text.replace(REFERENCE, '')));
  return [
    ...unknown.map((id) => `refers to unknown swatch "${id}"`),
    ...(hasStrayBrace ? ['has a brace that is not part of a colour reference'] : []),
  ];
}
