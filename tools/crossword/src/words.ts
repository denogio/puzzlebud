// The word lists and their clues. They live in the tool's locale files under
// "words.<id>": { "word": "kat", "clue": "...", "level": "1" }. The id is the
// same thing in every language (and the drawing's id), so both languages have
// the same ids. level is how hard the text clue is: 1 plain, 2 a little
// thought, 3 a small riddle. The page carries the locale files offline, like
// the word search's lists (docs/DECISIONS.md, 7 and 11).
//
// The order of the list is part of the sheet: a code made from the list
// draws the words in the list's order. Changing a list changes the sheets
// made from it, so the lists are changed rarely and on purpose.
//
// Two words that give each other away never share a sheet. A word gives
// another away when its clue names it: a word in the clue starts with the
// other word or one of its forms ("skyerne" names "sky"), or holds a form of
// four letters or more inside it ("tandpasta" names "tand"). The forms are the
// inflections the word itself does not start: "forms": "bøger" for "bog". The
// engine keeps such pairs apart (Entry.avoid), and also any word that stands
// inside another ("sommer" in "sommerfugl").

import { PICTURED } from './pictures.ts';
import type { Messages } from '../../../packages/core/src/i18n.ts';
import type { Entry } from './engine.ts';

export interface WordData {
  word: string;
  clue: string;
  level: string;
  /** other forms of the word a clue might use, comma separated: "bøger" */
  forms?: string;
}

/** The raw list in a locale file: id -> word, clue and level. */
export function wordData(messages: Messages, lang: string): Record<string, WordData> {
  const words = messages.words;
  if (!words || typeof words !== 'object') throw new Error(`no word list in ${lang}`);
  return words as unknown as Record<string, WordData>;
}

/** The word and its other forms, in lowercase. */
export function formsOf(d: WordData, lang: string): string[] {
  return [d.word, ...(d.forms || '').split(',')].map((f) => f.trim().toLocaleLowerCase(lang)).filter(Boolean);
}

/** The clue's words, in lowercase. */
export function clueWords(clue: string, lang: string): string[] {
  return clue.toLocaleLowerCase(lang).match(/\p{L}+/gu) || [];
}

/** Does the clue name the word (in one of its forms)? */
export function names(clue: string, forms: readonly string[], lang: string): boolean {
  return clueWords(clue, lang).some((w) => forms.some((f) => w.startsWith(f) || (f.length >= 4 && w.includes(f))));
}

/** For every id, the ids whose clue names it or that its clue names. */
export function giveaways(messages: Messages, lang: string): Map<string, string[]> {
  const data = Object.entries(wordData(messages, lang));
  const out = new Map(data.map(([id]) => [id, [] as string[]]));
  for (const [a, da] of data) {
    for (const [b, db] of data) {
      if (a !== b && names(da.clue, formsOf(db, lang), lang)) {
        if (!out.get(a)!.includes(b)) out.get(a)!.push(b);
        if (!out.get(b)!.includes(a)) out.get(b)!.push(a);
      }
    }
  }
  return out;
}

/** What the engine draws from, in the list's order, the words in capitals. */
export function entriesOf(messages: Messages, lang: string): Entry[] {
  const avoid = giveaways(messages, lang);
  return Object.entries(wordData(messages, lang)).map(([id, d]) => ({
    id,
    word: d.word.toLocaleUpperCase(lang),
    level: Number(d.level),
    picture: PICTURED.includes(id),
    avoid: avoid.get(id)!
  }));
}

/** The clue sentence for a word id, in the words' language. */
export function clueOf(messages: Messages, lang: string, id: string): string {
  const d = wordData(messages, lang)[id];
  if (!d) throw new Error(`no word ${id} in ${lang}`);
  return d.clue;
}
