// The word lists and their clues. They live in the tool's locale files under
// "words.<id>": { "word": "kat", "clue": "...", "level": "1" }. The id is the
// same thing in every language (and the drawing's id), so both languages have
// the same ids. level is how hard the text clue is: 1 plain, 2 a little
// thought, 3 a small riddle. The page carries the locale files offline, like
// the word search's lists (docs/DECISIONS.md, 7 and 9).
//
// The order of the list is part of the sheet: a code made from the list
// draws the words in the list's order. Changing a list changes the sheets
// made from it, so the lists are changed rarely and on purpose.

import { PICTURED } from './pictures.ts';
import type { Messages } from '../../../packages/core/src/i18n.ts';
import type { Entry } from './engine.ts';

export interface WordData { word: string; clue: string; level: string }

/** The raw list in a locale file: id -> word, clue and level. */
export function wordData(messages: Messages, lang: string): Record<string, WordData> {
  const words = messages.words;
  if (!words || typeof words !== 'object') throw new Error(`no word list in ${lang}`);
  return words as unknown as Record<string, WordData>;
}

/** What the engine draws from, in the list's order, the words in capitals. */
export function entriesOf(messages: Messages, lang: string): Entry[] {
  return Object.entries(wordData(messages, lang)).map(([id, d]) => ({
    id,
    word: d.word.toLocaleUpperCase(lang),
    level: Number(d.level),
    picture: PICTURED.includes(id)
  }));
}

/** The clue sentence for a word id, in the words' language. */
export function clueOf(messages: Messages, lang: string, id: string): string {
  const d = wordData(messages, lang)[id];
  if (!d) throw new Error(`no word ${id} in ${lang}`);
  return d.clue;
}
