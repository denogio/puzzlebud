// The word search's sheet code, built on the shared codes in packages/core.
// Six characters, 30 bits, read from the top:
//
//   3 bits   level, 0 Easy to 4 Expert
//   3 bits   theme, its place in THEMES (new themes go last)
//   2 bits   the words' language, its place in WORD_LANGS (new ones go last)
//  22 bits   the seed
//
// Unlike the maze, the language changes the sheet: the words are Danish or
// English. So the words' language is in the code, and the code alone rebuilds
// the sheet and its facit (docs/DECISIONS.md, section 7). The language the
// page speaks is still printed beside the code and carried in the link; it
// only changes the words around the puzzle (title, task, list heading).

import { LEVELS } from './levels.ts';
import { sheetCode } from '../../../packages/core/src/code.ts';
import type { Level } from './levels.ts';

/** The themes, in code order. New themes go last, so old codes keep their theme. */
export const THEMES = ['animals', 'food', 'nature'] as const;
export type ThemeKey = typeof THEMES[number];

/** The languages there are word lists for, in code order. New ones go last. */
export const WORD_LANGS = ['da', 'en'] as const;
export type WordLang = typeof WORD_LANGS[number];

export interface WordSheet {
  level: Level;
  theme: ThemeKey;
  wordLang: WordLang;
  seed: number;
}

export const CODE = sheetCode<WordSheet>({
  tool: 'word-search',
  fields: [
    { key: 'level', values: LEVELS, bits: 3 },
    { key: 'theme', values: THEMES, bits: 3 },
    { key: 'wordLang', values: WORD_LANGS, bits: 2 }
  ],
  seedBits: 22
});
