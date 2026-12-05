// The crossword engine: every sheet is a proper crossword, the same code
// makes the same sheet, and the levels grow strictly harder.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generate, verify, solveWork, runs, poolFor, textWork } from '../src/engine.ts';
import { LEVELS } from '../src/levels.ts';
import { LANGS, SEEDS, entriesFor } from './helpers.ts';
import type { Placed } from '../src/engine.ts';

test('every sheet on every level, in both languages, is a proper crossword', () => {
  for (const level of LEVELS) for (const { lang, entries } of LANGS) for (const seed of SEEDS) {
    const cw = generate(level, seed, entries);
    assert.deepEqual(verify(cw, level, entries), [], `${level.key} ${lang} ${seed}`);
    assert.equal(cw.clues, level.clues);
    // across first, then down, each by number
    const order = cw.words.map((p) => `${p.dir === 'across' ? 0 : 1}-${String(p.number).padStart(3, '0')}`);
    assert.deepEqual(order, [...order].sort());
  }
});

test('the same level, seed and words make the same sheet', () => {
  for (const level of LEVELS) {
    const a = generate(level, 4242, entriesFor('da'));
    const b = generate(level, 4242, entriesFor('da'));
    assert.deepEqual(a, b);
    assert.notDeepEqual(generate(level, 4243, entriesFor('da')).cells, a.cells, `${level.key}: another seed, another sheet`);
  }
});

test('the words\' language changes the sheet', () => {
  for (const level of LEVELS) {
    const da = generate(level, 99, entriesFor('da'));
    const en = generate(level, 99, entriesFor('en'));
    assert.notDeepEqual(da.words.map((p) => p.word), en.words.map((p) => p.word));
  }
});

test('the levels grow strictly harder: the easiest sheet of a level beats the hardest of the one before', () => {
  let prevMax = -Infinity;
  for (const level of LEVELS) {
    const works = LANGS.flatMap(({ entries }) => SEEDS.map((s) => generate(level, s, entries).stats.work));
    const min = Math.min(...works), max = Math.max(...works);
    assert.ok(min > prevMax, `${level.key}: easiest ${min} is not above ${prevMax}`);
    prevMax = max;
  }
});

test('more words, more crossings and fewer helps, level by level', () => {
  const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
  let prev = { words: 0, crossings: 0, given: Infinity };
  for (const level of LEVELS) {
    const sheets = SEEDS.map((s) => generate(level, s, entriesFor('en')));
    const now = { words: level.words, crossings: mean(sheets.map((c) => c.stats.crossings)), given: mean(sheets.map((c) => c.given.length)) };
    assert.ok(now.words > prev.words && now.crossings > prev.crossings && now.given <= prev.given, level.key);
    prev = now;
  }
});

test('best of N: the kept sheet has the most work of the candidates', () => {
  const level = LEVELS[2]!;
  const one = { ...level, candidates: 1 };
  const many = generate(level, 7, entriesFor('en'));
  const first = generate(one, 7, entriesFor('en'));
  assert.ok(many.stats.work >= first.stats.work);
});

test('solving work: a known letter helps, a harder clue costs more', () => {
  const words: Placed[] = [
    { id: 'a', word: 'CAT', row: 0, col: 0, dir: 'across', number: 1, clue: 1, level: 1 },
    { id: 'b', word: 'CUP', row: 0, col: 0, dir: 'down', number: 1, clue: 1, level: 1 }
  ];
  const plain = solveWork(3, words, []);
  const helped = solveWork(3, words, [0]);
  const hard = solveWork(3, words.map((p) => ({ ...p, clue: 3 })), []);
  assert.ok(helped.work < plain.work);
  assert.ok(hard.work > plain.work);
  assert.equal(plain.unaided, 1, 'one word is solved cold, the other with its first letter');
});

test('verify finds a stray word and a word that is not there', () => {
  const level = LEVELS[2]!;
  const entries = entriesFor('en');
  const cw = generate(level, 1, entries);
  const empty = cw.cells.findIndex((ch, k) => !ch && (cw.cells[k + 1] || cw.cells[k - 1]) && Math.floor((k + 1) / cw.cols) === Math.floor(k / cw.cols));
  const broken = { ...cw, cells: cw.cells.map((ch, k) => (k === empty ? 'X' : ch)) };
  assert.ok(verify(broken, level, entries).length > 0);
  assert.ok(runs(cw).length === cw.words.length);
});

test('the picture levels only use words with a drawing, the text levels the right clue levels', () => {
  for (const level of LEVELS) {
    for (const e of poolFor(level, entriesFor('da'))) {
      if (level.clues === 'picture') assert.ok(e.picture, `${level.key}: ${e.id}`);
      assert.ok(level.clueLevels.includes(e.level));
      assert.ok(e.word.length >= level.minLen && e.word.length <= level.maxLen);
    }
  }
});

test('a level that gives some letters gives at least one, on every sheet', () => {
  for (const level of LEVELS.filter((l) => l.given > 0)) for (const { lang, entries } of LANGS) {
    for (let seed = 1; seed <= 200; seed++) {
      const cw = generate(level, seed * 7919, entries);
      assert.ok(cw.given.length >= 1, `${level.key} ${lang} ${seed}`);
    }
  }
});

test('a picture level shown with text clues is measured with text clues', () => {
  for (const level of LEVELS.filter((l) => l.clues === 'picture')) for (const { lang, entries } of LANGS) for (const seed of SEEDS) {
    const cw = generate(level, seed, entries);
    const asText = textWork(cw);
    assert.ok(asText > cw.stats.work, `${level.key} ${lang} ${seed}`);
    assert.equal(asText, solveWork(cw.cols, cw.words.map((p) => ({ ...p, clue: 1 })), cw.given).work, 'every picture word has a plain level-1 clue');
  }
  const hard = generate(LEVELS[2]!, SEEDS[0]!, LANGS[0]!.entries);
  assert.equal(textWork(hard), hard.stats.work);
});
