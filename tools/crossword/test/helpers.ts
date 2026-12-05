// What the crossword tests share: the word lists of every language, read
// from the locale files the page carries.
import { toolTexts } from '../../../packages/core/test/helpers.ts';
import { entriesOf } from '../src/words.ts';
import { WORD_LANGS } from '../src/code.ts';
import type { Entry } from '../src/engine.ts';
import type { WordLang } from '../src/code.ts';

export const DIR = new URL('..', import.meta.url).pathname;
export const { locales, t } = await toolTexts(DIR);

export const entriesFor = (lang: WordLang): Entry[] => entriesOf(locales[lang]!, lang);

export const LANGS = WORD_LANGS.map((lang) => ({ lang, entries: entriesFor(lang) }));

export const SEEDS = Array.from({ length: 12 }, (_, i) => ((i + 1) * 2654435761) >>> 10);
