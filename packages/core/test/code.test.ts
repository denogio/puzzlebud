import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sheetCode } from '../src/code.ts';
import { createRng } from '../src/rng.ts';

const LEVELS = [{ key: 'a' }, { key: 'b' }, { key: 'c' }];
const THEMES = ['sol', 'regn', 'sne'];
const CODE = sheetCode({
  tool: 'proeve',
  fields: [{ key: 'level', values: LEVELS, bits: 2 }, { key: 'theme', values: THEMES, bits: 2 }, { key: 'hints', flag: true }],
  seedBits: 25
});

test('code -> sheet -> code, for every field value and many seeds', () => {
  const rng = createRng(11);
  for (const level of LEVELS) for (const theme of THEMES) for (const hints of [false, true]) {
    for (let i = 0; i < 40; i++) {
      const sheet = { level, theme, hints, seed: rng.int(CODE.seeds) };
      const code = CODE.encode(sheet);
      assert.match(code, /^[0-9A-HJKMNP-TV-Z]{6}$/);
      const back = CODE.decode(code);
      assert.deepEqual(back, sheet);
      assert.equal(back.level, level, 'the level object itself comes back');
      assert.equal(CODE.encode(back), code);
      assert.deepEqual(CODE.decode(code.toLowerCase().slice(0, 3) + '-' + code.slice(3)), sheet, 'forgiving input');
    }
  }
});

test('the seed range is what is left of 30 bits', () => {
  assert.equal(CODE.seeds, 2 ** 25);
  const last = { level: LEVELS[2], theme: THEMES[2], hints: true, seed: CODE.seeds - 1 };
  assert.deepEqual(CODE.decode(CODE.encode(last)), last);
  assert.throws(() => CODE.encode({ ...last, seed: CODE.seeds }));
  assert.throws(() => CODE.encode({ ...last, seed: -1 }));
  assert.throws(() => CODE.encode({ ...last, level: { key: 'x' } }), /no such level/);
});

test('codes that name no sheet are refused', () => {
  assert.equal(CODE.decode(''), null);
  assert.equal(CODE.decode('ABC'), null);
  assert.equal(CODE.decode('ABCDEFG'), null);
  assert.equal(CODE.decode('!!!!!!'), null);
  assert.equal(CODE.decode('ZZZZZZ'), null, 'level 3 and theme 3 do not exist');
  assert.equal(CODE.decode(null as unknown as string), null);
});

test('the label names tool, level and code', () => {
  const sheet = { level: LEVELS[1], theme: 'regn', hints: false, seed: 1234 };
  assert.equal(CODE.label(sheet), `proeve-b-${CODE.encode(sheet)}`);
  assert.equal(CODE.label(sheet, '-facit'), `proeve-b-${CODE.encode(sheet)}-facit`);
});

test('a code layout must fit and start with the level', () => {
  assert.throws(() => sheetCode({ tool: 'x', fields: [{ key: 'level', values: LEVELS, bits: 2 }], seedBits: 29 }), /do not fit/);
  assert.throws(() => sheetCode({ tool: 'x', fields: [{ key: 'level', values: LEVELS, bits: 1 }], seedBits: 20 }), /more values/);
  assert.throws(() => sheetCode({ tool: 'x', fields: [{ key: 'theme', values: THEMES, bits: 2 }], seedBits: 20 }), /level/);
  assert.throws(() => sheetCode({ tool: 'X Y', fields: [{ key: 'level', values: LEVELS, bits: 2 }], seedBits: 20 }), /tool/);
});
