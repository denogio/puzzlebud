// The animal drawings: every story has an adult and a young drawing, the
// module the build inlines is the files on disk, and every drawing is read
// and drawn without an error, inside its 100 x 100 box.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ANIMAL_KEYS } from '../src/themes.ts';
import { ANIMAL_SVG } from '../src/animals.ts';
import { drawAnimal, animalArtId, animalShapes } from '../src/art.ts';
import { parseSvg, parsePath } from '../src/svg.ts';
import { recorder } from '../../../packages/core/test/helpers.ts';
import { animalFiles, animalsModule } from './animal-files.ts';

const IDS = ANIMAL_KEYS.flatMap((k) => [k, `${k}-baby`]);

test('14 stories, 28 drawings: an adult and a young for each, and no drawing of an unknown animal', () => {
  assert.equal(ANIMAL_KEYS.length, 14);
  assert.deepEqual(Object.keys(animalFiles()).sort(), [...IDS].sort());
  assert.deepEqual(Object.keys(ANIMAL_SVG).sort(), [...IDS].sort());
  for (const k of ANIMAL_KEYS) {
    assert.equal(animalArtId(k, false), k);
    assert.equal(animalArtId(k, true), `${k}-baby`);
  }
});

test('src/animals.ts is the SVG files as they are (node tools/maze/scripts/animals.ts)', () => {
  const now = readFileSync(new URL('../src/animals.ts', import.meta.url), 'utf8');
  assert.equal(now, animalsModule(), 'run: node tools/maze/scripts/animals.ts');
  assert.deepEqual(ANIMAL_SVG, animalFiles());
});

for (const id of IDS) {
  test(`${id}: read and drawn without an error, black on white, inside the box`, () => {
    const shapes = parseSvg(ANIMAL_SVG[id]!);
    assert.ok(shapes.length >= 5, 'a drawing has a few shapes');
    // A white silhouette first, then black lines, pupils and nose.
    assert.equal(shapes[0]!.fill, '#fff');
    assert.ok(shapes.some((s) => s.fill === '#000'), 'black pupils or nose');
    for (const s of shapes) {
      assert.ok(['#fff', '#000', 'none'].includes(s.fill), s.fill);
      assert.equal(s.stroke, '#000');
    }

    const { ctx, log } = recorder();
    drawAnimal(ctx as unknown as CanvasRenderingContext2D, id.replace(/-baby$/, ''), 500, 400, 200, id.endsWith('-baby'));
    const names = log.map((c) => c[0]);
    assert.deepEqual(names.slice(0, 4), ['save', 'translate', 'scale', 'translate']);
    assert.equal(names.at(-1), 'restore');
    assert.equal(names.filter((n) => n === 'save').length, names.filter((n) => n === 'restore').length);
    assert.equal(names.filter((n) => n === 'beginPath').length, shapes.length);

    // Every point the drawing names lies in the 100 x 100 box (with the
    // half line width around it), so it never draws outside its place.
    for (const c of log) {
      if (!['moveTo', 'lineTo', 'bezierCurveTo', 'arc', 'ellipse'].includes(c[0])) continue;
      const nums = c.slice(1, c[0] === 'arc' ? 3 : c[0] === 'ellipse' ? 3 : undefined) as number[];
      for (const v of nums) assert.ok(Number.isFinite(v) && v >= 0 && v <= 100, `${c[0]} ${v}`);
    }
  });
}

test('drawAnimal keeps the old place and size: centred, size wide, the young at 78 %', () => {
  const at = (baby: boolean) => {
    const { ctx, log } = recorder();
    drawAnimal(ctx as unknown as CanvasRenderingContext2D, 'fox', 300, 200, 100, baby);
    return log.slice(0, 4);
  };
  assert.deepEqual(at(false), [['save'], ['translate', 300, 200], ['scale', 1, 1], ['translate', -50, -50]]);
  assert.deepEqual(at(true), [['save'], ['translate', 300, 200], ['scale', 0.78, 0.78], ['translate', -50, -50]]);
});

test('an unknown animal is an error, not a wrong drawing', () => {
  const { ctx } = recorder();
  assert.throws(() => drawAnimal(ctx as unknown as CanvasRenderingContext2D, 'dragon', 0, 0, 10), /no drawing for the animal dragon/);
  assert.throws(() => animalShapes('fox-adult'), /no drawing/);
});

test('the SVG reader refuses what it does not draw', () => {
  const svg = (inner: string) => `<svg viewBox="0 0 100 100"><g fill="none" stroke="#000">${inner}</g></svg>`;
  assert.equal(parseSvg(svg('<path d="M1 2L3 4C5 6 7 8 9 10Z"/>')).length, 1);
  assert.deepEqual(parsePath('M1 2 3 4Z'), ['M', 1, 2, 'L', 3, 4, 'Z']);
  assert.throws(() => parsePath('M1 2l3 4'), /not supported/);
  assert.throws(() => parsePath('M1 2Q3 4 5 6'), /not supported/);
  assert.throws(() => parsePath('M1 2C3 4'), /needs 6 numbers/);
  assert.throws(() => parseSvg(svg('<rect x="1" y="1" width="2" height="2"/>')), /<rect> is not supported/);
  assert.throws(() => parseSvg(svg('<path transform="scale(2)" d="M1 2L3 4"/>')), /transform= is not supported/);
  assert.throws(() => parseSvg('<svg viewBox="0 0 50 50"></svg>'), /viewBox/);
  assert.throws(() => parseSvg(svg('<circle cx="1" cy="1"/>')), /r is not a number/);
  assert.throws(() => parseSvg('<svg viewBox="0 0 100 100"><g>'), /not closed/);
});
