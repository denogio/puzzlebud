// The word search engine. Pure TypeScript: no DOM and no texts of its own.
// All randomness goes through createRng(seed), so the same level, seed and
// words always give the same sheet.
//
//   generate(level, seed, { words, alphabet, blocked }) -> WordSearch
//
// words      the theme's word list in the sheet's language, in capitals
// alphabet   the letters the filler may use, in capitals (Danish has Æ Ø Å)
// blocked    words the filler must never spell, in any direction, in any of
//            the languages (see blocklist.ts)
//
// The words, the alphabet and the order of the list decide the sheet, so the
// sheet code carries the theme and the words' language (see code.ts).
//
// What the engine promises (verify() checks it, the tests run it):
// - every word on the list stands in the grid exactly once, counted in all
//   eight directions, so a word can never be found in two places
// - every word runs in one of the level's directions
// - no blocked word can be read anywhere, in any direction, except inside one
//   of the sheet's own words read along that word
// - every cell holds a letter of the alphabet or of the words

import { createRng } from '../../../packages/core/src/rng.ts';
import type { Rng } from '../../../packages/core/src/rng.ts';
import type { Level, DirKey } from './levels.ts';

export const DIRS: Record<DirKey, readonly [number, number]> = {
  E: [0, 1], S: [1, 0], SE: [1, 1], NE: [-1, 1],
  W: [0, -1], N: [-1, 0], NW: [-1, -1], SW: [1, -1]
};
export const ALL_DIRS = Object.keys(DIRS) as DirKey[];
export const BACKWARD: readonly DirKey[] = ['W', 'N', 'NW', 'SW'];
export const SLANTED: readonly DirKey[] = ['SE', 'NE', 'NW', 'SW'];

// The line a direction runs along: a word may cross another, but never lie on
// top of it along the same line.
const AXIS: Record<DirKey, number> = { E: 0, W: 0, S: 1, N: 1, SE: 2, NW: 2, NE: 3, SW: 3 };

export interface WordSource {
  words: readonly string[];
  alphabet: string;
  blocked: readonly string[];
}

/** A word laid in the grid: from its first letter at (row, col), along dir. */
export interface Placed {
  word: string;
  row: number;
  col: number;
  dir: DirKey;
}

export interface SearchStats {
  /** the simulated search work for the whole sheet (see searchWork) */
  work: number;
  /** cells holding a word's first letter that are not where the word starts, summed over the words */
  falseStarts: number;
  /** false starts that read two or more letters of the word before going wrong */
  nearMisses: number;
  words: number;
  backward: number;
  slanted: number;
  crossings: number;
}

export interface WordSearch {
  cols: number;
  rows: number;
  /** row by row, one letter per cell */
  grid: string[];
  /** in the order they were laid; the sheet sorts them for the list */
  words: Placed[];
  decoys: Placed[];
  stats: SearchStats;
}

export function cellsOf(p: { row: number; col: number; dir: DirKey }, len: number, cols: number): number[] {
  const [dr, dc] = DIRS[p.dir];
  const out: number[] = [];
  for (let i = 0; i < len; i++) out.push((p.row + dr * i) * cols + p.col + dc * i);
  return out;
}

// ---------------------------------------------------------------- reading the grid

interface Grid { cols: number; rows: number; grid: string[] }

/** Every place a word can be read, in any direction, as cell lists (a palindrome counts once). */
export function occurrences(g: Grid, word: string, dirs: readonly DirKey[] = ALL_DIRS): number[][] {
  const seen = new Set<string>();
  const out: number[][] = [];
  const n = word.length;
  for (let r = 0; r < g.rows; r++) {
    for (let c = 0; c < g.cols; c++) {
      if (g.grid[r * g.cols + c] !== word[0]) continue;
      for (const d of dirs) {
        const [dr, dc] = DIRS[d];
        const er = r + dr * (n - 1), ec = c + dc * (n - 1);
        if (er < 0 || er >= g.rows || ec < 0 || ec >= g.cols) continue;
        let ok = true;
        for (let i = 1; i < n && ok; i++) ok = g.grid[(r + dr * i) * g.cols + c + dc * i] === word[i];
        if (!ok) continue;
        const cells = cellsOf({ row: r, col: c, dir: d }, n, g.cols);
        const key = [...cells].sort((a, b) => a - b).join(',');
        if (seen.has(key)) continue;
        seen.add(key);
        out.push(cells);
      }
    }
  }
  return out;
}

// A blocked word read inside one of the sheet's own words, along that word,
// is the word itself (GRAPE holds RAPE): that is not the filler's doing.
function insideAWord(cells: number[], words: { cells: number[]; axis: number }[], cols: number): boolean {
  const a = cells[0]!, b = cells[1]!;
  const dr = Math.floor(b / cols) - Math.floor(a / cols), dc = (b % cols) - (a % cols);
  const axis = dr === 0 ? 0 : dc === 0 ? 1 : dr === dc ? 2 : 3;
  return words.some((w) => w.axis === axis && cells.every((x) => w.cells.includes(x)));
}

/** Blocked words the grid spells outside its own words: their cells. */
export function blockedHits(g: Grid, words: Placed[], blocked: readonly string[]): number[][] {
  const spans = words.map((p) => ({ cells: cellsOf(p, p.word.length, g.cols), axis: AXIS[p.dir] }));
  const out: number[][] = [];
  for (const b of blocked) for (const cells of occurrences(g, b)) if (!insideAWord(cells, spans, g.cols)) out.push(cells);
  return out;
}

// ---------------------------------------------------------------- the measure

// How a child searches, roughly: take the next word on the list, let the eye
// run over the grid for its first letter, and at every such letter look along
// each direction the sheet allows, reading on while the letters match.
//
//   glancing at a cell          GLANCE  (0.25)
//   looking along a direction   1
//   every letter read that fits 1
//
// On average the word turns up halfway through the grid, so half of the
// glances and half of the false starts are paid; the true start is always
// paid in full. The sheet's work is the sum over its words. A bigger grid,
// more words, more directions, partial words and filler made of the words'
// own letters all raise it, which is the point: the levels are told apart by
// this number, and the tests demand that it rises strictly from level to level.
export const GLANCE = 0.25;

export function probe(g: Grid, word: string, cell: number, dirs: readonly DirKey[]): { cost: number; best: number } {
  const r = Math.floor(cell / g.cols), c = cell % g.cols;
  let cost = 0, best = 0;
  for (const d of dirs) {
    const [dr, dc] = DIRS[d];
    let read = 0;
    for (let i = 1; i < word.length; i++) {
      const rr = r + dr * i, cc = c + dc * i;
      if (rr < 0 || rr >= g.rows || cc < 0 || cc >= g.cols) break;
      if (g.grid[rr * g.cols + cc] !== word[i]) break;
      read++;
    }
    cost += 1 + read;
    if (read > best) best = read;
  }
  return { cost, best };
}

export function searchWork(g: Grid, words: Placed[], dirs: readonly DirKey[]): { work: number; falseStarts: number; nearMisses: number } {
  const n = g.cols * g.rows;
  let work = 0, falseStarts = 0, nearMisses = 0;
  for (const p of words) {
    const start = p.row * g.cols + p.col;
    let wrong = 0;
    for (let i = 0; i < n; i++) {
      if (g.grid[i] !== p.word[0] || i === start) continue;
      const pr = probe(g, p.word, i, dirs);
      wrong += pr.cost;
      falseStarts++;
      if (pr.best >= 2) nearMisses++;
    }
    work += 0.5 * (n * GLANCE + wrong) + probe(g, p.word, start, dirs).cost;
  }
  return { work: Math.round(work), falseStarts, nearMisses };
}

// ---------------------------------------------------------------- making a sheet

// The words for one sheet: lengths the level asks for, none of them hiding
// inside another (forwards or backwards), so each can stand only once.
export function pickWords(level: Level, rng: Rng, list: readonly string[]): string[] {
  const span = Math.max(level.cols, level.rows);
  const ok = [...new Set(list)].filter((w) => w.length >= level.minLen && w.length <= Math.min(level.maxLen, span) && w !== reverse(w));
  rng.shuffle(ok);
  const out: string[] = [];
  for (const w of ok) {
    if (out.length === level.words) break;
    const rw = reverse(w);
    if (out.some((o) => o.includes(w) || o.includes(rw) || w.includes(o) || rw.includes(o))) continue;
    out.push(w);
  }
  return out;
}

const reverse = (w: string) => [...w].reverse().join('');

interface Board {
  cols: number;
  rows: number;
  grid: (string | null)[];
  axes: Set<number>[];
  locked: boolean[];
}

interface Spot { row: number; col: number; dir: DirKey; shared: number }

// Every place the word fits: each cell empty, or holding the same letter on a
// cell no word uses along the same line.
function fits(b: Board, word: string, dirs: readonly DirKey[], crossing: boolean): Spot[] {
  const out: Spot[] = [];
  const n = word.length;
  for (const dir of dirs) {
    const [dr, dc] = DIRS[dir];
    const axis = AXIS[dir];
    for (let r = 0; r < b.rows; r++) {
      const er = r + dr * (n - 1);
      if (er < 0 || er >= b.rows) continue;
      for (let c = 0; c < b.cols; c++) {
        const ec = c + dc * (n - 1);
        if (ec < 0 || ec >= b.cols) continue;
        let shared = 0, ok = true;
        for (let i = 0; i < n && ok; i++) {
          const k = (r + dr * i) * b.cols + c + dc * i;
          const have = b.grid[k];
          if (have === null) continue;
          if (!crossing || have !== word[i] || b.axes[k]!.has(axis)) ok = false;
          else shared++;
        }
        if (ok && shared < n) out.push({ row: r, col: c, dir, shared });
      }
    }
  }
  return out;
}

function lay(b: Board, p: Placed): void {
  const cells = cellsOf(p, p.word.length, b.cols);
  cells.forEach((k, i) => { b.grid[k] = p.word[i]!; b.axes[k]!.add(AXIS[p.dir]); b.locked[k] = true; });
}

// One candidate sheet, or null when the words would not go in cleanly.
function attempt(level: Level, rng: Rng, src: WordSource): WordSearch | null {
  const chosen = pickWords(level, rng, src.words);
  if (chosen.length < level.words) throw new Error(`generate: the list has too few words for ${level.key}`);
  const b: Board = {
    cols: level.cols, rows: level.rows,
    grid: new Array(level.cols * level.rows).fill(null),
    axes: Array.from({ length: level.cols * level.rows }, () => new Set<number>()),
    locked: new Array(level.cols * level.rows).fill(false)
  };

  // Longest first. The directions are dealt in turn from a shuffled list, so
  // every direction the level allows turns up on the sheet.
  const order = [...chosen].sort((a, z) => z.length - a.length || (a < z ? -1 : 1));
  const deal = rng.shuffle([...level.dirs]);
  const words: Placed[] = [];
  for (const [i, word] of order.entries()) {
    const want = deal[i % deal.length]!;
    const crossing = level.overlap > 0;
    let spots = fits(b, word, [want], crossing);
    if (!spots.length) spots = fits(b, word, level.dirs, crossing);
    if (!spots.length) return null;
    const crossed = spots.filter((s) => s.shared > 0);
    const open = spots.filter((s) => s.shared === 0);
    const pool = crossed.length && rng.chance(level.overlap) ? crossed : open.length ? open : spots;
    const s = rng.pick(pool);
    const p: Placed = { word, row: s.row, col: s.col, dir: s.dir };
    lay(b, p);
    words.push(p);
  }

  // Partial words: two letters short of the word at most, at least two letters.
  const decoys: Placed[] = [];
  for (let i = 0; i < level.decoys; i++) {
    const w = rng.pick(words).word;
    const len = Math.max(2, w.length - 1 - rng.int(Math.min(2, w.length - 2)));
    const part = w.slice(0, len);
    const spots = fits(b, part, level.dirs, true).filter((s) => s.shared < len);
    if (!spots.length) continue;
    const s = rng.pick(spots);
    const p: Placed = { word: part, row: s.row, col: s.col, dir: s.dir };
    lay(b, p);
    decoys.push(p);
  }

  // The filler: letters from the whole alphabet, or (by the level's mimic
  // share) from the sheet's own words.
  const alphabet = [...src.alphabet];
  const pool = chosen.flatMap((w) => [...w]);
  const fillLetter = () => (rng.chance(level.mimic) ? rng.pick(pool) : rng.pick(alphabet));
  for (let k = 0; k < b.grid.length; k++) if (b.grid[k] === null) b.grid[k] = fillLetter();

  // Mend the filler until no word stands twice and no blocked word shows.
  // A fault made only of laid letters cannot be mended: the candidate goes.
  const g: Grid = { cols: b.cols, rows: b.rows, grid: b.grid as string[] };
  for (let round = 0; ; round++) {
    const faults: number[][] = blockedHits(g, words, src.blocked);
    for (const p of words) {
      const home = cellsOf(p, p.word.length, b.cols).join(',');
      for (const cells of occurrences(g, p.word)) {
        if (cells.join(',') !== home && [...cells].reverse().join(',') !== home) faults.push(cells);
      }
    }
    if (!faults.length) break;
    if (round >= 40) return null;
    for (const cells of faults) {
      const free = cells.filter((k) => !b.locked[k]);
      if (!free.length) return null;
      for (const k of free) b.grid[k] = rng.pick(alphabet);
    }
  }

  const measured = searchWork(g, words, level.dirs);
  const stats: SearchStats = {
    ...measured,
    words: words.length,
    backward: words.filter((p) => BACKWARD.includes(p.dir)).length,
    slanted: words.filter((p) => SLANTED.includes(p.dir)).length,
    crossings: b.axes.filter((a) => a.size > 1).length
  };
  return { cols: b.cols, rows: b.rows, grid: g.grid, words, decoys, stats };
}

/**
 * A word search for the level, seed and words. Makes level.candidates sheets
 * and keeps the one with the most search work.
 */
export function generate(level: Level, seed: number, src: WordSource): WordSearch {
  const rng = createRng(seed);
  let best: WordSearch | null = null;
  let made = 0;
  for (let tries = 0; made < level.candidates && tries < level.candidates * 25; tries++) {
    const ws = attempt(level, rng.fork(), src);
    if (!ws) continue;
    made++;
    if (!best || ws.stats.work > best.stats.work) best = ws;
  }
  if (!best) throw new Error(`generate: no sheet for ${level.key} and seed ${seed}`);
  return best;
}

/** What is wrong with a sheet; an empty list means nothing. */
export function verify(ws: WordSearch, level: Level, src: WordSource): string[] {
  const problems: string[] = [];
  const letters = new Set([...src.alphabet, ...ws.words.flatMap((p) => [...p.word])]);
  if (ws.grid.length !== ws.cols * ws.rows) problems.push('grid size');
  ws.grid.forEach((ch, k) => { if (!letters.has(ch)) problems.push(`cell ${k}: ${ch}`); });
  if (ws.words.length !== level.words) problems.push(`${ws.words.length} words, not ${level.words}`);
  for (const p of ws.words) {
    if (!level.dirs.includes(p.dir)) problems.push(`${p.word} runs ${p.dir}`);
    if (!src.words.includes(p.word)) problems.push(`${p.word} is not on the list`);
    const cells = cellsOf(p, p.word.length, ws.cols);
    if (cells.map((k) => ws.grid[k]).join('') !== p.word) problems.push(`${p.word} is not where it says`);
    const n = occurrences(ws, p.word).length;
    if (n !== 1) problems.push(`${p.word} stands ${n} times`);
  }
  for (const cells of blockedHits(ws, ws.words, src.blocked)) problems.push(`blocked: ${cells.map((k) => ws.grid[k]).join('')}`);
  return problems;
}
