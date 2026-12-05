// Maze illustrations: the animals, the hiding places and the clue items,
// drawn as vector paths on a 2D canvas so they stay sharp at any print size.
// The hiding places and items are black line art on white, on screen and in
// print: a printed sheet has no colour and no grey areas, and the screen shows
// the same drawings. What colour used to tell apart (a berry from a ball of
// yarn, a star from a berry) is told by shape.
//
// The animals are the drawings in tools/maze/art/animals/. The hiding places
// and items keep the size and place of the first version
// (legacy/eventyrlabyrint-v1.html), drawn anew as line art.
//
// Every function takes a CanvasRenderingContext2D first and draws centred on
// (cx, cy) at size s (or radius r).

import { ANIMAL_SVG } from './animals.ts';
import { parseSvg, drawShapes } from './svg.ts';
import type { Shape } from './svg.ts';

const INK = '#000';
const PAPER = '#fff';

/** Fills the current path white, then rules it black. */
function paint(c: CanvasRenderingContext2D, lw: number): void {
  c.fillStyle = PAPER;
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = lw;
  c.stroke();
}

/** Black lines only. */
function ink(c: CanvasRenderingContext2D, lw: number): void {
  c.strokeStyle = INK;
  c.lineWidth = lw;
  c.stroke();
}

/** A solid black shape (an opening, a pupil, a pad). */
function solid(c: CanvasRenderingContext2D): void {
  c.fillStyle = INK;
  c.fill();
}

/**
 * Overlapping circles as one white shape with only its outer edge ruled:
 * every circle ruled at twice the line width, then all filled white, so the
 * inner halves of the rules (and the rules inside the shape) are covered.
 */
function blob(c: CanvasRenderingContext2D, circles: [number, number, number][], lw: number): void {
  c.beginPath();
  for (const [x, y, r] of circles) { c.moveTo(x + r, y); c.arc(x, y, r, 0, Math.PI * 2); }
  c.strokeStyle = INK;
  c.lineWidth = 2 * lw;
  c.stroke();
  c.fillStyle = PAPER;
  c.fill();
}

// The animals, from the drawings in tools/maze/art/animals/ (an adult and a
// young for each story): black lines on a white silhouette, in a 100 x 100
// box. The drawing is centred on (cx, cy) and `size` wide, the young at 78 %
// of it, as before. Each drawing is read once and then drawn as vector paths
// (src/svg.ts), so it is the same on screen, in print, in the PNG and the PDF.
const shapesCache = new Map<string, Shape[]>();

/** The id of the drawing for an animal: 'fox' or 'fox-baby'. */
export function animalArtId(type: string, isBaby?: boolean): string {
  return isBaby ? `${type}-baby` : type;
}

/** The shapes of a drawing; throws for an animal with no drawing. */
export function animalShapes(id: string): Shape[] {
  let shapes = shapesCache.get(id);
  if (!shapes) {
    const svg = ANIMAL_SVG[id];
    if (svg === undefined) throw new Error(`no drawing for the animal ${id}`);
    shapes = parseSvg(svg);
    shapesCache.set(id, shapes);
  }
  return shapes;
}

export function drawAnimal(c: CanvasRenderingContext2D, type: string, cx: number, cy: number, size: number, isBaby?: boolean): void {
  const shapes = animalShapes(animalArtId(type, isBaby));
  const s = isBaby ? size * 0.78 : size;
  c.save();
  c.translate(cx, cy);
  c.scale(s / 100, s / 100);
  c.translate(-50, -50);
  drawShapes(c, shapes);
  c.restore();
}


// One fir: a trunk and three layers, ruled.
function drawPineTree(c: CanvasRenderingContext2D, cx: number, cy: number, s: number, lw: number): void {
  c.save();
  c.translate(cx, cy);
  c.beginPath();
  c.rect(-s * 0.12, s * 0.25, s * 0.24, s * 0.35);
  paint(c, lw);
  for (let i = 2; i >= 0; i--) {
    const yTop = -s * 0.65 + i * s * 0.26;
    const halfW = s * (0.3 + i * 0.14);
    c.beginPath();
    c.moveTo(0, yTop);
    c.lineTo(halfW, yTop + s * 0.38);
    c.lineTo(-halfW, yTop + s * 0.38);
    c.closePath();
    paint(c, lw);
  }
  c.restore();
}

export function drawHidingSpotIcon(c: CanvasRenderingContext2D, type: string, cx: number, cy: number, s: number): void {
  c.save();
  c.translate(cx, cy);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  const lw = Math.max(1.5, s * 0.055);

  if (type === 'oak') {
    // Hul eg: krone, stamme og et sort hul
    c.beginPath();
    c.rect(-s * 0.2, -s * 0.05, s * 0.4, s * 0.48);
    paint(c, lw);
    blob(c, [[0, -s * 0.24, s * 0.34], [-s * 0.24, -s * 0.14, s * 0.22], [s * 0.24, -s * 0.14, s * 0.22]], lw);
    c.beginPath();
    c.ellipse(0, s * 0.24, s * 0.11, s * 0.16, 0, 0, Math.PI * 2);
    solid(c);
  } else if (type === 'cave') {
    // Klippehule / isgrotte: klippen og en sort åbning
    c.beginPath();
    c.moveTo(-s * 0.48, s * 0.4);
    c.lineTo(-s * 0.32, -s * 0.28);
    c.lineTo(0, -s * 0.42);
    c.lineTo(s * 0.34, -s * 0.22);
    c.lineTo(s * 0.48, s * 0.4);
    c.closePath();
    paint(c, lw);
    c.beginPath();
    c.moveTo(-s * 0.1, -s * 0.3);
    c.lineTo(-s * 0.02, -s * 0.12);
    c.moveTo(s * 0.2, -s * 0.18);
    c.lineTo(s * 0.26, 0);
    ink(c, lw * 0.7);
    c.beginPath();
    c.arc(0, s * 0.4, s * 0.24, Math.PI, 0);
    c.closePath();
    solid(c);
  } else if (type === 'tent') {
    // Telt med åben dør
    c.beginPath();
    c.moveTo(0, -s * 0.38);
    c.lineTo(s * 0.46, s * 0.4);
    c.lineTo(-s * 0.46, s * 0.4);
    c.closePath();
    paint(c, lw);
    c.beginPath();
    c.moveTo(0, -s * 0.04);
    c.lineTo(s * 0.18, s * 0.4);
    c.lineTo(-s * 0.18, s * 0.4);
    c.closePath();
    solid(c);
    c.beginPath();
    c.moveTo(0, -s * 0.38);
    c.lineTo(0, -s * 0.48);
    ink(c, lw);
  } else if (type === 'pine') {
    // Grantykning: en lille gran bag en stor
    drawPineTree(c, s * 0.2, s * 0.02, s * 0.6, lw);
    drawPineTree(c, -s * 0.08, -s * 0.02, s * 0.72, lw);
  } else if (type === 'barn' || type === 'house') {
    // Lade (kryds på porten) / hytte (vindue)
    c.beginPath();
    c.rect(-s * 0.34, -s * 0.05, s * 0.68, s * 0.46);
    paint(c, lw);
    c.beginPath();
    c.moveTo(-s * 0.44, -s * 0.04);
    c.lineTo(0, -s * 0.42);
    c.lineTo(s * 0.44, -s * 0.04);
    c.closePath();
    paint(c, lw);
    c.beginPath();
    c.rect(-s * 0.12, s * 0.12, s * 0.24, s * 0.29);
    paint(c, lw);
    if (type === 'barn') {
      c.beginPath();
      c.moveTo(-s * 0.12, s * 0.12);
      c.lineTo(s * 0.12, s * 0.41);
      c.moveTo(s * 0.12, s * 0.12);
      c.lineTo(-s * 0.12, s * 0.41);
      ink(c, lw * 0.7);
    } else {
      c.beginPath();
      c.rect(s * 0.17, s * 0.03, s * 0.12, s * 0.12);
      paint(c, lw * 0.7);
      c.beginPath();
      c.arc(0, -s * 0.17, s * 0.06, 0, Math.PI * 2);
      paint(c, lw * 0.7);
    }
  } else if (type === 'burrow') {
    // Jordhule: en jordvold med et sort hul
    c.beginPath();
    c.arc(0, s * 0.38, s * 0.46, Math.PI, 0);
    c.closePath();
    paint(c, lw);
    c.beginPath();
    c.ellipse(0, s * 0.32, s * 0.24, s * 0.16, 0, 0, Math.PI * 2);
    solid(c);
    c.beginPath();
    c.moveTo(-s * 0.36, s * 0.12);
    c.lineTo(-s * 0.3, s * 0.06);
    c.moveTo(s * 0.3, s * 0.04);
    c.lineTo(s * 0.36, s * 0.1);
    ink(c, lw * 0.7);
  } else if (type === 'nest') {
    // Rede: skål af kviste
    c.beginPath();
    c.ellipse(0, s * 0.18, s * 0.44, s * 0.24, 0, 0, Math.PI * 2);
    paint(c, lw);
    c.beginPath();
    c.ellipse(0, s * 0.12, s * 0.28, s * 0.12, 0, 0, Math.PI * 2);
    solid(c);
    c.beginPath();
    for (const x of [-0.3, -0.12, 0.06, 0.24]) {
      c.moveTo(s * (x - 0.06), s * 0.3);
      c.lineTo(s * (x + 0.1), s * 0.36);
    }
    ink(c, lw * 0.7);
  } else if (type === 'water') {
    // Vandhul: vandet med bølger og to dunhammere i kanten
    c.beginPath();
    c.moveTo(s * 0.22, s * 0.12);
    c.lineTo(s * 0.26, -s * 0.36);
    c.moveTo(s * 0.34, s * 0.14);
    c.lineTo(s * 0.4, -s * 0.24);
    ink(c, lw);
    c.beginPath();
    c.ellipse(s * 0.255, -s * 0.3, s * 0.045, s * 0.1, 0.08, 0, Math.PI * 2);
    c.moveTo(s * 0.43, -s * 0.18);
    c.ellipse(s * 0.39, -s * 0.18, s * 0.04, s * 0.09, 0.15, 0, Math.PI * 2);
    solid(c);
    c.beginPath();
    c.ellipse(0, s * 0.24, s * 0.46, s * 0.18, 0, 0, Math.PI * 2);
    paint(c, lw);
    c.beginPath();
    for (const [x, y] of [[-s * 0.3, s * 0.2], [-s * 0.06, s * 0.3]] as [number, number][]) {
      c.moveTo(x, y);
      c.quadraticCurveTo(x + s * 0.06, y - s * 0.05, x + s * 0.12, y);
      c.quadraticCurveTo(x + s * 0.18, y + s * 0.05, x + s * 0.24, y);
    }
    ink(c, lw * 0.8);
  } else if (type === 'bush') {
    // Busk med sorte bær
    blob(c, [[-s * 0.2, s * 0.14, s * 0.26], [s * 0.2, s * 0.14, s * 0.26], [0, -s * 0.04, s * 0.28]], lw);
    c.beginPath();
    for (const [x, y] of [[-0.12, 0.08], [0.16, 0.16], [0.04, -0.08]] as [number, number][]) {
      c.moveTo(s * x + s * 0.055, s * y);
      c.arc(s * x, s * y, s * 0.055, 0, Math.PI * 2);
    }
    solid(c);
  } else if (type === 'bamboo') {
    // Bambuslund: tre stængler med led og to blade
    const stalks: [number, number, number, number][] = [[-0.22, 0.42, -0.18, -0.36], [0, 0.42, 0, -0.42], [0.22, 0.42, 0.18, -0.32]];
    c.beginPath();
    for (const [x0, y0, x1, y1] of stalks) { c.moveTo(s * x0, s * y0); c.lineTo(s * x1, s * y1); }
    ink(c, Math.max(2.5, s * 0.11) + 2 * lw);
    c.beginPath();
    for (const [x0, y0, x1, y1] of stalks) { c.moveTo(s * x0, s * y0); c.lineTo(s * x1, s * y1); }
    c.strokeStyle = PAPER;
    c.lineWidth = Math.max(2.5, s * 0.11);
    c.stroke();
    c.beginPath();
    for (const [x0, y0, x1, y1] of stalks) {
      for (const f of [0.3, 0.62]) {
        const x = s * (x0 + (x1 - x0) * f), y = s * (y0 + (y1 - y0) * f);
        c.moveTo(x - s * 0.06, y);
        c.lineTo(x + s * 0.06, y);
      }
    }
    ink(c, lw * 0.7);
    c.beginPath();
    c.ellipse(-s * 0.3, -s * 0.15, s * 0.14, s * 0.06, -0.5, 0, Math.PI * 2);
    paint(c, lw);
    c.beginPath();
    c.ellipse(s * 0.28, -s * 0.1, s * 0.14, s * 0.06, 0.5, 0, Math.PI * 2);
    paint(c, lw);
  } else if (type === 'palm') {
    // Palme: stamme og blade
    c.beginPath();
    c.moveTo(-s * 0.05, s * 0.42);
    c.quadraticCurveTo(s * 0.06, 0, 0, -s * 0.18);
    ink(c, Math.max(2.5, s * 0.13));
    for (let a = -2.6; a <= -0.5; a += 0.7) {
      c.beginPath();
      c.ellipse(Math.cos(a) * s * 0.24, -s * 0.2 + Math.sin(a) * s * 0.14, s * 0.24, s * 0.08, a, 0, Math.PI * 2);
      paint(c, lw);
    }
  } else if (type === 'ice') {
    // Isbjerg: toppe, en skyggekant som streg og vandlinjen
    c.beginPath();
    c.moveTo(-s * 0.46, s * 0.4);
    c.lineTo(-s * 0.2, -s * 0.34);
    c.lineTo(0, -s * 0.14);
    c.lineTo(s * 0.18, -s * 0.42);
    c.lineTo(s * 0.46, s * 0.4);
    c.closePath();
    paint(c, lw);
    c.beginPath();
    c.moveTo(s * 0.18, -s * 0.42);
    c.lineTo(s * 0.05, s * 0.4);
    c.moveTo(-s * 0.2, -s * 0.34);
    c.lineTo(-s * 0.16, s * 0.1);
    ink(c, lw * 0.7);
  } else {
    // Høj: en lav, lukket høj med tre græstotter og en kløver (ingen
    // åbning, så den ikke ligner jordhulen)
    c.beginPath();
    c.moveTo(-s * 0.48, s * 0.38);
    c.bezierCurveTo(-s * 0.4, -s * 0.12, s * 0.4, -s * 0.12, s * 0.48, s * 0.38);
    c.closePath();
    paint(c, lw);
    c.beginPath();
    for (const [x, y] of [[-0.28, 0.3], [0.02, 0.32], [0.3, 0.28]] as [number, number][]) {
      c.moveTo(s * (x - 0.06), s * y);
      c.lineTo(s * (x - 0.1), s * (y - 0.12));
      c.moveTo(s * x, s * y);
      c.lineTo(s * x, s * (y - 0.15));
      c.moveTo(s * (x + 0.06), s * y);
      c.lineTo(s * (x + 0.1), s * (y - 0.12));
    }
    ink(c, lw * 0.8);
    c.beginPath();
    c.moveTo(0, -s * 0.02);
    c.lineTo(0, -s * 0.2);
    ink(c, lw * 0.8);
    blob(c, [[0, -s * 0.31, s * 0.08], [-s * 0.08, -s * 0.21, s * 0.08], [s * 0.08, -s * 0.21, s * 0.08]], lw * 0.8);
  }

  c.restore();
}

// An item to collect: a white disc ruled in black with the item in black
// line art. An item collected on screen gets a fill colour for the disc
// (`fill`), or in black and white a heavy ring (`heavy`).
export function drawClueMarker(c: CanvasRenderingContext2D, id: string, cx: number, cy: number, r: number, frame: { fill?: string; heavy?: boolean } = {}): void {
  c.save();
  c.translate(cx, cy);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.beginPath();
  c.arc(0, 0, r, 0, Math.PI * 2);
  c.fillStyle = frame.fill ?? PAPER;
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = Math.max(1.2, r * (frame.heavy ? 0.32 : 0.18));
  c.stroke();
  const lw = Math.max(1, r * 0.12);

  if (id === 'feather') {
    // Fjer: fane og pen
    c.beginPath();
    c.ellipse(r * 0.05, -r * 0.05, r * 0.5, r * 0.2, -0.8, 0, Math.PI * 2);
    paint(c, lw);
    c.beginPath();
    c.moveTo(-r * 0.48, r * 0.48);
    c.lineTo(r * 0.38, -r * 0.38);
    ink(c, lw);
  } else if (id === 'pinecone') {
    // Kogle: aflang med skæl
    c.beginPath();
    c.ellipse(0, 0, r * 0.34, r * 0.52, 0, 0, Math.PI * 2);
    paint(c, lw);
    c.beginPath();
    for (const y of [-0.2, 0.05, 0.3]) {
      c.moveTo(-r * 0.24, r * (y - 0.1));
      c.lineTo(0, r * y);
      c.lineTo(r * 0.24, r * (y - 0.1));
    }
    ink(c, lw * 0.8);
  } else if (id === 'acorn') {
    // Agern: nød og sort hat med stilk
    c.beginPath();
    c.ellipse(0, r * 0.1, r * 0.28, r * 0.36, 0, 0, Math.PI * 2);
    paint(c, lw);
    c.beginPath();
    c.ellipse(0, -r * 0.14, r * 0.36, r * 0.16, 0, 0, Math.PI * 2);
    solid(c);
    c.beginPath();
    c.moveTo(0, -r * 0.28);
    c.lineTo(r * 0.06, -r * 0.46);
    ink(c, lw);
  } else if (id === 'paw') {
    // Pote: sorte trædepuder
    c.beginPath();
    c.arc(0, r * 0.15, r * 0.26, 0, Math.PI * 2);
    c.moveTo(-r * 0.16, -r * 0.18);
    c.arc(-r * 0.28, -r * 0.18, r * 0.12, 0, Math.PI * 2);
    c.moveTo(r * 0.12, -r * 0.28);
    c.arc(0, -r * 0.28, r * 0.12, 0, Math.PI * 2);
    c.moveTo(r * 0.4, -r * 0.18);
    c.arc(r * 0.28, -r * 0.18, r * 0.12, 0, Math.PI * 2);
    solid(c);
  } else if (id === 'berry') {
    // Bær: tre runde bær med stilk
    for (const [x, y] of [[-0.18, 0.14], [0.18, 0.14], [0, -0.12]] as [number, number][]) {
      c.beginPath();
      c.arc(r * x, r * y, r * 0.2, 0, Math.PI * 2);
      paint(c, lw);
    }
    c.beginPath();
    c.moveTo(0, -r * 0.32);
    c.lineTo(r * 0.12, -r * 0.5);
    ink(c, lw);
  } else if (id === 'yarn') {
    // Garnnøgle: kugle med tråde og en løs ende
    c.beginPath();
    c.arc(0, 0, r * 0.42, 0, Math.PI * 2);
    paint(c, lw);
    c.save();
    c.beginPath();
    c.arc(0, 0, r * 0.42, 0, Math.PI * 2);
    c.clip();
    c.beginPath();
    for (const d of [-0.2, 0.05, 0.3]) {
      c.moveTo(-r * 0.5, r * (d - 0.3));
      c.quadraticCurveTo(0, r * (d + 0.05), r * 0.5, r * (d - 0.3));
    }
    ink(c, lw * 0.8);
    c.restore();
    c.beginPath();
    c.moveTo(r * 0.3, r * 0.3);
    c.quadraticCurveTo(r * 0.55, r * 0.45, r * 0.45, r * 0.62);
    ink(c, lw);
  } else if (id === 'leaf') {
    // Blad med midtribbe
    c.beginPath();
    c.ellipse(0, 0, r * 0.48, r * 0.26, -0.5, 0, Math.PI * 2);
    paint(c, lw);
    c.beginPath();
    c.moveTo(-r * 0.5, r * 0.28);
    c.lineTo(r * 0.36, -r * 0.2);
    ink(c, lw * 0.8);
  } else if (id === 'fish') {
    // Fisk: krop, hale og øje
    c.beginPath();
    c.moveTo(r * 0.2, 0);
    c.lineTo(r * 0.52, -r * 0.24);
    c.lineTo(r * 0.52, r * 0.24);
    c.closePath();
    paint(c, lw);
    c.beginPath();
    c.ellipse(-r * 0.08, 0, r * 0.38, r * 0.24, 0, 0, Math.PI * 2);
    paint(c, lw);
    c.beginPath();
    c.arc(-r * 0.26, -r * 0.04, r * 0.06, 0, Math.PI * 2);
    solid(c);
  } else if (id === 'water') {
    // Dråbe
    c.beginPath();
    c.moveTo(0, -r * 0.52);
    c.bezierCurveTo(r * 0.12, -r * 0.3, r * 0.36, -r * 0.06, r * 0.36, r * 0.14);
    c.arc(0, r * 0.14, r * 0.36, 0, Math.PI);
    c.bezierCurveTo(-r * 0.36, -r * 0.06, -r * 0.12, -r * 0.3, 0, -r * 0.52);
    c.closePath();
    paint(c, lw);
  } else if (id === 'carrot') {
    // Gulerod: en spids rod med riller og tre blade i toppen
    c.beginPath();
    c.moveTo(-r * 0.22, -r * 0.22);
    c.lineTo(-r * 0.5, -r * 0.3);
    c.moveTo(-r * 0.22, -r * 0.22);
    c.lineTo(-r * 0.42, -r * 0.46);
    c.moveTo(-r * 0.22, -r * 0.22);
    c.lineTo(-r * 0.3, -r * 0.5);
    ink(c, lw);
    c.beginPath();
    c.moveTo(-r * 0.34, -r * 0.1);
    c.quadraticCurveTo(-r * 0.3, -r * 0.34, -r * 0.1, -r * 0.34);
    c.lineTo(r * 0.44, r * 0.44);
    c.closePath();
    paint(c, lw);
    c.beginPath();
    c.moveTo(-r * 0.12, -r * 0.02);
    c.lineTo(-r * 0.02, -r * 0.1);
    c.moveTo(r * 0.06, r * 0.18);
    c.lineTo(r * 0.14, r * 0.1);
    ink(c, lw * 0.8);
  } else if (id === 'star') {
    // Stjerne / snefnug: femtakket stjerne
    c.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI / 2 + (k * Math.PI) / 5;
      const rr = k % 2 ? r * 0.2 : r * 0.5;
      if (k) c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else c.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    c.closePath();
    paint(c, lw);
  } else if (id === 'bamboo') {
    // Bambusskud: stængel med led
    c.beginPath();
    c.moveTo(-r * 0.2, r * 0.45);
    c.lineTo(r * 0.2, -r * 0.45);
    ink(c, Math.max(1.5, r * 0.28) + 2 * lw);
    c.beginPath();
    c.moveTo(-r * 0.2, r * 0.45);
    c.lineTo(r * 0.2, -r * 0.45);
    c.strokeStyle = PAPER;
    c.lineWidth = Math.max(1.5, r * 0.28);
    c.stroke();
    c.beginPath();
    c.moveTo(-r * 0.14, -r * 0.06);
    c.lineTo(r * 0.14, r * 0.06);
    ink(c, lw * 0.8);
  } else if (id === 'banana') {
    // Banan: halvmåne
    c.beginPath();
    c.arc(0, -r * 0.1, r * 0.46, 0.25, Math.PI - 0.25);
    c.arc(0, -r * 0.32, r * 0.5, Math.PI - 0.5, 0.5, true);
    c.closePath();
    paint(c, lw);
  } else {
    // Ukendt ting: en sort prik
    c.beginPath();
    c.arc(0, 0, r * 0.3, 0, Math.PI * 2);
    solid(c);
  }
  c.restore();
}
