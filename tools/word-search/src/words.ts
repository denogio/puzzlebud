// The word lists. They live in the tool's locale files, one list per theme
// and language under "words.<theme>", lowercase and separated by spaces, with
// the filler's alphabet under "words.alphabet". So the page carries them
// offline with the rest of the texts, and a new language brings its own
// lists the same way it brings its own sentences (docs/DECISIONS.md, 7).
//
// The order of a list is part of the sheet: a code made from the list draws
// the words in the list's order. Changing a list changes the sheets made
// from it, so the lists are changed rarely and on purpose.

import { lookup } from '../../../packages/core/src/i18n.ts';
import { blockedWords } from './blocklist.ts';
import type { Messages } from '../../../packages/core/src/i18n.ts';
import type { WordSource } from './engine.ts';
import type { ThemeKey } from './code.ts';

/** A plain list in a locale file: 'hund kat ...' -> ['HUND', 'KAT', ...]. */
export function listOf(messages: Messages, key: string, lang: string): string[] {
  const text = lookup(messages, key);
  if (typeof text !== 'string') throw new Error(`no word list ${key} in ${lang}`);
  return text.split(/\s+/).filter(Boolean).map((w) => w.toLocaleUpperCase(lang));
}

/** What the engine needs for a theme in one language. Never falls back to another language. */
export function wordSource(messages: Messages, theme: ThemeKey, lang: string): WordSource {
  return {
    words: listOf(messages, `words.${theme}`, lang),
    alphabet: listOf(messages, 'words.alphabet', lang).join(''),
    blocked: blockedWords()
  };
}
