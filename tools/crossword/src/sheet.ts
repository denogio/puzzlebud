// The crossword sheet: the grid on the left, the clues on the right (Across
// and Down, by number), and the task in the footer, inside the shared A4
// frame from packages/core (header, name line, footer with code and
// address). One function for the screen, the printer, the PNG and the PDF:
// the content and the layout are the same everywhere.
//
// Colour: the screen uses the design tokens. Print, PDF and PNG draw with
// mono: true, and then every colour becomes black or white
// (docs/DECISIONS.md, 10). Nothing on the sheet is told apart by colour
// alone; the only place the screen uses colour for meaning is the facit's
// letters, and in mono they are simply black: every letter on a facit is an
// answer.
//
// The cells are drawn as open boxes with a black rule, never as filled
// squares, so no grey or black area turns up on the paper.

import { drawSheetFrame, fitText, box, font, PRINT_PX, SHEET } from '../../../packages/core/src/sheet.ts';
import { cellsOf } from './engine.ts';
import { pictureOf } from './pictures.ts';
import { drawShapes } from './svg.ts';
import type { Ctx, Palette, Frame } from '../../../packages/core/src/sheet.ts';
import type { Translate } from '../../../packages/core/src/i18n.ts';
import type { Crossword, Placed, Dir } from './engine.ts';
import type { Level } from './levels.ts';
import type { Shape } from './svg.ts';

export { PRINT_PX, SHEET };

/** The largest cell, in sheet units (0.1 mm): small grids do not grow past it. */
export const MAX_CELL = 180;
/** The grid's share of the body's width, at most. */
const GRID_SHARE = 0.52;
const GAP = 110; // between the grid and the clues
const COL_GAP = 70; // between the Across and Down columns
/** A clue drawing's square, in sheet units: about 15 mm. */
export const PICTURE = 150;
/** The letters, as a share of the cell; the numbers likewise. */
export const LETTER = 0.58;
export const NUMBER = 0.27;

// Pure black and white for print, PDF and PNG. The only literal colours in
// the tool: they are not a theme, they are the paper and the printer's ink.
const BLACK = '#000000';
const WHITE = '#ffffff';

/** The palette in mono: every colour black, the paper white. */
export function monoPalette(pal: Palette): Palette {
  return { ...pal, sheet: WHITE, ink: BLACK, muted: BLACK, start: BLACK, route: BLACK, solution: BLACK, found: WHITE };
}

export interface CrosswordDraw {
  puzzle: Crossword;
  level: Level;
  /** the clue sentence for a word id, in the words' language */
  clue: (id: string) => string;
  theme: string;
  /** the words' language */
  wordLang: string;
  code: string;
  pal: Palette;
  t: Translate;
  /** the language the page speaks: title, headings, task */
  lang: string;
  showSolution: boolean;
  /** print, PDF and PNG: black and white only */
  mono: boolean;
  /** true when the sheet goes to the printer: the facit mark replaces the name line */
  print: boolean;
  /** the drawings by word id; defaults to the tool's own (pictures.ts) */
  picture?: (id: string) => Shape[] | null;
}

/** Where the grid landed, in canvas pixels, and how the clues were shown. */
export interface CrosswordLayout {
  gridX: number;
  gridY: number;
  cell: number;
  cols: number;
  rows: number;
  /** 'picture' only when every word on the sheet has its drawing */
  clues: 'picture' | 'text';
  /** the clue text size, in pixels (0 for pictures) */
  clueSize: number;
}

/** Breaks a text into lines no wider than maxW with the current font. */
export function wrap(c: Ctx, text: string, maxW: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (line && c.measureText(next).width > maxW) { lines.push(line); line = word; } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/** The words of one direction, by number. */
export function byNumber(puzzle: Crossword, dir: Dir): Placed[] {
  return puzzle.words.filter((p) => p.dir === dir).sort((a, b) => a.number - b.number);
}

export function drawSheet(c: Ctx, width: number, height: number, opts: CrosswordDraw): CrosswordLayout | undefined {
  const { puzzle, level, t, lang } = opts;
  const pal = opts.mono ? monoPalette(opts.pal) : opts.pal;
  const picture = opts.picture || ((id: string) => pictureOf(id));
  const count = puzzle.words.length;
  // Pictures only when every word has one; otherwise the plain clues.
  const pictures = puzzle.clues === 'picture' && puzzle.words.every((p) => picture(p.id));
  const kind = pictures ? 'picture' : 'text';
  const subtitle = [t(`sheet.intro.${kind}`, { count }), puzzle.given.length ? t('sheet.given') : ''].filter(Boolean).join(' ');

  return drawSheetFrame(c, width, height, {
    pal, t, lang,
    title: t('sheet.title'),
    subtitle,
    info: t(`level.${level.key}`),
    code: opts.code, facit: !!(opts.showSolution && opts.print)
  }, {
    body(f: Frame) {
      const { U, m, width: w, top, bottom } = f;
      const availH = bottom - top;
      const cell = Math.min(U(MAX_CELL), availH / puzzle.rows, (w - 2 * m) * GRID_SHARE / puzzle.cols);
      const gridW = cell * puzzle.cols, gridH = cell * puzzle.rows;
      const gridX = m, gridY = top + (availH - gridH) / 2;
      const given = new Set(puzzle.given);

      // ---------------------------------------------------------------- the grid
      // One rule on each cell's edge, so two neighbours share it.
      c.textBaseline = 'alphabetic';
      c.strokeStyle = pal.ink;
      c.lineWidth = Math.max(U(4), cell * 0.03);
      c.lineJoin = 'miter';
      puzzle.cells.forEach((ch, k) => {
        if (!ch) return;
        c.strokeRect(gridX + (k % puzzle.cols) * cell, gridY + Math.floor(k / puzzle.cols) * cell, cell, cell);
      });
      // The numbers, top left in the cell.
      c.fillStyle = pal.ink;
      c.textAlign = 'left';
      c.font = font(600, cell * NUMBER, pal.body);
      const numbered = new Map<number, number>();
      for (const p of puzzle.words) numbered.set(p.row * puzzle.cols + p.col, p.number);
      for (const [k, n] of numbered) {
        c.fillText(String(n), gridX + (k % puzzle.cols) * cell + cell * 0.09, gridY + Math.floor(k / puzzle.cols) * cell + cell * 0.3);
      }
      // The letters: given ones on the worksheet, all of them on the facit.
      c.textAlign = 'center';
      const size = cell * LETTER;
      c.font = font(700, size, pal.display);
      puzzle.cells.forEach((ch, k) => {
        if (!ch || !(given.has(k) || opts.showSolution)) return;
        c.fillStyle = given.has(k) ? pal.ink : pal.solution;
        c.fillText(ch, gridX + ((k % puzzle.cols) + 0.55) * cell, gridY + (Math.floor(k / puzzle.cols) + 0.5) * cell + size * 0.4);
      });

      // ---------------------------------------------------------------- the clues
      const clueX = gridX + gridW + U(GAP);
      const clueW = w - m - clueX;
      const colW = (clueW - U(COL_GAP)) / 2;
      const head = U(50);
      const listTop = top + U(10) + head + U(40);
      const listH = bottom - listTop;
      const dirs: Dir[] = ['across', 'down'];
      c.textAlign = 'left';
      dirs.forEach((dir, i) => {
        c.fillStyle = pal.ink;
        c.font = font(700, head, pal.display);
        c.fillText(t(`sheet.${dir}`), clueX + i * (colW + U(COL_GAP)), top + U(10) + head);
      });

      let clueSize = 0;
      if (pictures) {
        // Cards: the number, then the drawing in a ruled square.
        const pic = U(PICTURE);
        const numW = U(70);
        const cardW = numW + pic, cardH = pic + U(50);
        const perRow = Math.max(1, Math.floor((colW + U(40)) / (cardW + U(40))));
        dirs.forEach((dir, i) => {
          const x0 = clueX + i * (colW + U(COL_GAP));
          byNumber(puzzle, dir).forEach((p, n) => {
            const x = x0 + (n % perRow) * (cardW + U(40)), y = listTop + Math.floor(n / perRow) * (cardH + U(30));
            c.fillStyle = pal.ink;
            c.textAlign = 'left';
            c.font = font(700, U(48), pal.display);
            c.fillText(String(p.number), x, y + U(44));
            box(c, x + numW, y, pic, pic, pal.sheet, pal.ink, U(3));
            drawShapes(c, picture(p.id)!, x + numW + pic * 0.06, y + pic * 0.06, pic * 0.88, { ink: pal.ink, paper: pal.sheet });
            if (opts.showSolution) {
              c.fillStyle = pal.solution;
              c.font = font(700, U(36), pal.display);
              c.fillText(p.word, x + numW, y + pic + U(42));
            }
          });
        });
      } else {
        // Sentences: the number in bold, the clue wrapped beside it. One size
        // for every clue, the largest that fits both columns.
        const lay = (fs: number) => dirs.map((dir) => byNumber(puzzle, dir).map((p) => {
          c.font = font(400, fs, pal.body);
          const lines = wrap(c, opts.clue(p.id), colW - fs * 1.9);
          if (opts.showSolution) lines.push('');
          return { p, lines };
        }));
        const heightOf = (fs: number, col: { lines: string[] }[]) => col.reduce((h, e) => h + e.lines.length * fs * 1.3 + fs * 0.55, 0);
        let fs = U(40);
        let cols = lay(fs);
        while (fs > U(26) && cols.some((col) => heightOf(fs, col) > listH)) { fs *= 0.95; cols = lay(fs); }
        clueSize = fs;
        cols.forEach((col, i) => {
          const x0 = clueX + i * (colW + U(COL_GAP));
          let y = listTop + fs;
          for (const { p, lines } of col) {
            c.fillStyle = pal.ink;
            c.textAlign = 'right';
            c.font = font(700, fs, pal.display);
            c.fillText(String(p.number), x0 + fs * 1.3, y);
            c.textAlign = 'left';
            c.font = font(400, fs, pal.body);
            lines.forEach((line, n) => {
              if (opts.showSolution && n === lines.length - 1) {
                c.fillStyle = pal.solution;
                c.font = font(700, fs, pal.display);
                c.fillText(p.word, x0 + fs * 1.9, y + n * fs * 1.3);
              } else c.fillText(line, x0 + fs * 1.9, y + n * fs * 1.3);
            });
            y += lines.length * fs * 1.3 + fs * 0.55;
          }
        });
      }

      return { gridX, gridY, cell, cols: puzzle.cols, rows: puzzle.rows, clues: kind, clueSize };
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

/** A cell's place in the grid, for the tests: the cells a word covers. */
export const wordCells = (puzzle: Crossword, p: Placed) => cellsOf(p, puzzle.cols);
