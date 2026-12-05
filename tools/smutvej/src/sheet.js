// The Smutvej worksheet: one A4 landscape sheet, drawn by one function for
// the screen, the printer, the PNG and the PDF. What you see is what prints.
//
// Everything is laid out in sheet units of 0.1 mm (2970 x 2100) and scaled to
// the target canvas, so a 300 dpi print and a phone preview share one layout.

import { drawAnimal, drawHidingSpotIcon, drawClueMarker } from './art.js';
import { seedToCode } from '../../../packages/core/src/rng.js';

export const SHEET = { w: 2970, h: 2100 };
export const PRINT_PX = { w: 3508, h: 2480 }; // A4 at 300 dpi
export const SITE = 'puzzlebud.hojgaard.workers.dev';

const N = 1, E = 2, S = 4, W = 8;

// Which items a sheet shows. Clues come first in the story's list; decoys
// take the story's remaining items, so a decoy is a real-looking thing that
// is simply not on the list to collect.
export function sheetItems(animal, maze) {
  const n = maze.clues.length;
  const clues = maze.clues.map((c, i) => ({ cell: c.cell, ...animal.clues[i % animal.clues.length] }));
  let spare = animal.clues.slice(n);
  if (!spare.length) spare = animal.clues;
  const decoys = maze.decoys.map((d, i) => ({ cell: d.cell, ...spare[i % spare.length] }));
  return { clues, decoys };
}

function font(weight, size, family) {
  return `${weight} ${Math.round(size * 100) / 100}px ${family}`;
}

// Shrinks a font until the text fits the width.
function fitText(c, text, weight, size, family, maxW) {
  let s = size;
  c.font = font(weight, s, family);
  while (s > size * 0.55 && c.measureText(text).width > maxW) {
    s *= 0.94;
    c.font = font(weight, s, family);
  }
  return s;
}

function box(c, x, y, w, h, fill, stroke, lw) {
  if (fill) { c.fillStyle = fill; c.fillRect(x, y, w, h); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.strokeRect(x + lw / 2, y + lw / 2, w - lw, h - lw); }
}

/**
 * Draws the sheet and returns where the maze landed (canvas pixels), so the
 * screen can map a pointer to a cell.
 *
 * opts: { maze, animal, level, pal, print, showClues, showSolution,
 *         player: number[] (cells), found: Set<cell>, solved }
 * pal:  { paper, sheet, ink, muted, rule, start, route, solution, found, display, body }
 */
export function drawSheet(c, width, height, opts) {
  const { maze, animal, level, pal } = opts;
  const u = width / SHEET.w;
  const U = (v) => v * u;
  const { clues, decoys } = sheetItems(animal, maze);
  const found = opts.found || new Set();
  const reveal = !!(opts.showSolution || opts.solved);

  c.save();
  c.textBaseline = 'alphabetic';
  c.lineJoin = 'miter';
  c.fillStyle = pal.sheet;
  c.fillRect(0, 0, width, height);

  const m = U(110);
  const innerW = width - 2 * m;

  // ---------------------------------------------------------------- header
  const headTop = m;
  const nameW = U(720);
  c.fillStyle = pal.ink;
  c.textAlign = 'left';
  fitText(c, animal.title.toUpperCase(), 700, U(88), pal.display, innerW - nameW - U(80));
  c.fillText(animal.title.toUpperCase(), m, headTop + U(78));

  c.fillStyle = pal.muted;
  fitText(c, animal.story, 400, U(36), pal.body, innerW - nameW - U(80));
  c.fillText(animal.story, m, headTop + U(150));

  // Name line, or the facit mark on a solution sheet.
  const nameX = width - m - nameW;
  if (opts.showSolution && opts.print) {
    box(c, nameX + nameW - U(300), headTop + U(14), U(300), U(84), pal.solution, null, 0);
    c.fillStyle = pal.sheet;
    c.textAlign = 'center';
    c.font = font(700, U(52), pal.display);
    c.fillText('FACIT', nameX + nameW - U(150), headTop + U(76));
  } else {
    c.fillStyle = pal.ink;
    c.textAlign = 'left';
    c.font = font(600, U(34), pal.body);
    c.fillText('Navn', nameX, headTop + U(78));
    c.strokeStyle = pal.ink;
    c.lineWidth = U(3);
    c.beginPath();
    c.moveTo(nameX + U(110), headTop + U(80));
    c.lineTo(width - m, headTop + U(80));
    c.stroke();
  }
  c.fillStyle = pal.muted;
  c.textAlign = 'right';
  c.font = font(600, U(32), pal.body);
  c.fillText(`${level.name}, ${level.age}`, width - m, headTop + U(150));

  const headRule = headTop + U(196);
  c.fillStyle = pal.ink;
  c.fillRect(m, headRule, innerW, U(5));

  // ---------------------------------------------------------------- footer
  const footH = U(200);
  const footTop = height - m - footH;
  c.fillRect(m, footTop, innerW, U(3));

  // ---------------------------------------------------------------- body
  const top = headRule + U(70);
  const bottom = footTop - U(60);
  const leftW = U(300), rightW = U(400), gap = U(70);
  const availW = innerW - leftW - rightW - 2 * gap;
  const availH = bottom - top;
  const cell = Math.min(availW / maze.cols, availH / maze.rows);
  const mazeW = cell * maze.cols, mazeH = cell * maze.rows;
  const mazeX = m + leftW + gap + (availW - mazeW) / 2;
  const mazeY = top + (availH - mazeH) / 2;
  const cx = (i) => mazeX + ((i % maze.cols) + 0.5) * cell;
  const cy = (i) => mazeY + (Math.floor(i / maze.cols) + 0.5) * cell;

  // Maze ground.
  c.fillStyle = pal.sheet;
  c.fillRect(mazeX, mazeY, mazeW, mazeH);

  // Start: the parent animal in a flat turquoise cell beside the entrance.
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

    box(c, cardX, y0, rightW, cardH, lit ? pal.found : pal.sheet, pal.ink, U(4));
    const tag = Math.min(cardH * 0.5, U(110));
    box(c, cardX, y0, tag, tag, pal.ink, null, 0);
    c.fillStyle = pal.sheet;
    c.textAlign = 'center';
    c.font = font(700, tag * 0.72, pal.display);
    c.fillText(x.letter, cardX + tag / 2, y0 + tag * 0.76);

    const spot = animal.spots[i % animal.spots.length];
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

  // Solution route (facit): with items on the sheet, the whole walk, side
  // passages and all.
  const facitWalk = opts.showClues && clues.length && maze.tour ? maze.tour : maze.solution;
  if (opts.showSolution && facitWalk.length > 1) {
    c.save();
    c.strokeStyle = pal.solution;
    c.lineWidth = Math.max(U(5), cell * 0.3);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(mazeX - cell * 0.5, entY);
    for (const i of facitWalk) c.lineTo(cx(i), cy(i));
    const last = facitWalk[facitWalk.length - 1];
    c.lineTo(mazeX + mazeW + cell * 0.5, cy(last));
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
    const head = player[player.length - 1];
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
    for (const it of clues) {
      const frame = found.has(it.cell) ? { fill: pal.found, stroke: pal.ink } : { fill: pal.sheet, stroke: pal.ink };
      drawClueMarker(c, it.id, cx(it.cell), cy(it.cell), r, frame);
    }
    for (const it of decoys) {
      drawClueMarker(c, it.id, cx(it.cell), cy(it.cell), r, { fill: pal.sheet, stroke: pal.ink });
    }
  }

  // Walls last, so the lines above stay inside the corridors.
  c.strokeStyle = pal.ink;
  c.lineWidth = Math.min(U(9), Math.max(U(3.2), cell * 0.12));
  c.lineCap = 'square';
  c.beginPath();
  for (let r = 0; r < maze.rows; r++) {
    for (let k = 0; k < maze.cols; k++) {
      const v = maze.cells[r * maze.cols + k];
      const x = mazeX + k * cell, y = mazeY + r * cell;
      if (!(v & N)) { c.moveTo(x, y); c.lineTo(x + cell, y); }
      if (!(v & W)) { c.moveTo(x, y); c.lineTo(x, y + cell); }
      if (k === maze.cols - 1 && !(v & E)) { c.moveTo(x + cell, y); c.lineTo(x + cell, y + cell); }
      if (r === maze.rows - 1 && !(v & S)) { c.moveTo(x, y + cell); c.lineTo(x + cell, y + cell); }
    }
  }
  c.stroke();

  // ---------------------------------------------------------------- footer text
  const fy = footTop + U(84);
  const realExit = maze.exits[maze.trueExit];
  const realSpot = animal.spots[maze.trueExit % animal.spots.length];
  c.textAlign = 'left';
  if (opts.showSolution) {
    c.fillStyle = pal.ink;
    c.font = font(700, U(52), pal.display);
    c.fillText(`FACIT: ${realExit.letter}, ${realSpot.name.toUpperCase()}`, m, fy);
    c.fillStyle = pal.muted;
    c.font = font(400, U(32), pal.body);
    c.fillText(`${animal.childName} gemmer sig ved ${realSpot.name.toLowerCase()}.`, m, fy + U(62));
  } else {
    c.fillStyle = pal.ink;
    c.font = font(700, U(52), pal.display);
    c.fillText(`HVOR GEMMER ${animal.childName.toUpperCase()} SIG?`, m, fy);
    c.fillStyle = pal.muted;
    c.font = font(400, U(32), pal.body);
    c.fillText('Tegn vejen, og sæt ring om bogstavet.', m, fy + U(62));
  }

  if (opts.showClues && clues.length) {
    let x = m + innerW * 0.47;
    c.fillStyle = pal.muted;
    c.font = font(600, U(30), pal.body);
    c.textAlign = 'left';
    const detour = level && level.clueMode === 'detour';
    c.fillText(detour ? 'Hent dem alle, før du går ud' : 'Saml på vejen', x, fy - U(26));
    const r = U(30);
    c.font = font(400, U(28), pal.body);
    for (const it of clues) {
      const frame = found.has(it.cell) ? { fill: pal.found, stroke: pal.ink } : { fill: pal.sheet, stroke: pal.ink };
      drawClueMarker(c, it.id, x + r, fy + U(36), r, frame);
      c.fillStyle = pal.ink;
      c.fillText(it.label, x + 2 * r + U(14), fy + U(46));
      x += 2 * r + U(36) + c.measureText(it.label).width;
    }
  }

  c.textAlign = 'right';
  c.fillStyle = pal.ink;
  c.font = font(600, U(30), pal.body);
  c.fillText(`Ark ${seedToCode(maze.seed)}`, width - m, fy);
  c.fillStyle = pal.muted;
  c.font = font(400, U(26), pal.body);
  c.fillText(SITE, width - m, fy + U(58));

  c.restore();
  return { mazeX, mazeY, cell, mazeW, mazeH };
}
