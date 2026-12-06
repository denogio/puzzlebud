// The word search in the browser. The page, the rail, the URL, the language,
// print and export come from packages/core; this file says what a word search
// sheet is and how a child plays it on screen: dragging from the first to the
// last letter of a word rings it. Every word it shows comes from t() or from
// the word lists in the locale files. The screen draws in the design's
// colours; print, PDF and PNG draw the same sheet with mono: true, in black
// and white only (docs/DECISIONS.md, no. 9).

import { startTool, readLocales } from '../../../packages/core/src/app.ts';
import { pickLang } from '../../../packages/core/src/i18n.ts';
import { hashFor } from '../../../packages/core/src/url.ts';
import { generate, cellsOf } from './engine.ts';
import { LEVELS } from './levels.ts';
import { CODE, THEMES, WORD_LANGS } from './code.ts';
import { drawSheet, lineBetween } from './sheet.ts';
import { wordSource } from './words.ts';
import type { App, DrawOpts } from '../../../packages/core/src/app.ts';
import type { Ctx } from '../../../packages/core/src/sheet.ts';
import type { WordSearch } from './engine.ts';
import type { WordSheet, WordLang } from './code.ts';
import type { WordLayout } from './sheet.ts';

type WordApp = App<WordSheet, WordSearch>;

const LOCALES = readLocales();
const isWordLang = (lang: string): lang is WordLang => (WORD_LANGS as readonly string[]).includes(lang);

// What the child has found on screen, and the line being dragged.
const play = { found: new Set<number>(), from: -1, to: -1, dragging: false, picked: false };

function makeSheet(sheet: WordSheet): WordSearch {
  return generate(sheet.level, sheet.seed, wordSource(LOCALES[sheet.wordLang]!, sheet.theme, sheet.wordLang));
}

function draw(ctx: Ctx, w: number, h: number, { print, sheet, puzzle, code, pal, showSolution, t, lang }: DrawOpts<WordSheet, WordSearch>): WordLayout | undefined {
  return drawSheet(ctx, w, h, {
    puzzle, level: sheet.level, theme: sheet.theme, wordLang: sheet.wordLang, code, pal, t, lang, print, showSolution, mono: print,
    found: print ? new Set() : play.found,
    drag: !print && play.dragging && play.from >= 0 ? { from: play.from, to: play.to } : null
  });
}

// A new theme or a new language for the words is a new sheet with the same
// seed. The shared page redraws an option without making the sheet again, so
// the sheet is reloaded from its own link, the way a pasted link is.
function rebuild(app: WordApp): void {
  const hash = `lang=${app.lang}&${hashFor({ code: CODE.encode(app.sheet), facit: app.facit })}`;
  history.replaceState(null, '', location.pathname + location.search + '#' + hash);
  window.dispatchEvent(new HashChangeEvent('hashchange'));
}

// ---------------------------------------------------------------- play

function cellAt(app: WordApp, clientX: number, clientY: number): number {
  const L = app.layout as WordLayout | null;
  if (!L) return -1;
  const rect = app.canvas.getBoundingClientRect();
  const x = (clientX - rect.left) * (app.canvas.width / rect.width);
  const y = (clientY - rect.top) * (app.canvas.height / rect.height);
  const c = Math.floor((x - L.gridX) / L.cell), r = Math.floor((y - L.gridY) / L.cell);
  if (c < 0 || r < 0 || c >= L.cols || r >= L.rows) return -1;
  return r * L.cols + c;
}

function finish(app: WordApp): void {
  const ws = app.puzzle;
  const from = play.from, to = play.to;
  play.dragging = false;
  play.from = play.to = -1;
  if (!ws || from < 0 || to < 0 || from === to) { app.redraw(); return; }
  const t = app.t;
  const ends = `${from},${to}`, back = `${to},${from}`;
  const hit = ws.words.findIndex((p) => {
    const cells = cellsOf(p, p.word.length, ws.cols);
    const key = `${cells[0]},${cells[cells.length - 1]}`;
    return key === ends || key === back;
  });
  if (hit < 0) app.say(t('play.miss'));
  else if (play.found.has(hit)) app.say(t('play.already', { word: ws.words[hit]!.word }));
  else {
    play.found.add(hit);
    const left = ws.words.length - play.found.size;
    app.say(left ? t('play.found', { word: ws.words[hit]!.word, count: left }) : t('play.allFound', { count: ws.words.length }));
  }
  app.redraw();
}

function setup(app: WordApp): void {
  const canvas = app.canvas;
  canvas.addEventListener('pointerdown', (e) => {
    const k = cellAt(app, e.clientX, e.clientY);
    if (k < 0) return;
    e.preventDefault();
    play.dragging = true;
    play.from = play.to = k;
    try { canvas.setPointerCapture(e.pointerId); } catch { /* older browsers */ }
    app.redraw();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!play.dragging || !app.puzzle) return;
    const k = cellAt(app, e.clientX, e.clientY);
    // Only straight lines and true slants: the ring snaps to the last cell on one.
    if (k >= 0 && k !== play.to && (k === play.from || lineBetween(app.puzzle.cols, play.from, k))) {
      play.to = k;
      app.redraw();
    }
  });
  canvas.addEventListener('pointerup', () => { if (play.dragging) finish(app); });
  canvas.addEventListener('pointercancel', () => { play.dragging = false; play.from = play.to = -1; app.redraw(); });
  // The language picker: the words follow the page's language (see onLang).
  // Heard in the capture phase, before the shared page acts on it.
  document.addEventListener('change', (e) => { if ((e.target as HTMLElement).id === 'lang') play.picked = true; }, true);
}

function reset(): void {
  play.found = new Set();
  play.dragging = false;
  play.from = play.to = -1;
}

// ---------------------------------------------------------------- the tool

// A fresh page makes its words in the language it speaks.
const startLang = pickLang({ search: location.search, hash: location.hash, languages: navigator.languages || [navigator.language], supported: Object.keys(LOCALES) });

startTool<WordSheet, WordSearch>({
  code: CODE,
  levels: LEVELS,
  defaultLevel: 'medium',
  levelSize: (lvl) => `${lvl.cols} × ${lvl.rows}`,
  defaults: { theme: 'animals', wordLang: isWordLang(startLang) ? startLang : 'en' },
  options: [
    { key: 'theme', type: 'select', label: 'option.theme', choices: (t) => THEMES.map((key) => ({ value: key, label: t(`theme.${key}`) })) },
    { key: 'wordLang', type: 'select', label: 'option.wordLang', choices: (t) => WORD_LANGS.map((key) => ({ value: key, label: t(`wordLang.${key}`) })) }
  ],
  generate: makeSheet,
  draw,
  stats: [
    { label: 'stat.work', lead: true, value: (ws) => ws.stats.work },
    { label: 'stat.words', value: (ws) => ws.words.length },
    { label: 'stat.falseStarts', value: (ws) => ws.stats.falseStarts }
  ],
  intro: (app) => app.t('play.intro'),
  setup,
  reset,
  onOption(_key, app) { rebuild(app); },
  // Picking another language makes the words follow it: a new sheet in that
  // language, same level, theme and seed. A link that names a language keeps
  // the words its code was made with.
  onLang(app) {
    const picked = play.picked;
    play.picked = false;
    if (picked && isWordLang(app.lang) && app.sheet.wordLang !== app.lang) {
      app.sheet = { ...app.sheet, wordLang: app.lang };
      rebuild(app);
    } else app.intro();
  }
});
