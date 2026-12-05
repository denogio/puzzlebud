// The crossword's sheet code, built on the shared codes in packages/core.
// Six characters, 30 bits, read from the top, laid out like the word
// search's (docs/DECISIONS.md, 7):
//
//   3 bits   level, 0 Easy to 4 Expert
//   3 bits   theme, its place in THEMES (new themes go last)
//   2 bits   the words' language, its place in WORD_LANGS (new ones go last)
//  22 bits   the seed
//
// The words are the puzzle, so their language is in the code: the code alone
// rebuilds the sheet, its clues and its facit. The page's language only
// changes the words around the puzzle (title, headings, task).

import { LEVELS } from './levels.ts';
import { sheetCode } from '../../../packages/core/src/code.ts';
import type { Level } from './levels.ts';

/** The themes, in code order. One for now; new themes go last. */
export const THEMES = ['everyday'] as const;
export type ThemeKey = typeof THEMES[number];

/** The languages there are word lists for, in code order. New ones go last. */
export const WORD_LANGS = ['da', 'en'] as const;
export type WordLang = typeof WORD_LANGS[number];

export interface CrosswordSheet {
  level: Level;
  theme: ThemeKey;
  wordLang: WordLang;
  seed: number;
}

export const CODE = sheetCode<CrosswordSheet>({
  tool: 'crossword',
  fields: [
    { key: 'level', values: LEVELS, bits: 3 },
    { key: 'theme', values: THEMES, bits: 3 },
    { key: 'wordLang', values: WORD_LANGS, bits: 2 }
  ],
  seedBits: 22
});
