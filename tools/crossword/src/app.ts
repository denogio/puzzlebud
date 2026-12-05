// The crossword in the browser. The page, the rail, the URL, the language,
// print and export come from packages/core; this file says what a crossword
// sheet is. The screen draws in the design's colours; print, PDF and PNG draw
// the same sheet with mono: true, in black and white only (docs/DECISIONS.md,
// 10). Every word it shows comes from t() or from the word lists in the
// locale files.

import { startTool, readLocales } from '../../../packages/core/src/app.ts';
import { pickLang } from '../../../packages/core/src/i18n.ts';
import { hashFor } from '../../../packages/core/src/url.ts';
import { generate, textWork } from './engine.ts';
import { CODE, THEMES, WORD_LANGS } from './code.ts';
import { drawSheet } from './sheet.ts';
import { entriesOf, clueOf } from './words.ts';
import { offeredLevels, allDrawn } from './pictures.ts';
import type { App, DrawOpts } from '../../../packages/core/src/app.ts';
import type { Ctx } from '../../../packages/core/src/sheet.ts';
import type { Crossword } from './engine.ts';
import type { CrosswordSheet, WordLang } from './code.ts';
import type { CrosswordLayout } from './sheet.ts';

type CrosswordApp = App<CrosswordSheet, Crossword>;

const LOCALES = readLocales();
const isWordLang = (lang: string): lang is WordLang => (WORD_LANGS as readonly string[]).includes(lang);
// The picture levels wait for their drawings (src/pictures.ts).
const LEVELS = offeredLevels();
let picked = false;

function makeSheet(sheet: CrosswordSheet): Crossword {
  return generate(sheet.level, sheet.seed, entriesOf(LOCALES[sheet.wordLang]!, sheet.wordLang));
}

function draw(ctx: Ctx, w: number, h: number, { print, sheet, puzzle, code, pal, showSolution, t, lang }: DrawOpts<CrosswordSheet, Crossword>): CrosswordLayout | undefined {
  return drawSheet(ctx, w, h, {
    puzzle, level: sheet.level, theme: sheet.theme, wordLang: sheet.wordLang,
    clue: (id) => clueOf(LOCALES[sheet.wordLang]!, sheet.wordLang, id),
    code, pal, t, lang, print, showSolution, mono: print
  });
}

// A new language for the words is a new sheet with the same seed. The shared
// page redraws an option without making the sheet again, so the sheet is
// reloaded from its own link, the way a pasted link is.
function rebuild(app: CrosswordApp): void {
  const hash = `lang=${app.lang}&${hashFor({ code: CODE.encode(app.sheet), facit: app.facit })}`;
  history.replaceState(null, '', location.pathname + location.search + '#' + hash);
  window.dispatchEvent(new HashChangeEvent('hashchange'));
}

// A fresh page makes its words in the language it speaks.
const startLang = pickLang({ search: location.search, hash: location.hash, languages: navigator.languages || [navigator.language], supported: Object.keys(LOCALES) });

startTool<CrosswordSheet, Crossword>({
  code: CODE,
  levels: LEVELS,
  defaultLevel: LEVELS[0]!.key,
  levelSize: (lvl, t) => t('levelInfo.words', { count: lvl.words }),
  defaults: { theme: THEMES[0], wordLang: isWordLang(startLang) ? startLang : 'en' },
  options: [
    { key: 'wordLang', type: 'select', label: 'option.wordLang', choices: (t) => WORD_LANGS.map((key) => ({ value: key, label: t(`wordLang.${key}`) })) }
  ],
  generate: makeSheet,
  draw,
  stats: [
    // A picture level shows text clues until its drawings are there, and
    // then its work is measured with text clues too.
    { label: 'stat.work', lead: true, value: (cw) => (allDrawn() ? cw.stats.work : textWork(cw)) },
    { label: 'stat.words', value: (cw) => cw.words.length },
    { label: 'stat.crossings', value: (cw) => cw.stats.crossings },
    { label: 'stat.unaided', value: (cw) => cw.stats.unaided }
  ],
  intro: (app) => app.t('play.intro'),
  setup() {
    // The language picker: the words follow the page's language (see onLang).
    // Heard in the capture phase, before the shared page acts on it.
    document.addEventListener('change', (e) => { if ((e.target as HTMLElement).id === 'lang') picked = true; }, true);
  },
  onOption(_key, app) { rebuild(app); },
  // Picking another language makes the words follow it: a new sheet in that
  // language, same level and seed. A link that names a language keeps the
  // words its code was made with.
  onLang(app) {
    const was = picked;
    picked = false;
    if (was && isWordLang(app.lang) && app.sheet.wordLang !== app.lang) {
      app.sheet = { ...app.sheet, wordLang: app.lang };
      rebuild(app);
    } else app.intro();
  }
});
