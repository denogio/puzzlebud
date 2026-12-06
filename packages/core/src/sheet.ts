// The A4 sheet every PuzzleBud tool prints: header with the title and a name
// line, footer with the sheet code and the address, and the body in between,
// which the tool draws. One function draws it for the screen, the printer,
// the PNG and the PDF, so what you see is what prints.
//
// Everything is laid out in sheet units of 0.1 mm (2970 x 2100 landscape)
// and scaled to the target canvas, so a 300 dpi print and a phone preview
// share one layout. No DOM: the canvas context is passed in, so Node tests
// can draw with a recording stand-in.
//
// The frame's own words ("Name", "SOLUTION", "Sheet 8P7DS0 · en") come from
// packages/core/locales through sheet.t; the language code is printed next to
// the sheet code, so a sheet can be rebuilt in the language it was made in.

import type { Translate } from './i18n.ts';

/** The sheet's colours and faces, read from the design tokens (see app.ts palette()). */
export interface Palette {
  sheet: string;
  ink: string;
  muted: string;
  start: string;
  route: string;
  solution: string;
  found: string;
  display: string;
  body: string;
}

/** The canvas calls the sheet uses; a real 2D context, or a recorder in tests. */
export type Ctx = CanvasRenderingContext2D;

export interface Frame {
  c: Ctx;
  width: number;
  height: number;
  /** pixels per sheet unit */
  u: number;
  /** sheet units -> pixels */
  U: (v: number) => number;
  m: number;
  innerW: number;
  headRule: number;
  footTop: number;
  /** the footer's first baseline */
  fy: number;
  /** the footer's second baseline */
  fy2: number;
  /** the body's top and bottom */
  top: number;
  bottom: number;
}

export interface SheetHead {
  pal: Palette;
  t: Translate;
  lang: string;
  title: string;
  subtitle: string;
  info: string;
  code: string;
  facit?: boolean;
}

export interface SheetDraw<T> {
  body?: (f: Frame) => T;
  footer?: (f: Frame) => void;
}

export const A4_MM = { w: 297, h: 210 }; // landscape; portrait swaps them
export const SHEET = { w: A4_MM.w * 10, h: A4_MM.h * 10 }; // sheet units, 0.1 mm
export const PRINT_DPI = 300;
export const PRINT_PX = { w: 3508, h: 2480 }; // A4 at 300 dpi
export const SITE = 'puzzlebud.hojgaard.workers.dev';

// The frame's measures, in sheet units. Header and footer are kept low, so
// the body (the puzzle) gets most of the page: from the top margin to the
// body is HEAD_RULE + HEAD_GAP, from the body to the bottom margin FOOT_GAP +
// FOOT_H. Text sizes are the em size in sheet units (62 = 6.2 mm, about 18 pt).
export const MARGIN = 110;
export const HEAD_RULE = 128; // header rule below the top margin
export const HEAD_GAP = 45; // header rule to the body
export const FOOT_H = 128; // footer height above the bottom margin
export const FOOT_GAP = 40; // body to the footer rule
const NAME_W = 720; // the name line, top right

export function font(weight: number, size: number, family: string): string {
  return `${weight} ${Math.round(size * 100) / 100}px ${family}`;
}

// Shrinks a font until the text fits the width; returns the size used.
export function fitText(c: Ctx, text: string, weight: number, size: number, family: string, maxW: number): number {
  let s = size;
  c.font = font(weight, s, family);
  while (s > size * 0.55 && c.measureText(text).width > maxW) {
    s *= 0.94;
    c.font = font(weight, s, family);
  }
  return s;
}

// A filled and/or ruled rectangle; the rule sits inside the box.
export function box(c: Ctx, x: number, y: number, w: number, h: number, fill: string | null, stroke: string | null, lw: number): void {
  if (fill) { c.fillStyle = fill; c.fillRect(x, y, w, h); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.strokeRect(x + lw / 2, y + lw / 2, w - lw, h - lw); }
}

/**
 * Draws a whole sheet and returns what `draw.body` returned.
 *
 * c, width, height  canvas context and its size in pixels (A4 proportions)
 * sheet: {
 *   pal       colours and faces read from the design tokens:
 *             { sheet, ink, muted, solution, display, body, ... }
 *   t, lang   the translator and the language the sheet is made in
 *   title     the big line top left (set in capitals)
 *   subtitle  the line under it
 *   info      the small line top right, under the name line (level, age)
 *   code      the sheet code, printed in the footer
 *   facit     true: a FACIT mark replaces the name line
 * }
 * draw: {
 *   body(f)    draws the puzzle; f is the frame below
 *   footer(f)  draws the left of the footer (the task, a legend)
 * }
 * f: { c, width, height, u, U, m, innerW, headRule, footTop, fy, fy2,
 *      top, bottom } where U(v) turns sheet units into pixels, top and
 *      bottom bound the body, fy and fy2 are the footer's two baselines.
 */
export function drawSheetFrame<T>(c: Ctx, width: number, height: number, sheet: SheetHead, draw: SheetDraw<T>): T | undefined {
  const { pal, t, lang } = sheet;
  const u = width / SHEET.w;
  const U = (v: number) => v * u;

  c.save();
  c.textBaseline = 'alphabetic';
  c.lineJoin = 'miter';
  c.fillStyle = pal.sheet;
  c.fillRect(0, 0, width, height);

  const m = U(MARGIN);
  const innerW = width - 2 * m;

  // ---------------------------------------------------------------- header
  const headTop = m;
  const nameW = U(NAME_W);
  const title = sheet.title.toLocaleUpperCase(lang);
  c.fillStyle = pal.ink;
  c.textAlign = 'left';
  fitText(c, title, 700, U(62), pal.display, innerW - nameW - U(80));
  c.fillText(title, m, headTop + U(54));

  c.fillStyle = pal.muted;
  fitText(c, sheet.subtitle, 400, U(29), pal.body, innerW - nameW - U(80));
  c.fillText(sheet.subtitle, m, headTop + U(100));

  // Name line, or the facit mark on a solution sheet.
  const nameX = width - m - nameW;
  if (sheet.facit) {
    box(c, nameX + nameW - U(250), headTop + U(2), U(250), U(66), pal.solution, null, 0);
    c.fillStyle = pal.sheet;
    c.textAlign = 'center';
    const mark = t('frame.facit');
    fitText(c, mark, 700, U(44), pal.display, U(226));
    c.fillText(mark, nameX + nameW - U(125), headTop + U(51));
  } else {
    c.fillStyle = pal.ink;
    c.textAlign = 'left';
    c.font = font(600, U(29), pal.body);
    c.fillText(t('frame.name'), nameX, headTop + U(54));
    c.strokeStyle = pal.ink;
    c.lineWidth = U(3);
    c.beginPath();
    c.moveTo(nameX + U(100), headTop + U(56));
    c.lineTo(width - m, headTop + U(56));
    c.stroke();
  }
  c.fillStyle = pal.muted;
  c.textAlign = 'right';
  c.font = font(600, U(28), pal.body);
  c.fillText(sheet.info, width - m, headTop + U(100));

  const headRule = headTop + U(HEAD_RULE);
  c.fillStyle = pal.ink;
  c.fillRect(m, headRule, innerW, U(4));

  // ---------------------------------------------------------------- footer rule
  const footH = U(FOOT_H);
  const footTop = height - m - footH;
  c.fillRect(m, footTop, innerW, U(3));

  const f: Frame = {
    c, width, height, u, U, m, innerW, headRule, footTop,
    top: headRule + U(HEAD_GAP), bottom: footTop - U(FOOT_GAP), fy: footTop + U(60), fy2: footTop + U(102)
  };

  // ---------------------------------------------------------------- body and task
  const out = draw.body ? draw.body(f) : undefined;
  if (draw.footer) draw.footer(f);

  // ---------------------------------------------------------------- code and address
  c.textAlign = 'right';
  c.fillStyle = pal.ink;
  c.font = font(600, U(30), pal.body);
  c.fillText(t('frame.code', { code: sheet.code, lang }), width - m, f.fy);
  c.fillStyle = pal.muted;
  c.font = font(400, U(24), pal.body);
  c.fillText(SITE, width - m, f.fy2);

  c.restore();
  return out;
}
