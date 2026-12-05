// The sheet draws in both languages, as worksheet and facit, with letters
// large enough to read.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generate } from '../src/engine.ts';
import { LEVELS } from '../src/levels.ts';
import { drawSheet, lineBetween, listOrder, LETTER, PRINT_PX, SHEET } from '../src/sheet.ts';
import { recorder, texts, PAL } from '../../../packages/core/test/helpers.ts';
import { sourceFor, t } from './helpers.ts';
import type { WordLang, ThemeKey } from '../src/code.ts';

function draw(li: number, lang: string, wordLang: WordLang, theme: ThemeKey, facit: boolean) {
  const level = LEVELS[li]!;
  const puzzle = generate(level, 31337, sourceFor(theme, wordLang));
  const { ctx, log } = recorder();
  const layout = drawSheet(ctx, PRINT_PX.w, PRINT_PX.h, {
    puzzle, level, theme, wordLang, code: 'ABC123', pal: PAL, t: t(lang), lang, print: true, showSolution: facit
  });
  return { puzzle, log, layout: layout! };
}

test('the sheet shows the grid, every word on the list, the title and the task', () => {
  for (const lang of ['da', 'en']) {
    for (const wordLang of ['da', 'en'] as const) {
      const { puzzle, log } = draw(2, lang, wordLang, 'animals', false);
      const shown = texts(log);
      for (const p of puzzle.words) assert.ok(shown.includes(p.word), `${p.word} on the list`);
      assert.ok(shown.includes(t(lang)('sheet.title.animals').toLocaleUpperCase(lang)));
      assert.ok(shown.includes(t(lang)('sheet.task')));
      assert.ok(shown.some((s) => s.includes('ABC123')), 'the code in the footer');
      // every cell's letter
      assert.ok(shown.filter((s) => s.length === 1).length >= puzzle.cols * puzzle.rows);
      assert.ok(!shown.some((s) => /^(sheet|level|theme|play|wordLang)\./.test(s)), 'no missing keys');
    }
  }
});

test('the facit rings every word and says so; the worksheet rings none', () => {
  const sheet = draw(4, 'da', 'da', 'food', false);
  const facit = draw(4, 'da', 'da', 'food', true);
  const arcs = (log: typeof sheet.log) => log.filter(([n]) => n === 'arc').length;
  assert.equal(arcs(sheet.log), 0);
  assert.equal(arcs(facit.log), facit.puzzle.words.length * 2);
  const shown = texts(facit.log);
  assert.ok(shown.includes('FACIT'));
  assert.ok(shown.includes(t('da')('sheet.solution', { count: facit.puzzle.words.length })));
});

test('the letters are at least 5 mm on A4, on every level', () => {
  for (const [li, level] of LEVELS.entries()) {
    const { layout } = draw(li, 'en', 'en', 'nature', false);
    const mmPerPx = SHEET.w / 10 / PRINT_PX.w;
    const letterMm = layout.cell * LETTER * mmPerPx;
    assert.ok(letterMm >= 5, `${level.key}: ${letterMm.toFixed(2)} mm`);
    assert.equal(layout.cols, level.cols);
  }
});

test('the list is in alphabetical order for the words\' language', () => {
  const puzzle = generate(LEVELS[4]!, 8, sourceFor('animals', 'da'));
  const words = listOrder(puzzle, 'da').map((i) => puzzle.words[i]!.word);
  assert.deepEqual(words, [...words].sort((a, b) => a.localeCompare(b, 'da')));
});

test('a drag follows straight lines and true slants only', () => {
  assert.deepEqual(lineBetween(10, 0, 4), { dr: 0, dc: 1, len: 5 });
  assert.deepEqual(lineBetween(10, 44, 0), { dr: -1, dc: -1, len: 5 });
  assert.equal(lineBetween(10, 0, 12), null);
  assert.equal(lineBetween(10, 3, 3), null);
});
