// The maze worksheet: the maze, the start, the exits (or the home inside
// the maze, on the levels with goal: 'inside') and the task, drawn
// inside the shared A4 sheet from packages/core (header, name line, footer
// with code and address). One function for the screen, the printer, the PNG
// and the PDF. Every word on it comes from the story (themes.ts, in the
// sheet's language) or from t(); none moves anything in the maze.

import { drawAnimal, drawHidingSpotIcon, drawClueMarker } from './art.ts';
import { drawSheetFrame, fitText, box, font, PRINT_PX, SHEET, SITE } from '../../../packages/core/src/sheet.ts';
import type { Ctx, Palette } from '../../../packages/core/src/sheet.ts';
import type { Translate } from '../../../packages/core/src/i18n.ts';
import type { Maze } from './engine.ts';
import type { Level } from './levels.ts';
import type { Animal, AnimalKey, Spot, ItemText } from './themes.ts';

export { PRINT_PX, SHEET, SITE };

const N = 1, E = 2, S = 4, W = 8;

// Which items a sheet shows. Clues come first in the story's list; decoys
// take the story's remaining items, so a decoy is a real-looking thing that
// is simply not on the list to collect.
// The home inside the maze takes the story's first den-like hiding place
// (nest, burrow, house, cave), or else its first one.
const HOME_TYPES = ['nest', 'burrow', 'house', 'cave'];
export function homeSpot(animal: Animal): Spot {
  for (const type of HOME_TYPES) {
    const spot = animal.spots.find((x) => x.type === type);
    if (spot) return spot;
  }
  return animal.spots[0]!;
}

/** An item placed in the maze: its cell, icon id and name. */
export interface SheetItem extends ItemText { cell: number }

export function sheetItems(animal: Animal, maze: Maze): { clues: SheetItem[]; decoys: SheetItem[] } {
  const n = maze.clues.length;
  const clues = maze.clues.map((c, i) => ({ cell: c.cell, ...animal.clues[i % animal.clues.length]! }));
  let spare = animal.clues.slice(n);
  if (!spare.length) spare = animal.clues;
  const decoys = maze.decoys.map((d, i) => ({ cell: d.cell, ...spare[i % spare.length]! }));
  return { clues, decoys };
}

export interface MazeDraw {
  maze: Maze;
  /** the story in the sheet's language, from animalFor() */
  animal: Animal;
  animalKey: AnimalKey;
  level: Level;
  code: string;
  pal: Palette;
  t: Translate;
  lang: string;
  print: boolean;
  /**
   * Black on white only: print, PDF and PNG. Same content and layout as on
   * screen; only the colours are mapped (docs/DECISIONS.md, nr. 9).
   */
  mono?: boolean;
  showClues: boolean;
  showSolution: boolean;
  /** the child's line on screen, as cells */
  player?: number[];
  /** cells of items collected on screen */
  found?: Set<number>;
  solved?: boolean;
}

/** Where the maze landed, in canvas pixels, so the screen can map a pointer to a cell. */
export interface MazeLayout { mazeX: number; mazeY: number; cell: number; mazeW: number; mazeH: number }

/**
 * The printed sheet's palette (mono): black on white, nothing else, for
 * print, PDF and PNG. Only the fonts come from the design. The frame (title,
 * FACIT box, footer) is drawn by core with this palette too. On screen the
 * sheet keeps the design's colours.
 */
export function inkOnPaper(pal: Palette): Palette {
  return { ...pal, sheet: '#fff', ink: '#000', muted: '#000', start: '#fff', route: '#000', solution: '#000', found: '#fff' };
}

/** Draws the sheet and returns where the maze landed. */
export function drawSheet(c: Ctx, width: number, height: number, opts: MazeDraw): MazeLayout | undefined {
  const { maze, animal, level, t, lang } = opts;
  const mono = !!opts.mono;
  const pal = mono ? inkOnPaper(opts.pal) : opts.pal;
  const { clues, decoys } = sheetItems(animal, maze);
  const found = opts.found || new Set();
  const reveal = !!(opts.showSolution || opts.solved);
  // An item collected on screen: filled with the design's colour, or (mono)
  // a heavy ring.
  const frame = (cell: number) => (!found.has(cell) ? {} : mono ? { heavy: true } : { fill: pal.found });
  const home = maze.home;

  return drawSheetFrame(c, width, height, {
    pal, t, lang, title: animal.title, subtitle: animal.story, info: t(`level.${level.key}`),
    code: opts.code, facit: !!(opts.showSolution && opts.print)
  }, {
    body({ U, m, innerW, width, top, bottom }) {
      // ---------------------------------------------------------------- body
      // A sheet with a home inside has no exit cards: the maze gets their room.
      // The start box and the cards are kept narrow (25 and 34 mm) so the
      // maze gets most of the width, which is what bounds it on A4.
      const leftW = U(250), rightW = home ? 0 : U(340), gap = U(50);
      const availW = home ? innerW - leftW - gap : innerW - leftW - rightW - 2 * gap;
      const availH = bottom - top;
      const cell = Math.min(availW / maze.cols, availH / maze.rows);
      const mazeW = cell * maze.cols, mazeH = cell * maze.rows;
      const mazeX = m + leftW + gap + (availW - mazeW) / 2;
      const mazeY = top + (availH - mazeH) / 2;
      const cx = (i: number) => mazeX + ((i % maze.cols) + 0.5) * cell;
      const cy = (i: number) => mazeY + (Math.floor(i / maze.cols) + 0.5) * cell;

      // Maze ground.
      c.fillStyle = pal.sheet;
      c.fillRect(mazeX, mazeY, mazeW, mazeH);

      // Start: the parent animal in a cell beside the entrance (turquoise on
      // screen, white in mono).
      const entY = cy(maze.entrance);
      const startH = Math.min(leftW * 1.2, mazeH);
      const startY = Math.max(mazeY, Math.min(mazeY + mazeH - startH, entY - startH / 2));
      box(c, m, startY, leftW, startH, pal.start, pal.ink, U(4));
      drawAnimal(c, opts.animalKey, m + leftW / 2, startY + startH * 0.42, Math.min(leftW * 0.66, startH * 0.56), false);
      c.fillStyle = pal.ink;
      c.textAlign = 'center';
      fitText(c, animal.parent, 600, U(34), pal.body, leftW - U(30));
      c.fillText(animal.parent, m + leftW / 2, startY + startH - U(34));

      // Arrow into the entrance.
      const ax0 = m + leftW, ax1 = mazeX - U(6);
      c.strokeStyle = pal.ink;
      c.fillStyle = pal.ink;
      c.lineWidth = U(6);
      c.beginPath();
      c.moveTo(ax0, entY);
      c.lineTo(ax1 - U(22), entY);
      c.stroke();
      c.beginPath();
      c.moveTo(ax1, entY);
      c.lineTo(ax1 - U(30), entY - U(18));
      c.lineTo(ax1 - U(30), entY + U(18));
      c.closePath();
      c.fill();

      // Exits: one ruled cell per exit, lettered, with its hiding place.
      const n = maze.exits.length;
      const cardX = width - m - rightW;
      const cardGap = U(24);
      const cardH = Math.min((mazeH - (n - 1) * cardGap) / n, rightW * 0.62);
      const cardsTop = mazeY + (mazeH - (n * cardH + (n - 1) * cardGap)) / 2;
      maze.exits.forEach((x, i) => {
        const y0 = cardsTop + i * (cardH + cardGap);
        const mid = y0 + cardH / 2;
        const exitY = cy(x.cell);
        const lit = reveal && x.real;

        c.strokeStyle = pal.muted;
        c.lineWidth = U(3);
        c.beginPath();
        c.moveTo(mazeX + mazeW + U(8), exitY);
        c.lineTo(mazeX + mazeW + gap * 0.45, exitY);
        c.lineTo(cardX - gap * 0.45, mid);
        c.lineTo(cardX, mid);
        c.stroke();

        // The real exit on the facit: lit on screen, a heavy frame in mono.
        box(c, cardX, y0, rightW, cardH, lit ? pal.found : pal.sheet, pal.ink, lit && mono ? U(16) : U(4));
        const tag = Math.min(cardH * 0.5, U(110));
        box(c, cardX, y0, tag, tag, pal.ink, null, 0);
        c.fillStyle = pal.sheet;
        c.textAlign = 'center';
        c.font = font(700, tag * 0.72, pal.display);
        c.fillText(x.letter, cardX + tag / 2, y0 + tag * 0.76);

        const spot = animal.spots[i % animal.spots.length]!;
        const iconS = Math.min(cardH * 0.56, rightW * 0.34);
        const iconX = cardX + rightW * 0.58;
        const iconY = y0 + cardH * 0.42;
        drawHidingSpotIcon(c, spot.type, iconX, iconY, iconS);
        if (lit) drawAnimal(c, opts.animalKey, iconX + rightW * 0.2, iconY + iconS * 0.05, iconS * 0.8, true);

        c.fillStyle = pal.ink;
        c.textAlign = 'center';
        fitText(c, spot.name, 600, Math.min(U(32), cardH * 0.15), pal.body, rightW - tag - U(30));
        c.fillText(spot.name, cardX + (tag + rightW) / 2, y0 + cardH - Math.max(U(18), cardH * 0.09));
      });

      // The home: a room in the maze with heavy walls (below), its floor lit
      // on the facit on screen. In mono it is told by the walls, the young
      // one in it and the route ending there.
      const hx = home ? mazeX + home.c0 * cell : 0, hy = home ? mazeY + home.r0 * cell : 0;
      const hs = home ? home.size * cell : 0;
      if (home) {
        c.fillStyle = reveal ? pal.found : pal.sheet;
        c.fillRect(hx, hy, hs, hs);
      }

      // Solution route (facit): with items on the sheet, the whole walk, side
      // passages and all. On screen a thick line in the design's colour. In
      // mono a row of black dots down the middle of the corridors, half a
      // cell apart: it can not be taken for a wall, which is a thin whole
      // line. Every step is one cell, so the dots fall on the cell centres
      // and halfway between them, and a walk back along a side passage puts
      // its dots on the same spots.
      const facitWalk = opts.showClues && clues.length && maze.tour ? maze.tour : maze.solution;
      if (opts.showSolution && facitWalk.length > 1) {
        c.save();
        c.strokeStyle = pal.solution;
        c.lineCap = 'round';
        c.lineJoin = 'round';
        if (mono) {
          c.lineWidth = Math.max(U(8), cell * 0.24);
          c.setLineDash([0, cell / 2]);
        } else c.lineWidth = Math.max(U(5), cell * 0.3);
        c.beginPath();
        c.moveTo(mazeX - cell * 0.5, entY);
        for (const i of facitWalk) c.lineTo(cx(i), cy(i));
        const last = facitWalk[facitWalk.length - 1]!;
        if (!home) c.lineTo(mazeX + mazeW + cell * 0.5, cy(last));
        c.stroke();
        c.restore();
      }

      // The child's own line (screen only).
      const player = opts.player || [];
      if (player.length > 1 || (player.length === 1 && !opts.print)) {
        c.save();
        c.strokeStyle = pal.route;
        c.lineWidth = Math.max(U(6), cell * 0.4);
        c.lineCap = 'round';
        c.lineJoin = 'round';
        c.beginPath();
        c.moveTo(mazeX - cell * 0.5, entY);
        for (const i of player) c.lineTo(cx(i), cy(i));
        c.stroke();
        const head = player[player.length - 1]!;
        c.fillStyle = pal.route;
        c.strokeStyle = pal.ink;
        c.lineWidth = Math.max(U(3), cell * 0.07);
        c.beginPath();
        c.arc(cx(head), cy(head), Math.max(U(10), cell * 0.32), 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.restore();
      }

      // Items to collect, and their look-alikes in the dead ends.
      if (opts.showClues) {
        const r = Math.max(U(9), cell * 0.36);
        for (const it of clues) drawClueMarker(c, it.id, cx(it.cell), cy(it.cell), r, frame(it.cell));
        for (const it of decoys) drawClueMarker(c, it.id, cx(it.cell), cy(it.cell), r);
      }

      // Walls last, so the lines above stay inside the corridors.
      c.strokeStyle = pal.ink;
      c.lineWidth = Math.min(U(9), Math.max(U(3.2), cell * 0.12));
      c.lineCap = 'square';
      c.beginPath();
      for (let r = 0; r < maze.rows; r++) {
        for (let k = 0; k < maze.cols; k++) {
          const v = maze.cells[r * maze.cols + k]!;
          const x = mazeX + k * cell, y = mazeY + r * cell;
          if (!(v & N)) { c.moveTo(x, y); c.lineTo(x + cell, y); }
          if (!(v & W)) { c.moveTo(x, y); c.lineTo(x, y + cell); }
          if (k === maze.cols - 1 && !(v & E)) { c.moveTo(x + cell, y); c.lineTo(x + cell, y + cell); }
          if (r === maze.rows - 1 && !(v & S)) { c.moveTo(x, y + cell); c.lineTo(x + cell, y + cell); }
        }
      }
      c.stroke();

      // The home's own walls twice as heavy, so it stands out in black and
      // white, then its hiding place, and the young one on the facit.
      if (home) {
        const wall = c.lineWidth;
        c.lineWidth = 2 * wall;
        c.lineCap = 'round';
        c.beginPath();
        for (let r = home.r0; r < home.r0 + home.size; r++) {
          for (let k = home.c0; k < home.c0 + home.size; k++) {
            const v = maze.cells[r * maze.cols + k]!;
            const x = mazeX + k * cell, y = mazeY + r * cell;
            if (r === home.r0 && !(v & N)) { c.moveTo(x, y); c.lineTo(x + cell, y); }
            if (r === home.r0 + home.size - 1 && !(v & S)) { c.moveTo(x, y + cell); c.lineTo(x + cell, y + cell); }
            if (k === home.c0 && !(v & W)) { c.moveTo(x, y); c.lineTo(x, y + cell); }
            if (k === home.c0 + home.size - 1 && !(v & E)) { c.moveTo(x + cell, y); c.lineTo(x + cell, y + cell); }
          }
        }
        c.stroke();
        const spot = homeSpot(animal);
        const iconS = hs * 0.62;
        const iconX = hx + hs / 2 - (reveal ? hs * 0.12 : 0), iconY = hy + hs / 2;
        drawHidingSpotIcon(c, spot.type, iconX, iconY, iconS);
        if (reveal) drawAnimal(c, opts.animalKey, iconX + hs * 0.24, iconY + iconS * 0.1, iconS * 0.72, true);
      }

      return { mazeX, mazeY, cell, mazeW, mazeH };
    },
    footer({ U, m, innerW, fy, fy2 }) {
      // ---------------------------------------------------------------- footer text
      c.textAlign = 'left';
      const up = (text: string) => text.toLocaleUpperCase(lang);
      const low = (text: string) => text.toLocaleLowerCase(lang);
      const child = animal.childName;
      let heading: string, line: string;
      if (home) {
        const spot = homeSpot(animal);
        heading = opts.showSolution ? t('sheet.solutionHome', { spot: spot.name }) : t('sheet.findHome', { child });
        line = opts.showSolution ? t('sheet.hiding', { child, spot: low(spot.name) }) : t('sheet.drawHome');
      } else if (opts.showSolution) {
        const realExit = maze.exits[maze.trueExit]!;
        const realSpot = animal.spots[maze.trueExit % animal.spots.length]!;
        heading = t('sheet.solutionExit', { letter: realExit.letter, spot: realSpot.name });
        line = t('sheet.hiding', { child, spot: low(realSpot.name) });
      } else {
        heading = t('sheet.findExit', { child });
        line = t('sheet.drawExit');
      }
      c.fillStyle = pal.ink;
      c.font = font(700, U(40), pal.display);
      c.fillText(up(heading), m, fy);
      c.fillStyle = pal.muted;
      c.font = font(400, U(27), pal.body);
      c.fillText(line, m, fy2);

      if (opts.showClues && clues.length) {
        let x = m + innerW * 0.47;
        c.fillStyle = pal.muted;
        c.font = font(600, U(26), pal.body);
        c.textAlign = 'left';
        const detour = level && level.clueMode === 'detour';
        const task = t(!detour ? 'sheet.collect' : home ? 'sheet.collectAllHome' : 'sheet.collectAllExit');
        c.fillText(task, x, fy - U(22));
        const r = U(22);
        c.font = font(400, U(25), pal.body);
        for (const it of clues) {
          drawClueMarker(c, it.id, x + r, fy + U(22), r, frame(it.cell));
          c.fillStyle = pal.ink;
          c.fillText(it.label, x + 2 * r + U(12), fy + U(31));
          x += 2 * r + U(32) + c.measureText(it.label).width;
        }
      }

    }
  });
}
