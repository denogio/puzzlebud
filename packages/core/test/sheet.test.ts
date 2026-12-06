import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { drawSheetFrame, PRINT_PX, SHEET, SITE, MARGIN } from '../src/sheet.ts';
import { translator } from '../src/i18n.ts';
import { recorder, texts, PAL } from './helpers.ts';
import type { Frame, SheetHead } from '../src/sheet.ts';
import type { Messages } from '../src/i18n.ts';

const core = (lang: string) => readFile(new URL(`../locales/${lang}.json`, import.meta.url), 'utf8').then((s) => JSON.parse(s) as Messages);
const da = translator('da', await core('da'));
const en = translator('en', await core('en'));

function draw(sheet: Partial<SheetHead>, w = PRINT_PX.w, h = PRINT_PX.h) {
  const { ctx, log } = recorder();
  const seen: { body?: Frame; footer?: Frame } = {};
  const head: SheetHead = { pal: PAL, t: da, lang: 'da', title: 'Find vej', subtitle: 'Hjælp ræven', info: 'Let, 4 år', code: '8P7DS0', ...sheet };
  const out = drawSheetFrame(ctx, w, h, head, {
    body(f) { seen.body = f; ctx.fillText('BODY', 0, 0); return 'layout'; },
    footer(f) { seen.footer = f; ctx.fillText('TASK', 0, 0); }
  });
  return { log, seen, out };
}

test('header, name line, body, task, then code with language and address', () => {
  const { log, out } = draw({});
  assert.deepEqual(texts(log), ['FIND VEJ', 'Hjælp ræven', 'Navn', 'Let, 4 år', 'BODY', 'TASK', 'Ark 8P7DS0 · da', SITE]);
  assert.equal(out, 'layout', 'the body returns its layout through the frame');
  assert.equal(log[0]![0], 'save');
  assert.equal(log.at(-1)![0], 'restore');
});

test('the frame speaks the sheet language', () => {
  const t = texts(draw({ t: en, lang: 'en', title: 'Find the way', subtitle: 'Help the fox', info: 'Easy' }).log);
  assert.deepEqual(t, ['FIND THE WAY', 'Help the fox', 'Name', 'Easy', 'BODY', 'TASK', 'Sheet 8P7DS0 · en', SITE]);
  assert.ok(texts(draw({ t: en, lang: 'en', facit: true }).log).includes('SOLUTION'));
});

test('a facit sheet carries the FACIT mark instead of the name line', () => {
  const t = texts(draw({ facit: true }).log);
  assert.ok(t.includes('FACIT'));
  assert.ok(!t.includes('Navn'));
});

test('the body sits between header and footer, inside the margins, at any size', () => {
  for (const [w, h] of [[PRINT_PX.w, PRINT_PX.h], [800, Math.round(800 * 210 / 297)]] as const) {
    const { seen } = draw({}, w, h);
    const f = seen.body!;
    const u = w / SHEET.w;
    assert.ok(Math.abs(f.m - MARGIN * u) < 1e-9);
    assert.ok(f.top > f.headRule && f.bottom < f.footTop && f.top < f.bottom);
    assert.ok(f.fy > f.footTop && f.fy < h - f.m);
    assert.ok(Math.abs(f.innerW - (w - 2 * f.m)) < 1e-9);
    assert.equal(seen.footer!.fy, f.fy);
  }
});

// The text drawn last before each fillText: its size in mm on A4.
function textSizes(log: ReturnType<typeof draw>['log'], w: number): Map<string, number> {
  const mmPerPx = 297 / w;
  const out = new Map<string, number>();
  let size = 0;
  for (const call of log) {
    if (call[0] === 'set' && call[1] === 'font') size = Number(/(\d+(?:\.\d+)?)px/.exec(String(call[2]))![1]);
    if (call[0] === 'fillText') out.set(String(call[1]), size * mmPerPx);
  }
  return out;
}

test('header and footer are low, so the body gets most of the page', () => {
  const { seen } = draw({});
  const f = seen.body!;
  const mm = (px: number) => px * 297 / PRINT_PX.w;
  assert.ok(mm(f.top) <= 29, `header to the body: ${mm(f.top).toFixed(1)} mm`);
  assert.ok(210 - mm(f.bottom) <= 29, `body to the bottom edge: ${(210 - mm(f.bottom)).toFixed(1)} mm`);
  assert.ok(mm(f.bottom - f.top) >= 150, `body height: ${mm(f.bottom - f.top).toFixed(1)} mm`);
  assert.ok(f.fy2 > f.fy && f.fy2 < PRINT_PX.h - f.m, 'both footer lines inside the bottom margin');
});

test('title, code and the FACIT mark stay clearly readable on paper', () => {
  const sheet = textSizes(draw({}).log, PRINT_PX.w);
  const facit = textSizes(draw({ facit: true }).log, PRINT_PX.w);
  assert.ok(sheet.get('FIND VEJ')! >= 6, 'title at least 6 mm (17 pt)');
  assert.ok(sheet.get('Ark 8P7DS0 · da')! >= 2.95, 'code 3 mm (8.5 pt)');
  assert.ok(facit.get('FACIT')! >= 4, 'FACIT at least 4 mm (11 pt)');
  for (const [text, size] of sheet) if (text !== 'BODY' && text !== 'TASK') assert.ok(size >= 2.4, `${text}: ${size.toFixed(2)} mm`);
});
