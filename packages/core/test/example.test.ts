// The example tool in fixtures/counting: an engine, levels and a drawing are
// all a tool writes. Its code, sheet and facit come from core.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generate } from './fixtures/counting/src/engine.ts';
import { LEVELS } from './fixtures/counting/src/levels.ts';
import { CODE } from './fixtures/counting/src/code.ts';
import { drawSheet } from './fixtures/counting/src/sheet.ts';
import { PRINT_PX } from '../src/sheet.ts';

function recorder() {
  const log = [];
  const ctx = new Proxy({}, {
    get(_, name) { return name === 'measureText' ? (t) => ({ width: String(t).length * 10 }) : (...a) => { log.push([name, ...a]); }; },
    set(_, name, v) { log.push(['set', name, v]); return true; }
  });
  return { ctx, log };
}
const PAL = { sheet: '#fff', ink: '#000', muted: '#555', solution: '#f00', display: 'D', body: 'B' };

test('code -> the same sheet and facit, with the code at the foot', () => {
  for (const level of LEVELS) {
    const sheet = { level, seed: 987654 };
    const code = CODE.encode(sheet);
    const back = CODE.decode(code);
    assert.deepEqual(generate(back.level, back.seed), generate(level, sheet.seed));
    for (const showSolution of [false, true]) {
      const a = recorder(), b = recorder();
      const opts = { puzzle: generate(back.level, back.seed), level: back.level, code, pal: PAL, print: true, showSolution };
      drawSheet(a.ctx, PRINT_PX.w, PRINT_PX.h, opts);
      drawSheet(b.ctx, PRINT_PX.w, PRINT_PX.h, opts);
      assert.deepEqual(a.log, b.log);
      const t = a.log.filter(([n]) => n === 'fillText').map(([, s]) => s);
      assert.ok(t.includes(`Ark ${code}`));
      assert.equal(t.includes('FACIT'), showSolution);
    }
  }
});
