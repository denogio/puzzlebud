// The clue drawings: the reader keeps to the rules in art/README.md, the
// drawings in src/art.ts are the files in art/, and the picture levels wait
// until every drawing is there.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { parse, check, drawShapes } from '../src/svg.ts';
import { ART } from '../src/art.ts';
import { PICTURED, allDrawn, offeredLevels, pictureOf } from '../src/pictures.ts';
import { LEVELS } from '../src/levels.ts';
import { recorder } from '../../../packages/core/test/helpers.ts';
import { DIR } from './helpers.ts';

const HEAD = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="#000" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">';
const GOOD = `${HEAD}<path d="M 20 80 L 50 20 L 80 80 Z" fill="#fff"/><circle cx="50" cy="60" r="6" fill="#000" stroke="none"/><g stroke-width="2"><line x1="30" y1="90" x2="70" y2="90"/></g></svg>`;

test('a drawing that keeps the rules reads into shapes', () => {
  assert.deepEqual(check(GOOD), []);
  const shapes = parse(GOOD);
  assert.equal(shapes.length, 3);
  assert.deepEqual(shapes[0], { path: [['M', 20, 80], ['L', 50, 20], ['L', 80, 80], ['Z']], fill: 'white', stroke: 'black', width: 3 });
  assert.equal(shapes[1]!.fill, 'black');
  assert.equal(shapes[1]!.stroke, 'none');
  assert.equal(shapes[2]!.width, 2);
});

test('a drawing that breaks the rules is refused, with the reason', () => {
  const bad: [string, RegExp][] = [
    [GOOD.replace('viewBox="0 0 100 100"', 'viewBox="0 0 24 24"'), /viewBox/],
    [GOOD.replace('M 20 80', 'm 20 80'), /path command m/],
    [GOOD.replace('fill="#fff"', 'fill="#f80"'), /colour/],
    [GOOD.replace('</svg>', '<text>A</text></svg>'), /text/],
    [GOOD.replace('</svg>', '<rect x="5" y="5" width="9" height="9"/></svg>'), /rect/],
    [GOOD.replace('M 20 80', 'M 2 80'), /outside 4 to 96/],
    [GOOD.replace('stroke-width="2"', 'stroke-width="5"'), /stroke-width 5/],
    [GOOD.replace(' stroke-linecap="round"', ''), /round/],
    [GOOD.replace('</svg>', `<!-- ${'x'.repeat(6200)} --></svg>`), /6 KB/]
  ];
  for (const [src, why] of bad) assert.ok(check(src).some((p) => why.test(p)), `${why}: ${check(src)}`);
});

test('a drawing is drawn as vectors into its square, ink and paper only', () => {
  const { ctx, log } = recorder();
  drawShapes(ctx, parse(GOOD), 100, 200, 50, { ink: '#000', paper: '#fff' });
  const moves = log.filter(([n]) => n === 'moveTo');
  assert.deepEqual(moves[0], ['moveTo', 110, 240]);
  const paints = log.filter(([n, k]) => n === 'set' && (k === 'fillStyle' || k === 'strokeStyle')).map(([, , v]) => v);
  assert.deepEqual([...new Set(paints)].sort(), ['#000', '#fff']);
});

test('the drawings in src/art.ts are the files in art/, each keeping the rules', async () => {
  const files = (await readdir(DIR + 'art')).filter((f) => f.endsWith('.svg'));
  assert.deepEqual(files.map((f) => f.slice(0, -4)).sort(), Object.keys(ART).sort());
  for (const f of files) {
    const id = f.slice(0, -4);
    assert.ok(PICTURED.includes(id), `${id} is not a word with a drawing`);
    assert.equal(ART[id], (await readFile(`${DIR}art/${f}`, 'utf8')).trim(), `${id}: src/art.ts is not art/${f}`);
    assert.deepEqual(check(ART[id]!), [], id);
  }
});

test('the picture levels are offered only once every drawing is there', () => {
  const keys = (art: Record<string, string>) => offeredLevels(art).map((l) => l.key);
  const some = { cat: GOOD };
  const all = Object.fromEntries(PICTURED.map((id) => [id, GOOD]));
  assert.equal(allDrawn(some), false);
  assert.deepEqual(keys(some), LEVELS.filter((l) => l.clues === 'text').map((l) => l.key));
  assert.equal(allDrawn(all), true);
  assert.deepEqual(keys(all), LEVELS.map((l) => l.key));
  assert.equal(pictureOf('dog', some), null);
  assert.equal(pictureOf('cat', some)!.length, 3);
  // what the page offers today
  assert.deepEqual(offeredLevels().map((l) => l.key), allDrawn() ? LEVELS.map((l) => l.key) : ['hard', 'very-hard', 'expert']);
});
