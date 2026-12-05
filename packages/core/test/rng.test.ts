import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRng, seedToCode, codeToSeed, randomSeed, SEED_BITS } from '../src/rng.ts';

test('same seed, same stream', () => {
  const a = createRng(7), b = createRng(7);
  for (let i = 0; i < 50; i++) assert.equal(a.next(), b.next());
});

test('codes round-trip', () => {
  for (let i = 0; i < 500; i++) {
    const s = randomSeed();
    assert.ok(s >= 0 && s < 2 ** SEED_BITS);
    const code = seedToCode(s);
    assert.match(code, /^[0-9A-HJKMNP-TV-Z]{6}$/);
    assert.equal(codeToSeed(code), s);
  }
});

test('codes forgive what people mistype', () => {
  const code = seedToCode(123456789);
  const sloppy = code.toLowerCase().replace(/0/g, 'o').replace(/1/g, 'l');
  assert.equal(codeToSeed(sloppy), 123456789);
  assert.equal(codeToSeed('  ' + code.slice(0, 3) + '-' + code.slice(3)), 123456789);
  assert.equal(codeToSeed('!!'), null);
  assert.equal(codeToSeed(''), null);
});
