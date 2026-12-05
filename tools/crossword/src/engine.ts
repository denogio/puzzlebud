// The crossword engine. Pure TypeScript: no DOM and no texts of its own.
// All randomness goes through createRng(seed), so the same level, seed and
// word list always give the same sheet.
//
//   generate(level, seed, entries) -> Crossword
//
// entries   the word list in the sheet's language: { id, word, level,
//           picture } with the word in capitals. The clue sentences stay in
//           the list (words.ts); the engine only needs how hard each clue is
//           and whether the word has a drawing.
//
// What the engine promises (verify() checks it, the tests run it):
// - every word runs across (left to right) or down, and every word crosses at
//   least one other, so the whole puzzle hangs together
// - two letters side by side always belong to one word read that way: every
//   run of two or more letters, across or down, is exactly one of the words,
//   so no word turns up that nobody asked for
// - where two words cross they share the letter
// - the numbers go row by row, left to right, one per cell where a word starts
// - the facit is the filled grid
// - no two words on a sheet give each other away: neither stands inside the
//   other ("SOMMER" in "SOMMERFUGL"), and neither is on the other's avoid
//   list (its clue names the other, words.ts)

import { createRng } from '../../../packages/core/src/rng.ts';
import type { Rng } from '../../../packages/core/src/rng.ts';
import type { Level, ClueKind } from './levels.ts';

export type Dir = 'across' | 'down';

/** One word on the list the engine draws from. */
export interface Entry {
  /** the concept's id, the same in every language (also the drawing's id) */
  id: string;
  /** in capitals */
  word: string;
  /** how hard the text clue is: 1 plain, 2 a little thought, 3 a small riddle */
  level: number;
  /** a drawing exists, or is planned, for this word (pictures.ts) */
  picture: boolean;
  /** ids of words that may not share a sheet with this one (words.ts) */
  avoid?: readonly string[];
}

/** Two words that may not share a sheet: one inside the other, or on its avoid list. */
export function clash(a: Entry, b: Entry): boolean {
  return a.word.includes(b.word) || b.word.includes(a.word) || !!a.avoid?.includes(b.id) || !!b.avoid?.includes(a.id);
}

/** A word in the grid: from its first letter at (row, col). */
export interface Placed {
  id: string;
  word: string;
  row: number;
  col: number;
  dir: Dir;
  /** the number printed in its first cell */
  number: number;
  /** how hard its clue is, as the measure counts it: 0 for a picture */
  clue: number;
  /** how hard its text clue is (Entry.level), also on a picture level */
  level: number;
}

export interface SolveStats {
  /** the simulated solving work for the whole sheet (see solveWork) */
  work: number;
  words: number;
  /** cells where an across and a down word meet */
  crossings: number;
  /** words the child must find with no letter in place yet */
  unaided: number;
  /** cells the child fills in */
  unknown: number;
  /** cells printed with their letter */
  given: number;
  /** letter cells / grid cells, in per cent */
  density: number;
}

export interface Crossword {
  cols: number;
  rows: number;
  /** row by row: the letter of the facit, or null where there is no cell */
  cells: (string | null)[];
  /** across words first, then down, each by number */
  words: Placed[];
  /** cells printed with their letter on the worksheet */
  given: number[];
  clues: ClueKind;
  stats: SolveStats;
}

const STEP: Record<Dir, readonly [number, number]> = { across: [0, 1], down: [1, 0] };

export function cellsOf(p: { row: number; col: number; dir: Dir; word: string }, cols: number): number[] {
  const [dr, dc] = STEP[p.dir];
  return [...p.word].map((_, i) => (p.row + dr * i) * cols + p.col + dc * i);
}

// ---------------------------------------------------------------- the measure

// How a child solves a crossword, roughly: read the clues, take the word that
// looks easiest right now, write it in, and let its letters help the words
// that cross it. Then the next easiest, until all are done.
//
//   recalling a word from its clue   CLUE[kind]: a picture 1, a plain
//                                    sentence 2, one that needs thought 3,
//                                    a small riddle 4.5
//   spelling each unknown letter     SPELL (0.5)
//   letters already in place help    the cost shrinks by HELP (0.5) x the
//                                    share of the word's letters known
//
// The sheet's work is the sum, taken in that order. More words, longer words,
// harder clues and fewer given letters all raise it; crossings lower it a
// little, because a letter in place is a hint. The levels are told apart by
// this number, and the tests demand that it rises strictly from level to level.
export const CLUE = [1, 2, 3, 4.5];
export const SPELL = 0.5;
export const HELP = 0.5;

export function solveWork(cols: number, words: readonly Placed[], given: readonly number[]): { work: number; unaided: number; unknown: number } {
  const known = new Set(given);
  const spans = words.map((p) => cellsOf(p, cols));
  const allCells = new Set(spans.flat());
  const unknown = [...allCells].filter((k) => !known.has(k)).length;
  const left = new Set(words.map((_, i) => i));
  let work = 0, unaided = 0;
  const costOf = (i: number) => {
    const cells = spans[i]!;
    const have = cells.filter((k) => known.has(k)).length;
    return { cost: (CLUE[words[i]!.clue]! + SPELL * (cells.length - have)) * (1 - HELP * have / cells.length), have };
  };
  while (left.size) {
    let best = -1, bestCost = Infinity, bestHave = 0;
    for (const i of left) {
      const { cost, have } = costOf(i);
      if (cost < bestCost) { best = i; bestCost = cost; bestHave = have; }
    }
    work += bestCost;
    if (bestHave === 0) unaided++;
    for (const k of spans[best]!) known.add(k);
    left.delete(best);
  }
  return { work: Math.round(work * 10) / 10, unaided, unknown };
}

/**
 * The sheet's work when it is shown with text clues: a picture level whose
 * drawings are not all there yet shows the words' text clues instead.
 */
export function textWork(cw: Crossword): number {
  if (cw.clues === 'text') return cw.stats.work;
  return solveWork(cw.cols, cw.words.map((p) => ({ ...p, clue: p.level })), cw.given).work;
}

// ---------------------------------------------------------------- building a grid

// The board grows freely around the first word; coordinates may go negative
// and are moved to the top left corner at the end.
interface Board {
  letters: Map<string, string>;
  across: Set<string>;
  down: Set<string>;
  minR: number; maxR: number; minC: number; maxC: number;
}

const key = (r: number, c: number) => `${r},${c}`;

interface Spot { row: number; col: number; dir: Dir; crosses: number }

// Can the word lie here? Every cell is empty or holds the same letter of a
// word running the other way; an empty cell has no letters beside it across
// the word's direction; the cells just before and after the word are empty;
// and the grid stays within the level's size.
function fits(b: Board, word: string, row: number, col: number, dir: Dir, level: Level): number {
  const [dr, dc] = STEP[dir];
  const own = dir === 'across' ? b.across : b.down;
  const n = word.length;
  if (b.letters.has(key(row - dr, col - dc)) || b.letters.has(key(row + dr * n, col + dc * n))) return -1;
  let crosses = 0;
  for (let i = 0; i < n; i++) {
    const r = row + dr * i, c = col + dc * i;
    const have = b.letters.get(key(r, c));
    if (have !== undefined) {
      if (have !== word[i] || own.has(key(r, c))) return -1;
      crosses++;
    } else if (b.letters.has(key(r + dc, c + dr)) || b.letters.has(key(r - dc, c - dr))) return -1;
  }
  const minR = Math.min(b.minR, row), maxR = Math.max(b.maxR, row + dr * (n - 1));
  const minC = Math.min(b.minC, col), maxC = Math.max(b.maxC, col + dc * (n - 1));
  if (maxR - minR + 1 > level.maxRows || maxC - minC + 1 > level.maxCols) return -1;
  return crosses;
}

function lay(b: Board, word: string, row: number, col: number, dir: Dir): void {
  const [dr, dc] = STEP[dir];
  const own = dir === 'across' ? b.across : b.down;
  for (let i = 0; i < word.length; i++) {
    const r = row + dr * i, c = col + dc * i;
    b.letters.set(key(r, c), word[i]!);
    own.add(key(r, c));
    b.minR = Math.min(b.minR, r); b.maxR = Math.max(b.maxR, r);
    b.minC = Math.min(b.minC, c); b.maxC = Math.max(b.maxC, c);
  }
}

// Every place the word crosses a letter already on the board.
function spots(b: Board, word: string, level: Level): Spot[] {
  const out: Spot[] = [];
  const seen = new Set<string>();
  for (const [k, ch] of b.letters) {
    const [r, c] = k.split(',').map(Number) as [number, number];
    const dir: Dir = b.across.has(k) ? 'down' : 'across';
    if (b.across.has(k) && b.down.has(k)) continue;
    const [dr, dc] = STEP[dir];
    for (let i = 0; i < word.length; i++) {
      if (word[i] !== ch) continue;
      const row = r - dr * i, col = c - dc * i;
      const id = `${row},${col},${dir}`;
      if (seen.has(id)) continue;
      seen.add(id);
      const crosses = fits(b, word, row, col, dir, level);
      if (crosses > 0) out.push({ row, col, dir, crosses });
    }
  }
  return out;
}

/** The words a level may use, in list order: lengths, clue difficulty, drawings. */
export function poolFor(level: Level, entries: readonly Entry[]): Entry[] {
  const seen = new Set<string>();
  return entries.filter((e) => {
    if (seen.has(e.word)) return false;
    seen.add(e.word);
    return e.word.length >= level.minLen && e.word.length <= level.maxLen && level.clueLevels.includes(e.level) && (level.clues !== 'picture' || e.picture);
  });
}

// One candidate sheet, or null when the words would not go together.
function attempt(level: Level, rng: Rng, pool: readonly Entry[]): Crossword | null {
  const order = rng.shuffle([...pool]);
  // A long word in the middle to start from gives the others room to cross.
  const longest = Math.max(...order.map((e) => e.word.length));
  const first = order.findIndex((e) => e.word.length >= Math.min(longest, level.maxLen - 1));
  const [start] = order.splice(first, 1);
  const b: Board = { letters: new Map(), across: new Set(), down: new Set(), minR: 0, maxR: 0, minC: 0, maxC: 0 };
  const startDir: Dir = rng.chance(0.5) ? 'across' : 'down';
  if (start!.word.length > (startDir === 'across' ? level.maxCols : level.maxRows)) return null;
  lay(b, start!.word, 0, 0, startDir);
  const laid: { e: Entry; row: number; col: number; dir: Dir }[] = [{ e: start!, row: 0, col: 0, dir: startDir }];

  for (const e of order) {
    if (laid.length === level.words) break;
    if (laid.some((p) => clash(p.e, e))) continue;
    const found = spots(b, e.word, level);
    if (!found.length) continue;
    const s = rng.pick(found);
    lay(b, e.word, s.row, s.col, s.dir);
    laid.push({ e, row: s.row, col: s.col, dir: s.dir });
  }
  if (laid.length < level.words) return null;

  // To the top left corner, and numbered row by row.
  const cols = b.maxC - b.minC + 1, rows = b.maxR - b.minR + 1;
  const cells: (string | null)[] = new Array(cols * rows).fill(null);
  for (const [k, ch] of b.letters) {
    const [r, c] = k.split(',').map(Number) as [number, number];
    cells[(r - b.minR) * cols + c - b.minC] = ch;
  }
  const moved = laid.map(({ e, row, col, dir }) => ({ e, row: row - b.minR, col: col - b.minC, dir }));
  const starts = [...new Set(moved.map((p) => p.row * cols + p.col))].sort((a, z) => a - z);
  const words: Placed[] = moved.map(({ e, row, col, dir }) => ({
    id: e.id, word: e.word, row, col, dir,
    number: starts.indexOf(row * cols + col) + 1,
    clue: level.clues === 'picture' ? 0 : e.level,
    level: e.level
  }));
  words.sort((a, z) => (a.dir === z.dir ? a.number - z.number : a.dir === 'across' ? -1 : 1));

  // The given letters: the first letter of a share of the words.
  const given = new Set<number>();
  for (const p of words) if (level.given >= 1 || rng.chance(level.given)) given.add(p.row * cols + p.col);
  // A level that gives some letters gives at least one.
  if (level.given > 0 && !given.size) { const p = rng.pick(words); given.add(p.row * cols + p.col); }
  const givenList = [...given].sort((a, z) => a - z);

  const measured = solveWork(cols, words, givenList);
  const letters = cells.filter((ch) => ch !== null).length;
  const stats: SolveStats = {
    ...measured,
    words: words.length,
    crossings: countCrossings(words, cols),
    given: givenList.length,
    density: Math.round(100 * letters / cells.length)
  };
  return { cols, rows, cells, words, given: givenList, clues: level.clues, stats };
}

function countCrossings(words: readonly Placed[], cols: number): number {
  const seen = new Map<number, number>();
  for (const p of words) for (const k of cellsOf(p, cols)) seen.set(k, (seen.get(k) || 0) + 1);
  return [...seen.values()].filter((n) => n > 1).length;
}

/**
 * A crossword for the level, seed and word list. Makes level.candidates
 * sheets and keeps the one with the most solving work.
 */
export function generate(level: Level, seed: number, entries: readonly Entry[]): Crossword {
  const pool = poolFor(level, entries);
  if (pool.length < level.words) throw new Error(`generate: the list has too few words for ${level.key}`);
  const rng = createRng(seed);
  let best: Crossword | null = null;
  let made = 0;
  for (let tries = 0; made < level.candidates && tries < level.candidates * 25; tries++) {
    const cw = attempt(level, rng.fork(), pool);
    if (!cw) continue;
    made++;
    if (!best || cw.stats.work > best.stats.work) best = cw;
  }
  if (!best) throw new Error(`generate: no sheet for ${level.key} and seed ${seed}`);
  return best;
}

// ---------------------------------------------------------------- checking a sheet

/** Every run of two or more letters, across and down: its first cell, direction and letters. */
export function runs(cw: { cols: number; rows: number; cells: readonly (string | null)[] }): { row: number; col: number; dir: Dir; word: string }[] {
  const out: { row: number; col: number; dir: Dir; word: string }[] = [];
  const at = (r: number, c: number) => (r >= 0 && c >= 0 && r < cw.rows && c < cw.cols ? cw.cells[r * cw.cols + c] : null);
  for (const dir of ['across', 'down'] as Dir[]) {
    const [dr, dc] = STEP[dir];
    for (let r = 0; r < cw.rows; r++) {
      for (let c = 0; c < cw.cols; c++) {
        if (!at(r, c) || at(r - dr, c - dc)) continue;
        let word = '';
        for (let i = 0; at(r + dr * i, c + dc * i); i++) word += at(r + dr * i, c + dc * i);
        if (word.length >= 2) out.push({ row: r, col: c, dir, word });
      }
    }
  }
  return out;
}

/** What is wrong with a sheet; an empty list means nothing. */
export function verify(cw: Crossword, level: Level, entries: readonly Entry[]): string[] {
  const problems: string[] = [];
  if (cw.cells.length !== cw.cols * cw.rows) problems.push('grid size');
  if (cw.cols > level.maxCols || cw.rows > level.maxRows) problems.push(`grid ${cw.cols} x ${cw.rows} too big`);
  if (cw.words.length !== level.words) problems.push(`${cw.words.length} words, not ${level.words}`);
  const pool = new Map(poolFor(level, entries).map((e) => [e.id, e]));
  const ids = new Set<string>();
  for (const p of cw.words) {
    const e = pool.get(p.id);
    if (!e || e.word !== p.word) problems.push(`${p.word} is not on the level's list`);
    if (ids.has(p.id)) problems.push(`${p.word} twice`);
    for (const q of cw.words) {
      const a = pool.get(p.id), b = pool.get(q.id);
      if (p !== q && p.id < q.id && a && b && clash(a, b)) problems.push(`${p.word} and ${q.word} give each other away`);
    }
    ids.add(p.id);
    if (cellsOf(p, cw.cols).map((k) => cw.cells[k]).join('') !== p.word) problems.push(`${p.word} is not where it says`);
  }
  // Every run of letters is exactly one word, and every word is a whole run.
  const found = runs(cw);
  const wordKey = (p: { row: number; col: number; dir: Dir; word: string }) => `${p.row},${p.col},${p.dir},${p.word}`;
  const want = new Set(cw.words.map(wordKey));
  for (const r of found) if (!want.has(wordKey(r))) problems.push(`stray word ${r.word}`);
  if (found.length !== cw.words.length) problems.push(`${found.length} runs for ${cw.words.length} words`);
  // One piece: every word reachable from the first through crossings.
  const spans = cw.words.map((p) => new Set(cellsOf(p, cw.cols)));
  const reached = new Set([0]);
  for (let grew = true; grew;) {
    grew = false;
    spans.forEach((s, i) => {
      if (reached.has(i)) return;
      if ([...reached].some((j) => [...s].some((k) => spans[j]!.has(k)))) { reached.add(i); grew = true; }
    });
  }
  if (reached.size !== cw.words.length) problems.push('the words do not hang together');
  // Numbers: row by row, one per starting cell.
  const starts = [...new Set(cw.words.map((p) => p.row * cw.cols + p.col))].sort((a, z) => a - z);
  for (const p of cw.words) if (p.number !== starts.indexOf(p.row * cw.cols + p.col) + 1) problems.push(`${p.word} has number ${p.number}`);
  for (const k of cw.given) if (!cw.cells[k]) problems.push(`given cell ${k} is empty`);
  if (level.given >= 1 && cw.given.length !== starts.length) problems.push('every first letter should be given');
  if (level.given === 0 && cw.given.length) problems.push('no letter should be given');
  if (level.given > 0 && !cw.given.length) problems.push('at least one letter should be given');
  return problems;
}
