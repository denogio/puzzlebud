import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hashFor, parseHash } from '../src/url.ts';

test('hash -> state -> hash', () => {
  for (const state of [{ code: '8P7DS0', facit: false }, { code: '8P7DS0', facit: true }]) {
    const hash = hashFor(state);
    assert.deepEqual(parseHash(hash), state);
    assert.deepEqual(parseHash('#' + hash), state, 'with the #');
  }
  assert.equal(hashFor({ code: '8P7DS0', facit: false }), 'ark=8P7DS0');
  assert.equal(hashFor({ code: '8P7DS0', facit: true }), 'ark=8P7DS0&facit=1');
});

test('links people write by hand still read', () => {
  assert.deepEqual(parseHash('#facit=1&ark=8p7ds0'), { code: '8p7ds0', facit: true });
  assert.deepEqual(parseHash('#ark=8P7DS0&facit=0'), { code: '8P7DS0', facit: false });
  assert.deepEqual(parseHash('#ark=8P7DS0&andet=x'), { code: '8P7DS0', facit: false });
});

test('no code in the link', () => {
  assert.deepEqual(parseHash(''), { code: '', facit: false });
  assert.deepEqual(parseHash('#'), { code: '', facit: false });
  assert.deepEqual(parseHash(undefined), { code: '', facit: false });
  assert.deepEqual(parseHash('#facit=1'), { code: '', facit: true });
});

test('the language rides along, lower case, after the code', () => {
  assert.equal(hashFor({ code: '8P7DS0', facit: false, lang: 'da' }), 'ark=8P7DS0&lang=da');
  assert.equal(hashFor({ code: '8P7DS0', facit: true, lang: 'en' }), 'ark=8P7DS0&facit=1&lang=en');
  assert.deepEqual(parseHash('#ark=8P7DS0&facit=1&lang=en'), { code: '8P7DS0', facit: true, lang: 'en' });
  assert.deepEqual(parseHash('#lang=DA&ark=8P7DS0'), { code: '8P7DS0', facit: false, lang: 'da' });
  assert.deepEqual(parseHash('#ark=8P7DS0&lang='), { code: '8P7DS0', facit: false }, 'an empty language is none');
});
