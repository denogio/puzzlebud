import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drawSheetFrame, PRINT_PX, SHEET, SITE, MARGIN } from '../src/sheet.js';

function recorder() {
  const log = [];
  const ctx = new Proxy({}, {
    get(_, name) {
      if (name === 'measureText') return (t) => ({ width: String(t).length * 10 });
      return (...args) => { log.push([name, ...args]); };
    },
    set(_, name, value) { log.push(['set', name, value]); return true; }
  });
  return { ctx, log };
}
const PAL = { sheet: '#fff', ink: '#000', muted: '#555', solution: '#f00', display: 'D', body: 'B' };
const texts = (log) => log.filter(([n]) => n === 'fillText').map(([, t]) => t);

function draw(sheet, w = PRINT_PX.w, h = PRINT_PX.h) {
  const { ctx, log } = recorder();
  const seen = {};
  const out = drawSheetFrame(ctx, w, h, { pal: PAL, title: 'Find vej', subtitle: 'Hjælp ræven', info: 'Let, 4 år', code: '8P7DS0', ...sheet }, {
    body(f) { seen.body = f; ctx.fillText('BODY'); return 'layout'; },
    footer(f) { seen.footer = f; ctx.fillText('TASK'); }
  });
  return { log, seen, out };
}

test('header, name line, body, task, then code and address', () => {
  const { log, out } = draw({});
  assert.deepEqual(texts(log), ['FIND VEJ', 'Hjælp ræven', 'Navn', 'Let, 4 år', 'BODY', 'TASK', 'Ark 8P7DS0', SITE]);
  assert.equal(out, 'layout', 'the body returns its layout through the frame');
  assert.equal(log[0][0], 'save');
  assert.equal(log.at(-1)[0], 'restore');
});

test('a facit sheet carries the FACIT mark instead of the name line', () => {
  const t = texts(draw({ facit: true }).log);
  assert.ok(t.includes('FACIT'));
  assert.ok(!t.includes('Navn'));
});

test('the body sits between header and footer, inside the margins, at any size', () => {
  for (const [w, h] of [[PRINT_PX.w, PRINT_PX.h], [800, Math.round(800 * 210 / 297)]]) {
    const { seen } = draw({}, w, h);
    const f = seen.body;
    const u = w / SHEET.w;
    assert.ok(Math.abs(f.m - MARGIN * u) < 1e-9);
    assert.ok(f.top > f.headRule && f.bottom < f.footTop && f.top < f.bottom);
    assert.ok(f.fy > f.footTop && f.fy < h - f.m);
    assert.ok(Math.abs(f.innerW - (w - 2 * f.m)) < 1e-9);
    assert.equal(seen.footer.fy, f.fy);
  }
});
