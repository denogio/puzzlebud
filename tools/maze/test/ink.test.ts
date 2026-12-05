// The printed sheet (mono: print, PDF and PNG) is black on white: no colour
// and no grey areas, on the worksheet and the facit. The app hands drawSheet
// the design's palette, with its colours; here it gets a palette of loud
// colours, and every colour the mono sheet sets on the canvas (fillStyle,
// strokeStyle, shadows) must still be black or white: no colour, and no grey
// either, so no grey area can be filled. The only greys left on a real canvas
// are the antialiased edges of black lines (the pixel check in the report
// found nothing else).
//
// The screen keeps the design's colours, but shows the same sheet: the same
// calls in the same order, only colours, line widths and the dotted route
// differ.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decodeSheet, encodeSheet } from '../src/code.ts';
import { generate } from '../src/engine.ts';
import { LEVELS } from '../src/levels.ts';
import { ANIMAL_KEYS, animalFor } from '../src/themes.ts';
import { drawSheet, sheetItems, inkOnPaper, PRINT_PX } from '../src/sheet.ts';
import { drawHidingSpotIcon, drawClueMarker } from '../src/art.ts';
import { recorder, toolTexts, PAL } from '../../../packages/core/test/helpers.ts';
import type { Call } from '../../../packages/core/test/helpers.ts';

const { t } = await toolTexts(new URL('..', import.meta.url).pathname);
const INK = new Set(['#000', '#fff']);

// Every colour a drawing set, and every call that could bring in another
// colour or a see-through grey.
function colours(log: Call[]): string[] {
  return log.filter((c) => c[0] === 'set' && ['fillStyle', 'strokeStyle', 'shadowColor'].includes(String(c[1]))).map((c) => String(c[2]));
}
function tints(log: Call[]): Call[] {
  return log.filter((c) => (c[0] === 'set' && ['globalAlpha', 'globalCompositeOperation', 'filter', 'shadowBlur'].includes(String(c[1])))
    || ['createLinearGradient', 'createRadialGradient', 'createConicGradient', 'createPattern', 'drawImage', 'putImageData'].includes(c[0]));
}

function sheetLog(code: string, print: boolean, facit: boolean, mono = true): Call[] {
  const s = decodeSheet(code)!;
  const maze = generate(s.level, s.seed);
  const animal = animalFor(s.animalKey, t('da'));
  // On screen: a child's line halfway along the route, with an item found.
  const player = print ? [] : maze.solution.slice(0, Math.ceil(maze.solution.length / 2));
  const found = new Set(print ? [] : sheetItems(animal, maze).clues.slice(0, 1).map((it) => it.cell));
  const { ctx, log } = recorder();
  drawSheet(ctx, PRINT_PX.w, PRINT_PX.h, {
    maze, animal, animalKey: s.animalKey, level: s.level, code, pal: PAL, t: t('da'), lang: 'da',
    print, mono, showClues: s.clues, showSolution: facit, player, found, solved: false
  });
  return log;
}

test('the sheet palette is black on white whatever the design palette is', () => {
  const pal = inkOnPaper(PAL);
  for (const key of ['sheet', 'ink', 'muted', 'start', 'route', 'solution', 'found'] as const) assert.ok(INK.has(pal[key]), `${key}: ${pal[key]}`);
  assert.equal(pal.display, PAL.display);
  assert.equal(pal.body, PAL.body);
});

for (const level of LEVELS) {
  test(`${level.key}: worksheet and facit in mono are black on white (and with a line and an item found)`, () => {
    // With items and without, across the animals.
    for (const [i, clues] of [[0, true], [1, false]] as [number, boolean][]) {
      const animalKey = ANIMAL_KEYS[(LEVELS.indexOf(level) * 2 + i) % ANIMAL_KEYS.length]!;
      const code = encodeSheet({ level, animalKey, clues, seed: 7 + i });
      for (const print of [true, false]) {
        for (const facit of [false, true]) {
          const log = sheetLog(code, print, facit);
          const what = `${code} ${print ? 'print' : 'screen'} ${facit ? 'facit' : 'worksheet'}`;
          const used = new Set(colours(log));
          assert.ok(used.size > 0, what);
          for (const c of used) assert.ok(INK.has(c), `${what}: ${c}`);
          assert.deepEqual(tints(log), [], what);
          if (facit) assert.ok(log.some((c) => c[0] === 'setLineDash'), `${what}: the facit route is dotted`);
        }
      }
    }
  });
}

// Everything but the look: colours, line widths and the dash of the route.
// A box's rule sits inside the box (core's box()), so the ruled rectangle
// moves in with a heavier rule while the box stays where it is: strokeRect
// keeps its place in the order but not its numbers.
function layout(log: Call[]): Call[] {
  return log
    .filter((c) => !(c[0] === 'set' && ['fillStyle', 'strokeStyle', 'lineWidth'].includes(String(c[1]))) && c[0] !== 'setLineDash')
    .map((c) => (c[0] === 'strokeRect' ? ['strokeRect'] : c));
}

test('the screen keeps the design colours, with the same content and layout as the mono sheet', () => {
  for (const level of LEVELS) {
    const code = encodeSheet({ level, animalKey: ANIMAL_KEYS[LEVELS.indexOf(level)]!, clues: true, seed: 7 });
    for (const facit of [false, true]) {
      const screen = sheetLog(code, false, facit, false), mono = sheetLog(code, false, facit, true);
      assert.deepEqual(layout(screen), layout(mono), `${code} ${facit ? 'facit' : 'worksheet'}`);
      const used = new Set(colours(screen));
      assert.ok(used.has(PAL.start), 'the start box in the design colour');
      if (facit) assert.ok(used.has(PAL.solution) && used.has(PAL.found), 'the facit route and the goal in the design colours');
    }
  }
});

test('every hiding place and every item is drawn in black and white', () => {
  const spots = ['oak', 'cave', 'tent', 'pine', 'barn', 'house', 'burrow', 'nest', 'water', 'bush', 'bamboo', 'palm', 'ice', 'moss'];
  const items = ['feather', 'pinecone', 'acorn', 'paw', 'berry', 'yarn', 'leaf', 'fish', 'water', 'carrot', 'star', 'bamboo', 'banana', 'unknown'];
  for (const s of spots) {
    const { ctx, log } = recorder();
    drawHidingSpotIcon(ctx, s, 100, 100, 80);
    for (const c of colours(log)) assert.ok(INK.has(c), `${s}: ${c}`);
    assert.deepEqual(tints(log), []);
  }
  for (const id of items) {
    for (const found of [false, true]) {
      const { ctx, log } = recorder();
      drawClueMarker(ctx, id, 100, 100, 30, found ? { heavy: true } : {});
      for (const c of colours(log)) assert.ok(INK.has(c), `${id}: ${c}`);
      assert.deepEqual(tints(log), []);
    }
  }
});
