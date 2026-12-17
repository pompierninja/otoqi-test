const WHITE_SPACE = /\s+/;
const DECOMPOSED = 'NFD';
const NOT_A_LETTER_OR_DIGIT = /[^\p{L}\p{N}]/gu;

/** A search's words, each written as search_text holds the text: search_key() in TypeScript. */
export function searchKeys(q: string): string[] {
  return q
    .split(WHITE_SPACE)
    .map((word) => word.normalize(DECOMPOSED).replace(NOT_A_LETTER_OR_DIGIT, '').toLowerCase())
    .filter((key) => key !== '');
}
