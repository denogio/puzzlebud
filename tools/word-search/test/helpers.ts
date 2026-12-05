// What the word search tests share: the word lists of every language and
// theme, read from the locale files the page carries.
import { toolTexts } from '../../../packages/core/test/helpers.ts';
import { wordSource } from '../src/words.ts';
import { THEMES, WORD_LANGS } from '../src/code.ts';
import type { WordSource } from '../src/engine.ts';
import type { ThemeKey, WordLang } from '../src/code.ts';

export const DIR = new URL('..', import.meta.url).pathname;
export const { locales, t } = await toolTexts(DIR);

export const sourceFor = (theme: ThemeKey, lang: WordLang): WordSource => wordSource(locales[lang]!, theme, lang);

/** Every theme in every language. */
export const COMBOS = WORD_LANGS.flatMap((lang) => THEMES.map((theme) => ({ lang, theme, src: sourceFor(theme, lang) })));

export const SEEDS = Array.from({ length: 12 }, (_, i) => ((i + 1) * 2654435761) >>> 10);
