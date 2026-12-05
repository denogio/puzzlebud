// A small reader for the animal drawings (tools/maze/art/animals/*.svg) and
// a painter that draws them on a 2D canvas as vector paths: moveTo, lineTo,
// bezierCurveTo, arc and ellipse. So an animal is drawn the same way as the
// rest of the sheet, synchronously, and stays sharp on screen, in print, in
// the PNG and in the PDF at 300 dpi. No Image, no Path2D, nothing to load.
//
// It reads only what the drawings use and throws on anything else, so a
// drawing that needs more is caught by the tests and not drawn wrong:
//   <svg viewBox="0 0 100 100">, <g>, <path d> with absolute M L C Z,
//   <circle>, <ellipse>, <line>, and the attributes fill, stroke,
//   stroke-width, stroke-linecap and stroke-linejoin (inherited from <g>).

type Geo =
  | { kind: 'path'; ops: (string | number)[] }
  | { kind: 'circle'; cx: number; cy: number; r: number }
  | { kind: 'ellipse'; cx: number; cy: number; rx: number; ry: number }
  | { kind: 'line'; x1: number; y1: number; x2: number; y2: number };

export interface Style { fill: string; stroke: string; width: number; cap: CanvasLineCap; join: CanvasLineJoin }
export type Shape = Style & { geo: Geo };

const STYLE_ATTRS: Record<string, keyof Style> = {
  fill: 'fill', stroke: 'stroke', 'stroke-width': 'width', 'stroke-linecap': 'cap', 'stroke-linejoin': 'join'
};
const GEO_ATTRS: Record<string, string[]> = {
  svg: ['xmlns', 'viewBox'], g: [], path: ['d'], circle: ['cx', 'cy', 'r'],
  ellipse: ['cx', 'cy', 'rx', 'ry'], line: ['x1', 'y1', 'x2', 'y2']
};

function num(v: string | undefined, what: string): number {
  const n = Number(v);
  if (v === undefined || v.trim() === '' || !Number.isFinite(n)) throw new Error(`svg: ${what} is not a number (${v})`);
  return n;
}

/** The commands and numbers of a path's d, checked: absolute M, L, C and Z only. */
export function parsePath(d: string): (string | number)[] {
  const tokens = d.match(/[A-Za-z]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g) || [];
  if (tokens.join('').length !== d.replace(/[\s,]/g, '').length) throw new Error(`svg: a path with something else than numbers and commands (${d})`);
  const ops: (string | number)[] = [];
  const ARGS: Record<string, number> = { M: 2, L: 2, C: 6, Z: 0 };
  let i = 0, cmd = '';
  while (i < tokens.length) {
    const t = tokens[i]!;
    if (/[A-Za-z]/.test(t)) {
      if (!(t in ARGS)) throw new Error(`svg: path command ${t} is not supported (only absolute M L C Z)`);
      cmd = t; i++;
      ops.push(cmd);
      if (cmd === 'Z') continue;
    } else {
      // A repeated command without its letter; after M it means L.
      if (!cmd || cmd === 'Z') throw new Error(`svg: a number with no command in a path (${d})`);
      if (cmd === 'M') cmd = 'L';
      ops.push(cmd);
    }
    for (let k = 0; k < ARGS[cmd]!; k++) {
      const v = tokens[i++];
      if (v === undefined || /[A-Za-z]/.test(v)) throw new Error(`svg: ${cmd} needs ${ARGS[cmd]} numbers (${d})`);
      ops.push(Number(v));
    }
  }
  if (ops[0] !== 'M') throw new Error(`svg: a path must start with M (${d})`);
  return ops;
}

/** The shapes of an animal drawing, in drawing order, each with its own style. */
export function parseSvg(svg: string): Shape[] {
  const shapes: Shape[] = [];
  const stack: Style[] = [{ fill: '#000', stroke: 'none', width: 1, cap: 'butt', join: 'miter' }];
  const rest = svg.replace(/<([a-z]+)((?:\s+[\w:-]+="[^"]*")*)\s*(\/?)>|<\/([a-z]+)>/g, (all, tag: string | undefined, attrText: string, selfClose: string, end: string | undefined) => {
    if (end) {
      if (end !== 'g' && end !== 'svg') throw new Error(`svg: unexpected </${end}>`);
      if (stack.length < 2) throw new Error(`svg: </${end}> without its start`);
      stack.pop();
      return '';
    }
    const allowed = GEO_ATTRS[tag!];
    if (!allowed) throw new Error(`svg: <${tag}> is not supported`);
    const attrs: Record<string, string> = {};
    for (const m of attrText.matchAll(/([\w:-]+)="([^"]*)"/g)) attrs[m[1]!] = m[2]!;
    const style: Style = { ...stack[stack.length - 1]! };
    for (const [name, value] of Object.entries(attrs)) {
      const key = STYLE_ATTRS[name];
      if (key === 'width') style.width = num(value, name);
      else if (key === 'cap') style.cap = value as CanvasLineCap;
      else if (key === 'join') style.join = value as CanvasLineJoin;
      else if (key) style[key] = value;
      else if (!allowed.includes(name)) throw new Error(`svg: <${tag}> ${name}= is not supported`);
    }
    if (tag === 'svg' && attrs.viewBox !== '0 0 100 100') throw new Error(`svg: the viewBox must be 0 0 100 100 (${attrs.viewBox})`);
    if (tag === 'svg' || tag === 'g') {
      if (selfClose) throw new Error(`svg: <${tag}/> is empty`);
      stack.push(style);
      return '';
    }
    if (!selfClose) throw new Error(`svg: <${tag}> must close itself`);
    const n = (k: string) => num(attrs[k], `<${tag}> ${k}`);
    const geo: Geo = tag === 'path' ? { kind: 'path', ops: parsePath(attrs.d ?? '') }
      : tag === 'circle' ? { kind: 'circle', cx: n('cx'), cy: n('cy'), r: n('r') }
      : tag === 'ellipse' ? { kind: 'ellipse', cx: n('cx'), cy: n('cy'), rx: n('rx'), ry: n('ry') }
      : { kind: 'line', x1: n('x1'), y1: n('y1'), x2: n('x2'), y2: n('y2') };
    shapes.push({ ...style, geo });
    return '';
  });
  if (stack.length !== 1) throw new Error('svg: an element is not closed');
  if (rest.trim()) throw new Error(`svg: text the reader does not know: ${rest.trim().slice(0, 40)}`);
  return shapes;
}

function trace(c: CanvasRenderingContext2D, geo: Geo): void {
  if (geo.kind === 'circle') c.arc(geo.cx, geo.cy, geo.r, 0, Math.PI * 2);
  else if (geo.kind === 'ellipse') c.ellipse(geo.cx, geo.cy, geo.rx, geo.ry, 0, 0, Math.PI * 2);
  else if (geo.kind === 'line') { c.moveTo(geo.x1, geo.y1); c.lineTo(geo.x2, geo.y2); }
  else {
    const o = geo.ops as number[];
    for (let i = 0; i < o.length;) {
      const cmd = geo.ops[i++];
      if (cmd === 'M') c.moveTo(o[i++]!, o[i++]!);
      else if (cmd === 'L') c.lineTo(o[i++]!, o[i++]!);
      else if (cmd === 'C') c.bezierCurveTo(o[i++]!, o[i++]!, o[i++]!, o[i++]!, o[i++]!, o[i++]!);
      else c.closePath();
    }
  }
}

/** Draws the shapes in the drawing's own units (0..100): fill first, then the stroke, as SVG does. */
export function drawShapes(c: CanvasRenderingContext2D, shapes: readonly Shape[]): void {
  for (const s of shapes) {
    c.beginPath();
    trace(c, s.geo);
    if (s.fill !== 'none') { c.fillStyle = s.fill; c.fill(); }
    if (s.stroke !== 'none' && s.width > 0) {
      c.strokeStyle = s.stroke;
      c.lineWidth = s.width;
      c.lineCap = s.cap;
      c.lineJoin = s.join;
      c.stroke();
    }
  }
}
