// A small SVG reader for the clue drawings, so they are drawn as vectors on
// the canvas: sharp at 300 dpi, offline, no <img> and no DOM. It reads only
// what art/README.md allows: path (absolute M, L, C and Z), circle, ellipse,
// line, polyline, polygon and g, with fill, stroke and stroke-width, in a
// viewBox of 0 0 100 100. check() says what breaks the rules, so a drawing
// that does not follow them fails the tests instead of printing wrong.
//
// (tools/maze has no SVG reader on main yet; this one is the crossword's own.
// Moving it to packages/core is suggested in the report, not done here.)

import type { Ctx } from '../../../packages/core/src/sheet.ts';

export type Paint = 'none' | 'white' | 'black';

export interface Shape {
  /** absolute commands: ['M', x, y], ['L', x, y], ['C', x1, y1, x2, y2, x, y], ['Z'] */
  path: (string | number)[][];
  fill: Paint;
  stroke: Paint;
  width: number;
}

export const ELEMENTS = ['svg', 'g', 'path', 'circle', 'ellipse', 'line', 'polyline', 'polygon'];
export const MAX_BYTES = 6 * 1024;

const ATTR = /([a-zA-Z][a-zA-Z0-9:-]*)\s*=\s*"([^"]*)"/g;
const TAG = /<\s*(\/?)\s*([a-zA-Z]+)([^>]*?)(\/?)\s*>/g;

function paint(v: string | undefined, inherited: Paint): Paint {
  if (v === undefined) return inherited;
  const s = v.trim().toLowerCase();
  if (s === 'none') return 'none';
  if (s === '#fff' || s === '#ffffff' || s === 'white') return 'white';
  if (s === '#000' || s === '#000000' || s === 'black') return 'black';
  throw new Error(`svg: the colour ${v} is not allowed`);
}

const nums = (s: string) => (s.match(/-?\d*\.?\d+(?:e-?\d+)?/gi) || []).map(Number);

function pathOf(d: string): (string | number)[][] {
  const out: (string | number)[][] = [];
  const parts = d.match(/[a-zA-Z][^a-zA-Z]*/g) || [];
  for (const part of parts) {
    const cmd = part[0]!;
    const n = nums(part.slice(1));
    const size = { M: 2, L: 2, C: 6, Z: 0 }[cmd as 'M' | 'L' | 'C' | 'Z'];
    if (size === undefined) throw new Error(`svg: the path command ${cmd} is not allowed (only absolute M, L, C, Z)`);
    if (size === 0) { if (n.length) throw new Error('svg: Z takes no numbers'); out.push(['Z']); continue; }
    if (!n.length || n.length % size) throw new Error(`svg: ${cmd} needs numbers in sets of ${size}`);
    for (let i = 0; i < n.length; i += size) out.push([i && cmd === 'M' ? 'L' : cmd, ...n.slice(i, i + size)]);
  }
  return out;
}

const K = 0.5523; // a quarter circle as a cubic curve
function ellipsePath(cx: number, cy: number, rx: number, ry: number): (string | number)[][] {
  return [
    ['M', cx + rx, cy],
    ['C', cx + rx, cy + ry * K, cx + rx * K, cy + ry, cx, cy + ry],
    ['C', cx - rx * K, cy + ry, cx - rx, cy + ry * K, cx - rx, cy],
    ['C', cx - rx, cy - ry * K, cx - rx * K, cy - ry, cx, cy - ry],
    ['C', cx + rx * K, cy - ry, cx + rx, cy - ry * K, cx + rx, cy],
    ['Z']
  ];
}

/** Reads a drawing into shapes, or throws with what breaks the rules. */
export function parse(src: string): Shape[] {
  if (/<text|<image|<style|<script|href|url\(|transform/i.test(src)) throw new Error('svg: no text, images, styles, scripts, links or transforms');
  const shapes: Shape[] = [];
  const stack: { fill: Paint; stroke: Paint; width: number }[] = [{ fill: 'black', stroke: 'none', width: 1 }];
  let sawSvg = false;
  for (const m of src.matchAll(TAG)) {
    const [, close, rawName, rawAttrs, selfClose] = m;
    const name = rawName!.toLowerCase();
    if (!ELEMENTS.includes(name)) throw new Error(`svg: <${name}> is not allowed`);
    if (close) { if (name === 'g' || name === 'svg') stack.pop(); continue; }
    const a: Record<string, string> = {};
    for (const [, k, v] of rawAttrs!.matchAll(ATTR)) a[k!] = v!;
    const top = stack[stack.length - 1]!;
    const style = {
      fill: paint(a.fill, top.fill),
      stroke: paint(a.stroke, top.stroke),
      width: a['stroke-width'] !== undefined ? Number(a['stroke-width']) : top.width
    };
    if (name === 'svg') {
      if (a.viewBox?.trim().split(/[\s,]+/).join(' ') !== '0 0 100 100') throw new Error('svg: the viewBox must be 0 0 100 100');
      sawSvg = true;
      if (!selfClose) stack.push(style);
      continue;
    }
    if (name === 'g') { if (!selfClose) stack.push(style); continue; }
    const n = (k: string) => Number(a[k] ?? 0);
    let path: (string | number)[][];
    if (name === 'path') path = pathOf(a.d || '');
    else if (name === 'circle') path = ellipsePath(n('cx'), n('cy'), n('r'), n('r'));
    else if (name === 'ellipse') path = ellipsePath(n('cx'), n('cy'), n('rx'), n('ry'));
    else if (name === 'line') path = [['M', n('x1'), n('y1')], ['L', n('x2'), n('y2')]];
    else {
      const p = nums(a.points || '');
      if (p.length < 4 || p.length % 2) throw new Error(`svg: <${name}> needs points in pairs`);
      path = [];
      for (let i = 0; i < p.length; i += 2) path.push([i ? 'L' : 'M', p[i]!, p[i + 1]!]);
      if (name === 'polygon') path.push(['Z']);
    }
    shapes.push({ path, ...style });
  }
  if (!sawSvg) throw new Error('svg: no <svg> element');
  return shapes;
}

/** What breaks the drawing rules in art/README.md; an empty list means nothing. */
export function check(src: string): string[] {
  const problems: string[] = [];
  if (new TextEncoder().encode(src).length >= MAX_BYTES) problems.push('6 KB or more');
  let shapes: Shape[] = [];
  try { shapes = parse(src); } catch (e) { return [...problems, (e as Error).message]; }
  if (!shapes.length) problems.push('nothing is drawn');
  for (const s of shapes) {
    if (s.stroke === 'white') problems.push('a white stroke');
    if (s.stroke === 'black' && s.width !== 2 && s.width !== 3) problems.push(`stroke-width ${s.width} (3, or 2 for details)`);
    for (const c of s.path) {
      for (const v of c.slice(1) as number[]) if (v < 4 || v > 96) problems.push(`a point at ${v}, outside 4 to 96`);
    }
  }
  if (!/stroke-linecap\s*=\s*"round"/.test(src) || !/stroke-linejoin\s*=\s*"round"/.test(src)) problems.push('round line caps and joins');
  return [...new Set(problems)];
}

/**
 * Draws the shapes into the square (x, y, size), black on white: 'black' is
 * the ink, 'white' the paper, so a drawing is the same on screen and in print.
 */
export function drawShapes(c: Ctx, shapes: readonly Shape[], x: number, y: number, size: number, colours: { ink: string; paper: string }): void {
  const s = size / 100;
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  for (const sh of shapes) {
    c.beginPath();
    for (const cmd of sh.path) {
      const v = (cmd.slice(1) as number[]);
      const px = (i: number) => x + v[i]! * s, py = (i: number) => y + v[i]! * s;
      if (cmd[0] === 'M') c.moveTo(px(0), py(1));
      else if (cmd[0] === 'L') c.lineTo(px(0), py(1));
      else if (cmd[0] === 'C') c.bezierCurveTo(px(0), py(1), px(2), py(3), px(4), py(5));
      else c.closePath();
    }
    if (sh.fill !== 'none') { c.fillStyle = sh.fill === 'white' ? colours.paper : colours.ink; c.fill(); }
    if (sh.stroke !== 'none') { c.strokeStyle = sh.stroke === 'white' ? colours.paper : colours.ink; c.lineWidth = sh.width * s; c.stroke(); }
  }
  c.restore();
}
