// The printed sheet (mono: print, PDF and PNG) is black on white: no colour
// and no grey areas, on the worksheet and the facit (docs/DECISIONS.md,
// no. 9). The test hands drawSheet a palette of loud colours; every colour
// the mono sheet sets on the canvas must still be pure black or white. The
// only greys left on a real canvas are the antialiased edges of black ink.
//
// The screen keeps the design's colours but shows the same sheet: the same
// calls in the same order; only colours and line widths may differ.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generate } from '../src/engine.ts';
import { LEVELS } from '../src/levels.ts';
import { drawSheet, monoPalette, PRINT_PX } from '../src/sheet.ts';
import { recorder, PAL } from '../../../packages/core/test/helpers.ts';
import type { Call } from '../../../packages/core/test/helpers.ts';
import { sourceFor, t } from './helpers.ts';
import type { WordLang } from '../src/code.ts';

const INK = new Set(['#000000', '#ffffff']);

function colours(log: Call[]): string[] {
  return log.filter((c) => c[0] === 'set' && ['fillStyle', 'strokeStyle', 'shadowColor'].includes(String(c[1]))).map((c) => String(c[2]).toLowerCase());
}
function tints(log: Call[]): Call[] {
  return log.filter((c) => (c[0] === 'set' && ['globalAlpha', 'globalCompositeOperation', 'filter', 'shadowBlur'].includes(String(c[1])))
    || ['createLinearGradient', 'createRadialGradient', 'createConicGradient', 'createPattern', 'drawImage', 'putImageData'].includes(c[0]));
}

function draw(li: number, lang: string, wordLang: WordLang, facit: boolean, mono: boolean, print = true) {
  const level = LEVELS[li]!;
  const puzzle = generate(level, 4242 + li, sourceFor('animals', wordLang));
  const { ctx, log } = recorder();
  const layout = drawSheet(ctx, PRINT_PX.w, PRINT_PX.h, {
    puzzle, level, theme: 'animals', wordLang, code: 'ABC123', pal: PAL, t: t(lang), lang, print, mono, showSolution: facit,
    // on screen: a word found and a line being dragged
    found: print ? undefined : new Set([0]),
    drag: print ? null : { from: 0, to: 1 }
  });
  return { log, layout };
}

test('the mono palette is black on white, with the design fonts', () => {
  const mono = monoPalette(PAL);
  for (const k of ['sheet', 'ink', 'muted', 'start', 'route', 'solution', 'found'] as const) assert.ok(INK.has(mono[k]), `${k}: ${mono[k]}`);
  assert.equal(mono.display, PAL.display);
  assert.equal(mono.body, PAL.body);
});

for (const [li, level] of LEVELS.entries()) {
  test(`${level.key}: worksheet and facit in mono are black on white, in both languages`, () => {
    for (const lang of ['da', 'en']) for (const wordLang of ['da', 'en'] as const) for (const facit of [false, true]) for (const print of [true, false]) {
      const { log } = draw(li, lang, wordLang, facit, true, print);
      const what = `${lang}/${wordLang} ${print ? 'print' : 'screen'} ${facit ? 'facit' : 'worksheet'}`;
      const used = new Set(colours(log));
      assert.ok(used.size > 0, what);
      for (const c of used) assert.ok(INK.has(c), `${what}: ${c}`);
      assert.deepEqual(tints(log), [], what);
    }
  });
}

// Everything but the look: colours and line widths.
const layoutOf = (log: Call[]) => log.filter((c) => !(c[0] === 'set' && ['fillStyle', 'strokeStyle', 'lineWidth'].includes(String(c[1]))));

test('the screen keeps the design colours, with the same content and layout as the mono sheet', () => {
  for (const li of LEVELS.keys()) for (const facit of [false, true]) {
    const screen = draw(li, 'da', 'da', facit, false), mono = draw(li, 'da', 'da', facit, true);
    assert.deepEqual(layoutOf(screen.log), layoutOf(mono.log), `${LEVELS[li]!.key} ${facit ? 'facit' : 'worksheet'}`);
    assert.deepEqual(screen.layout, mono.layout);
    const used = new Set(colours(screen.log));
    assert.ok(used.has(PAL.muted), 'the grid lines in the design colour');
    if (facit) assert.ok(used.has(PAL.solution), 'the facit rings in the design colour');
  }
});
