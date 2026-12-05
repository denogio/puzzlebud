// The example tool in fixtures/counting: an engine, levels, a drawing and
// its texts are all a tool writes. Its code, sheet and facit come from core.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generate } from './fixtures/counting/src/engine.ts';
import { LEVELS } from './fixtures/counting/src/levels.ts';
import { CODE } from './fixtures/counting/src/code.ts';
import { drawSheet } from './fixtures/counting/src/sheet.ts';
import { PRINT_PX } from '../src/sheet.ts';
import { recorder, texts, PAL, toolTexts } from './helpers.ts';

const { t } = await toolTexts(new URL('./fixtures/counting/', import.meta.url).pathname);

test('code -> the same sheet and facit, with the code and language at the foot', () => {
  for (const level of LEVELS) {
    const sheet = { level, seed: 987654 };
    const code = CODE.encode(sheet);
    const back = CODE.decode(code)!;
    assert.deepEqual(generate(back.level, back.seed), generate(level, sheet.seed));
    for (const showSolution of [false, true]) {
      for (const [lang, foot, mark] of [['da', 'Ark', 'FACIT'], ['en', 'Sheet', 'SOLUTION']] as const) {
        const a = recorder(), b = recorder();
        const opts = { puzzle: generate(back.level, back.seed), level: back.level, code, pal: PAL, t: t(lang), lang, print: true, showSolution };
        drawSheet(a.ctx, PRINT_PX.w, PRINT_PX.h, opts);
        drawSheet(b.ctx, PRINT_PX.w, PRINT_PX.h, opts);
        assert.deepEqual(a.log, b.log);
        const drawn = texts(a.log);
        assert.ok(drawn.includes(`${foot} ${code} · ${lang}`));
        assert.equal(drawn.includes(mark), showSolution);
      }
    }
  }
});

test('the language changes the words, never the dots', () => {
  const sheet = { level: LEVELS[1]!, seed: 4242 };
  const draws = ['da', 'en'].map((lang) => {
    const r = recorder();
    drawSheet(r.ctx, PRINT_PX.w, PRINT_PX.h, { puzzle: generate(sheet.level, sheet.seed), level: sheet.level, code: CODE.encode(sheet), pal: PAL, t: t(lang), lang, print: true, showSolution: true });
    return r.log.filter(([n]) => n === 'arc');
  });
  assert.deepEqual(draws[0], draws[1]);
  assert.equal(t('da')('sheet.task'), 'Hvor mange prikker?');
  assert.equal(t('en')('sheet.task'), 'How many dots?');
});
