// The word search sheet: the grid on the left, the list of words on the
// right with a box to tick for each, and the task in the footer, inside the
// shared A4 frame from packages/core (header, name line, footer with code and
// address). One function for the screen, the printer, the PNG and the PDF.
//
// Black and white first: the letters are ink on paper, the grid lines are
// fine, and the facit rings each word with a thick outline, so it reads on a
// grey printer too. Colour only adds: the rings of words found on screen are
// filled behind the letters. Print, PDF and PNG draw with mono: true, pure
// black on white (docs/DECISIONS.md, no. 9); the screen keeps the design's
// colours and draws the same sheet.
//
// The letters are LETTER x the cell. On the largest grid (Expert, 16 x 16)
// the cell is 8.4 mm and the letters are set at 5.1 mm (about 14 pt), capitals
// about 3.6 mm tall (test/sheet.test.ts holds the 5 mm floor).

import { drawSheetFrame, fitText, box, font, PRINT_PX, SHEET } from '../../../packages/core/src/sheet.ts';
import { cellsOf } from './engine.ts';
import type { Ctx, Palette, Frame } from '../../../packages/core/src/sheet.ts';
import type { Translate } from '../../../packages/core/src/i18n.ts';
import type { WordSearch, Placed } from './engine.ts';
import type { Level } from './levels.ts';
import type { ThemeKey } from './code.ts';

export { PRINT_PX, SHEET };

/** The letter's size as a share of the cell. */
export const LETTER = 0.6;
const LIST_W = 820; // sheet units: the word list's column
const GAP = 110;

// Pure black and white for print, PDF and PNG. The only literal colours in
// the tool: they are not a theme, they are the paper and the printer's ink.
const BLACK = '#000000';
const WHITE = '#ffffff';

/** The palette in mono: every colour black, the paper white. Only the fonts come from the design. */
export function monoPalette(pal: Palette): Palette {
  return { ...pal, sheet: WHITE, ink: BLACK, muted: BLACK, start: BLACK, route: BLACK, solution: BLACK, found: WHITE };
}

export interface WordDraw {
  puzzle: WordSearch;
  level: Level;
  theme: ThemeKey;
  /** the words' language, for sorting the list */
  wordLang: string;
  code: string;
  pal: Palette;
  t: Translate;
  /** the language the page speaks: title, task, list heading */
  lang: string;
  print: boolean;
  /** pure black and white (print, PDF, PNG); the screen keeps the design's colours */
  mono?: boolean;
  showSolution: boolean;
  /** words found on screen, by their place in puzzle.words */
  found?: Set<number>;
  /** the line being dragged on screen, from cell to cell */
  drag?: { from: number; to: number } | null;
}

/** Where the grid landed, in canvas pixels, so the screen can map a pointer to a cell. */
export interface WordLayout { gridX: number; gridY: number; cell: number; cols: number; rows: number }

/** The words in the list's order: alphabetical in their own language. */
export function listOrder(puzzle: WordSearch, wordLang: string): number[] {
  return puzzle.words.map((_, i) => i).sort((a, b) => puzzle.words[a]!.word.localeCompare(puzzle.words[b]!.word, wordLang));
}

// A ring around a run of cells: a capsule from the first cell's centre to the
// last one's, r wide on each side.
function capsule(c: Ctx, x1: number, y1: number, x2: number, y2: number, r: number): void {
  const len = Math.hypot(x2 - x1, y2 - y1);
  c.save();
  c.translate(x1, y1);
  c.rotate(Math.atan2(y2 - y1, x2 - x1));
  c.beginPath();
  c.moveTo(0, -r);
  c.lineTo(len, -r);
  c.arc(len, 0, r, -Math.PI / 2, Math.PI / 2);
  c.lineTo(0, r);
  c.arc(0, 0, r, Math.PI / 2, Math.PI * 1.5);
  c.closePath();
  c.restore();
}

/** Draws the sheet and returns where the grid landed. */
export function drawSheet(c: Ctx, width: number, height: number, opts: WordDraw): WordLayout | undefined {
  const { puzzle, level, theme, t, lang } = opts;
  const pal = opts.mono ? monoPalette(opts.pal) : opts.pal;
  const found = opts.found || new Set<number>();
  const count = puzzle.words.length;

  return drawSheetFrame(c, width, height, {
    pal, t, lang,
    title: t(`sheet.title.${theme}`),
    subtitle: `${t('sheet.find', { count })} ${t(`sheet.dirs.${level.reading}`)}`,
    info: t(`level.${level.key}`),
    code: opts.code, facit: !!(opts.showSolution && opts.print)
  }, {
    body(f: Frame) {
      const { U, m, width: w, top, bottom } = f;
      const availH = bottom - top;
      const gridMaxW = w - 2 * m - U(LIST_W) - U(GAP);
      const cell = Math.min(availH / puzzle.rows, gridMaxW / puzzle.cols);
      const gridW = cell * puzzle.cols, gridH = cell * puzzle.rows;
      const gridX = m, gridY = top + (availH - gridH) / 2;
      const cx = (k: number) => gridX + ((k % puzzle.cols) + 0.5) * cell;
      const cy = (k: number) => gridY + (Math.floor(k / puzzle.cols) + 0.5) * cell;
      const ring = (cells: number[]) => capsule(c, cx(cells[0]!), cy(cells[0]!), cx(cells[cells.length - 1]!), cy(cells[cells.length - 1]!), cell * 0.42);
      const cellsOfWord = (p: Placed) => cellsOf(p, p.word.length, puzzle.cols);

      // Ground and fine rules, so a row or a slant is easy to follow.
      c.fillStyle = pal.sheet;
      c.fillRect(gridX, gridY, gridW, gridH);
      c.strokeStyle = pal.muted;
      c.lineWidth = U(2);
      c.beginPath();
      for (let i = 1; i < puzzle.cols; i++) { c.moveTo(gridX + i * cell, gridY); c.lineTo(gridX + i * cell, gridY + gridH); }
      for (let i = 1; i < puzzle.rows; i++) { c.moveTo(gridX, gridY + i * cell); c.lineTo(gridX + gridW, gridY + i * cell); }
      c.stroke();

      // Words found on screen: a filled ring behind the letters.
      if (!opts.print) {
        c.fillStyle = pal.found;
        for (const i of found) { ring(cellsOfWord(puzzle.words[i]!)); c.fill(); }
      }

      // The letters.
      c.fillStyle = pal.ink;
      c.textAlign = 'center';
      const size = cell * LETTER;
      c.font = font(700, size, pal.display);
      puzzle.grid.forEach((ch, k) => c.fillText(ch, cx(k), cy(k) + size * 0.36));

      c.lineCap = 'round';
      c.lineJoin = 'round';
      // Facit: a thick ring round every word, on top, readable in grey.
      if (opts.showSolution) {
        c.strokeStyle = pal.solution;
        c.lineWidth = Math.max(U(6), cell * 0.07);
        for (const p of puzzle.words) { ring(cellsOfWord(p)); c.stroke(); }
      }
      // Found words keep their outline too, and the line being dragged shows.
      if (!opts.print) {
        c.strokeStyle = pal.ink;
        c.lineWidth = Math.max(U(4), cell * 0.05);
        for (const i of found) { ring(cellsOfWord(puzzle.words[i]!)); c.stroke(); }
        if (opts.drag) {
          c.strokeStyle = pal.route;
          c.lineWidth = Math.max(U(6), cell * 0.08);
          ring([opts.drag.from, opts.drag.to]);
          c.stroke();
        }
      }
      box(c, gridX, gridY, gridW, gridH, null, pal.ink, U(5));

      // ---------------------------------------------------------------- the list
      const listX = gridX + gridW + U(GAP);
      const listW = w - m - listX;
      c.textAlign = 'left';
      c.fillStyle = pal.ink;
      c.font = font(700, U(52), pal.display);
      c.fillText(t('sheet.list'), listX, gridY + U(46));
      const listTop = gridY + U(100);
      const columns = count > 8 ? 2 : 1;
      const perCol = Math.ceil(count / columns);
      const rowH = Math.min(U(130), (gridY + gridH - listTop) / perCol);
      const colW = listW / columns;
      const tick = Math.min(U(46), rowH * 0.5);
      const words = listOrder(puzzle, opts.wordLang);
      // One size for the whole list, so no word looks more important.
      let fs = Math.min(U(52), rowH * 0.5);
      c.font = font(600, fs, pal.body);
      for (const i of words) {
        const text = puzzle.words[i]!.word;
        const room = colW - tick - U(60);
        while (fs > U(30) && c.measureText(text).width > room) { fs *= 0.95; c.font = font(600, fs, pal.body); }
      }
      words.forEach((i, n) => {
        const col = Math.floor(n / perCol), row = n % perCol;
        const x = listX + col * colW, y = listTop + row * rowH;
        const mid = y + rowH / 2;
        const done = opts.showSolution || found.has(i);
        box(c, x, mid - tick / 2, tick, tick, pal.sheet, pal.ink, U(4));
        if (done) {
          c.strokeStyle = opts.showSolution ? pal.solution : pal.ink;
          c.lineWidth = U(7);
          c.beginPath();
          c.moveTo(x + tick * 0.2, mid);
          c.lineTo(x + tick * 0.42, mid + tick * 0.24);
          c.lineTo(x + tick * 0.84, mid - tick * 0.28);
          c.stroke();
        }
        c.fillStyle = pal.ink;
        c.textAlign = 'left';
        c.font = font(600, fs, pal.body);
        c.fillText(puzzle.words[i]!.word, x + tick + U(30), mid + fs * 0.36);
      });

      return { gridX, gridY, cell, cols: puzzle.cols, rows: puzzle.rows };
    },
    footer({ U, m, innerW, fy }: Frame) {
      c.textAlign = 'left';
      c.fillStyle = pal.ink;
      const line = opts.showSolution ? t('sheet.solution', { count }) : t('sheet.task');
      fitText(c, line, 700, U(46), pal.display, innerW * 0.62);
      c.fillText(line, m, fy);
      c.fillStyle = pal.muted;
      c.font = font(400, U(30), pal.body);
      c.fillText(t(`sheet.about.${opts.wordLang}`, { theme: t(`theme.${opts.theme}`) }), m, fy + U(58));
    }
  });
}

/** A direction's step between two cells, or null when they are not on one line. */
export function lineBetween(cols: number, from: number, to: number): { dr: number; dc: number; len: number } | null {
  const dr = Math.floor(to / cols) - Math.floor(from / cols), dc = (to % cols) - (from % cols);
  if (dr === 0 && dc === 0) return null;
  if (dr !== 0 && dc !== 0 && Math.abs(dr) !== Math.abs(dc)) return null;
  const len = Math.max(Math.abs(dr), Math.abs(dc)) + 1;
  return { dr: Math.sign(dr), dc: Math.sign(dc), len };
}
