import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CODE, THEMES, WORD_LANGS } from '../src/code.ts';
import { generate } from '../src/engine.ts';
import { LEVELS } from '../src/levels.ts';
import { createRng } from '../../../packages/core/src/rng.ts';
import { sourceFor } from './helpers.ts';
import type { WordSheet } from '../src/code.ts';

test('a code goes there and back: level, theme, the words\' language and seed', () => {
  const rng = createRng(7);
  for (const level of LEVELS) for (const theme of THEMES) for (const wordLang of WORD_LANGS) {
    const sheet: WordSheet = { level, theme, wordLang, seed: rng.int(CODE.seeds) };
    const code = CODE.encode(sheet);
    assert.match(code, /^[0-9A-HJKMNP-TV-Z]{6}$/);
    assert.deepEqual(CODE.decode(code), sheet);
    assert.deepEqual(CODE.decode(code.toLowerCase().replace(/^(...)/, '$1-')), sheet);
  }
});

test('the code alone rebuilds the same sheet, words and all', () => {
  const sheet: WordSheet = { level: LEVELS[3]!, theme: 'nature', wordLang: 'da', seed: 123456 };
  const back = CODE.decode(CODE.encode(sheet))!;
  const a = generate(sheet.level, sheet.seed, sourceFor(sheet.theme, sheet.wordLang));
  const b = generate(back.level, back.seed, sourceFor(back.theme, back.wordLang));
  assert.deepEqual(a, b);
});

test('codes that name no sheet are refused', () => {
  assert.equal(CODE.decode('ZZZZZZ'), null, 'level 7 does not exist');
  assert.equal(CODE.decode('12345'), null);
});

test('file names are ids', () => {
  const sheet: WordSheet = { level: LEVELS[0]!, theme: 'animals', wordLang: 'en', seed: 5 };
  assert.match(CODE.label(sheet, '-solution'), /^word-search-easy-[0-9A-Z]{6}-solution$/);
});
