// The sheet draws in both languages, as worksheet and facit; in mono (print,
// PDF, PNG) it uses black and white only; the cells are big enough to write in.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generate } from '../src/engine.ts';
import { LEVELS } from '../src/levels.ts';
import { drawSheet, monoPalette, PRINT_PX, SHEET } from '../src/sheet.ts';
import { clueOf } from '../src/words.ts';
import { parse } from '../src/svg.ts';
import { recorder, texts, PAL } from '../../../packages/core/test/helpers.ts';
import { entriesFor, locales, t, SEEDS } from './helpers.ts';
import type { Call } from '../../../packages/core/test/helpers.ts';
import type { WordLang } from '../src/code.ts';
import type { Shape } from '../src/svg.ts';

const MM_PER_PX = SHEET.w / 10 / PRINT_PX.w;

function draw(li: number, lang: string, wordLang: WordLang, facit: boolean, { mono = true, seed = 31337, picture }: { mono?: boolean; seed?: number; picture?: (id: string) => Shape[] | null } = {}) {
  const level = LEVELS[li]!;
  const puzzle = generate(level, seed, entriesFor(wordLang));
  const { ctx, log } = recorder();
  const layout = drawSheet(ctx, PRINT_PX.w, PRINT_PX.h, {
    puzzle, level, theme: 'everyday', wordLang, clue: (id) => clueOf(locales[wordLang]!, wordLang, id),
    code: 'ABC123', pal: PAL, t: t(lang), lang, print: mono, showSolution: facit, mono, picture
  });
  return { puzzle, log, layout: layout! };
}

test('the worksheet shows the title, the headings, every number and clue, the task and the code', () => {
  for (const lang of ['da', 'en']) for (const wordLang of ['da', 'en'] as const) for (const li of [2, 4]) {
    const { puzzle, log } = draw(li, lang, wordLang, false);
    const shown = texts(log);
    const joined = shown.join(' ');
    assert.ok(shown.includes(t(lang)('sheet.title').toLocaleUpperCase(lang)));
    assert.ok(shown.includes(t(lang)('sheet.across')) && shown.includes(t(lang)('sheet.down')));
    assert.ok(shown.includes(t(lang)('sheet.task')));
    assert.ok(shown.some((s) => s.includes('ABC123')), 'the code in the footer');
    for (const p of puzzle.words) {
      assert.ok(shown.filter((s) => s === String(p.number)).length >= 2, `number ${p.number} in the grid and by its clue`);
      // every word of the clue is drawn (wrapped over lines)
      for (const w of clueOf(locales[wordLang]!, wordLang, p.id).split(' ')) assert.ok(joined.includes(w), `${wordLang} clue word ${w}`);
      assert.ok(!shown.includes(p.word), `the worksheet does not give away ${p.word}`);
    }
    assert.ok(!shown.some((s) => /^(sheet|level|theme|play|wordLang|words)\./.test(s)), 'no missing keys');
  }
});

test('the facit fills every cell, names every answer and says so', () => {
  const { puzzle, log } = draw(3, 'da', 'da', true);
  const shown = texts(log);
  const letters = puzzle.cells.filter(Boolean).length;
  assert.ok(shown.filter((s) => s.length === 1 && /\p{L}/u.test(s)).length >= letters);
  for (const p of puzzle.words) assert.ok(shown.includes(p.word), p.word);
  assert.ok(shown.includes('FACIT'));
  assert.ok(shown.includes(t('da')('sheet.solution', { count: puzzle.words.length })));
});

// What mono draws with: every colour set on the context.
function colours(log: Call[]): string[] {
  return log.filter(([n, k]) => n === 'set' && (k === 'fillStyle' || k === 'strokeStyle')).map(([, , v]) => String(v).toLowerCase());
}
const isGrey = (c: string) => {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/.exec(c.length === 4 ? '#' + [...c.slice(1)].map((x) => x + x).join('') : c);
  return !!m && m[1] === m[2] && m[2] === m[3];
};

test('mono: worksheet and facit, every level, use black and white only, and no large dark or grey area', () => {
  for (const li of LEVELS.keys()) for (const facit of [false, true]) {
    const { log } = draw(li, 'da', 'da', facit);
    const used = colours(log);
    assert.ok(used.every(isGrey), `${LEVELS[li]!.key}: a colour ${used.filter((c) => !isGrey(c))}`);
    assert.deepEqual([...new Set(used)].sort(), ['#000000', '#ffffff'], 'pure black and white');
    // Big fills are the white paper only; black fills stay small (rules, the facit mark).
    let fill = '';
    for (const call of log) {
      if (call[0] === 'set' && call[1] === 'fillStyle') fill = String(call[2]);
      const [n, , , w, h] = call;
      if (n === 'fillRect' && fill !== '#ffffff') {
        const mm2 = (Number(w) * MM_PER_PX) * (Number(h) * MM_PER_PX);
        assert.ok(mm2 < 300, `${LEVELS[li]!.key}: a dark area of ${mm2.toFixed(0)} mm²`);
      }
    }
  }
});

test('on screen the sheet keeps the design colours; mono maps them all', () => {
  const screen = colours(draw(2, 'en', 'en', true, { mono: false }).log);
  assert.ok(screen.includes(PAL.solution.toLowerCase()), 'the facit letters in the solution colour on screen');
  const mono = monoPalette(PAL);
  for (const k of ['sheet', 'ink', 'muted', 'start', 'route', 'solution', 'found'] as const) assert.ok(['#000000', '#ffffff'].includes(mono[k]));
  assert.equal(mono.display, PAL.display);
});

test('screen and print have the same content and layout', () => {
  const screen = draw(3, 'da', 'en', false, { mono: false });
  const print = draw(3, 'da', 'en', false, { mono: true });
  assert.deepEqual(texts(screen.log), texts(print.log));
  assert.deepEqual(screen.layout, print.layout);
});

test('the cells are at least 8 mm on the easiest level and never below 8 mm on any', () => {
  const sizes = LEVELS.map((level, li) => Math.min(...SEEDS.slice(0, 4).map((seed) => draw(li, 'en', 'en', false, { seed }).layout.cell * MM_PER_PX)));
  for (const [li, mm] of sizes.entries()) assert.ok(mm >= 8, `${LEVELS[li]!.key}: ${mm.toFixed(1)} mm`);
});

test('the text clues stay readable: at least 2.6 mm text on every level', () => {
  for (const li of LEVELS.keys()) for (const wordLang of ['da', 'en'] as const) {
    const { layout } = draw(li, 'da', wordLang, true);
    if (layout.clues === 'text') assert.ok(layout.clueSize * MM_PER_PX >= 2.6, `${LEVELS[li]!.key} ${wordLang}`);
  }
});

const BOX = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="#000" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><rect/></svg>'.replace('<rect/>', '<circle cx="50" cy="50" r="30" fill="#fff"/>');

test('a picture level shows plain text clues until the drawings are there, then the drawings', () => {
  const none = draw(0, 'da', 'da', false, { picture: () => null });
  assert.equal(none.layout.clues, 'text');
  const shapes = parse(BOX);
  const drawn = draw(0, 'da', 'da', false, { picture: () => shapes });
  assert.equal(drawn.layout.clues, 'picture');
  assert.equal(drawn.log.filter(([n]) => n === 'bezierCurveTo').length, drawn.puzzle.words.length * 4, 'one circle per clue');
  const shown = texts(drawn.log);
  for (const p of drawn.puzzle.words) assert.ok(!shown.includes(clueOf(locales.da!, 'da', p.id)), 'no text clue beside a drawing');
  // and in mono the drawing is black on white
  assert.deepEqual([...new Set(colours(drawn.log))].sort(), ['#000000', '#ffffff']);
});
