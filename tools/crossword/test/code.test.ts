import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CODE, THEMES, WORD_LANGS } from '../src/code.ts';
import { generate } from '../src/engine.ts';
import { LEVELS } from '../src/levels.ts';
import { createRng } from '../../../packages/core/src/rng.ts';
import { entriesFor } from './helpers.ts';
import type { CrosswordSheet } from '../src/code.ts';

test('a code goes there and back: level, theme, the words\' language and seed', () => {
  const rng = createRng(7);
  for (const level of LEVELS) for (const theme of THEMES) for (const wordLang of WORD_LANGS) {
    const sheet: CrosswordSheet = { level, theme, wordLang, seed: rng.int(CODE.seeds) };
    const code = CODE.encode(sheet);
    assert.match(code, /^[0-9A-HJKMNP-TV-Z]{6}$/);
    assert.deepEqual(CODE.decode(code), sheet);
  }
});

test('the code alone rebuilds the same sheet, words, clues and all', () => {
  const sheet: CrosswordSheet = { level: LEVELS[3]!, theme: 'everyday', wordLang: 'da', seed: 123456 };
  const back = CODE.decode(CODE.encode(sheet))!;
  assert.deepEqual(generate(sheet.level, sheet.seed, entriesFor(sheet.wordLang)), generate(back.level, back.seed, entriesFor(back.wordLang)));
});

test('codes that name no sheet are refused', () => {
  assert.equal(CODE.decode('ZZZZZZ'), null);
  assert.equal(CODE.decode('12345'), null);
});

test('file names are ids', () => {
  const sheet: CrosswordSheet = { level: LEVELS[0]!, theme: 'everyday', wordLang: 'en', seed: 5 };
  assert.match(CODE.label(sheet, '-solution'), /^crossword-easy-[0-9A-Z]{6}-solution$/);
});
