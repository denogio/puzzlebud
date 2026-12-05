import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generate, verify, occurrences, searchWork, pickWords, BACKWARD, SLANTED } from '../src/engine.ts';
import { LEVELS } from '../src/levels.ts';
import { createRng } from '../../../packages/core/src/rng.ts';
import { COMBOS, SEEDS, sourceFor } from './helpers.ts';
import type { WordSearch } from '../src/engine.ts';

// Sheets are made once and shared between the tests.
const made = new Map<string, WordSearch>();
function gen(li: number, ci: number, seed: number): WordSearch {
  const key = `${li}/${ci}/${seed}`;
  if (!made.has(key)) made.set(key, generate(LEVELS[li]!, seed, COMBOS[ci]!.src));
  return made.get(key)!;
}

LEVELS.forEach((level, li) => {
  test(`${level.key}: every sheet verifies, in every theme and language`, () => {
    COMBOS.forEach((combo, ci) => {
      for (const seed of SEEDS) {
        const ws = gen(li, ci, seed);
        assert.deepEqual(verify(ws, level, combo.src), [], `${combo.lang} ${combo.theme} seed ${seed}`);
        assert.equal(ws.cols, level.cols);
        assert.equal(ws.rows, level.rows);
        // Exactly once, also counted directly here.
        for (const p of ws.words) assert.equal(occurrences(ws, p.word).length, 1, p.word);
      }
    });
  });
});

test('the same level, seed and words give the same sheet', () => {
  const src = sourceFor('animals', 'da');
  for (const level of LEVELS) {
    assert.deepEqual(generate(level, 4242, src), generate(level, 4242, src), level.key);
  }
  assert.notDeepEqual(generate(LEVELS[2]!, 1, src).grid, generate(LEVELS[2]!, 2, src).grid);
});

test('the words decide the sheet: the same seed in another language is another sheet', () => {
  const da = generate(LEVELS[1]!, 77, sourceFor('food', 'da'));
  const en = generate(LEVELS[1]!, 77, sourceFor('food', 'en'));
  assert.notDeepEqual(da.words.map((p) => p.word), en.words.map((p) => p.word));
});

test('the directions follow the level: straight, then slanting, then backwards too', () => {
  COMBOS.forEach((_, ci) => {
    for (const seed of SEEDS) {
      const [easy, medium, hard, veryHard, expert] = LEVELS.map((_, li) => gen(li, ci, seed));
      for (const ws of [easy!, medium!]) assert.ok(ws.words.every((p) => p.dir === 'E' || p.dir === 'S'));
      assert.ok(hard!.words.every((p) => !BACKWARD.includes(p.dir)), 'hard: nothing backwards');
      assert.ok(hard!.stats.slanted >= 1, 'hard: something slants');
      for (const ws of [veryHard!, expert!]) {
        assert.ok(ws.stats.backward >= 2, `backwards: ${ws.stats.backward}`);
        assert.ok(ws.stats.slanted >= 2, `slanting: ${ws.stats.slanted}`);
      }
    }
  });
});

test('partial words lie on the sheet from Medium up, and read like the start of a real word', () => {
  COMBOS.forEach((_, ci) => {
    for (const seed of SEEDS) {
      LEVELS.forEach((level, li) => {
        const ws = gen(li, ci, seed);
        if (!level.decoys) { assert.equal(ws.decoys.length, 0); return; }
        assert.ok(ws.decoys.length >= Math.ceil(level.decoys / 2), `${level.key}: ${ws.decoys.length} decoys`);
        for (const d of ws.decoys) {
          assert.ok(ws.words.some((p) => p.word.startsWith(d.word) && p.word !== d.word), d.word);
          assert.ok(level.dirs.includes(d.dir));
        }
      });
    }
  });
});

test('every word list holds enough words for every level and seed', () => {
  for (const { lang, theme, src } of COMBOS) {
    for (const level of LEVELS) {
      for (let seed = 0; seed < 200; seed++) {
        assert.equal(pickWords(level, createRng(seed), src.words).length, level.words, `${lang} ${theme} ${level.key}`);
      }
    }
  }
});

// ---------------------------------------------------------------- difficulty

test('the search work rises strictly from level to level, sheet by sheet', () => {
  const means: number[] = [];
  let prevMax = -1;
  LEVELS.forEach((level, li) => {
    const works = COMBOS.flatMap((_, ci) => SEEDS.map((seed) => gen(li, ci, seed).stats.work));
    const min = Math.min(...works), max = Math.max(...works);
    means.push(works.reduce((a, b) => a + b, 0) / works.length);
    // The easiest sheet of a level is harder than the hardest sheet of the level below.
    assert.ok(min > prevMax, `${level.key}: easiest ${min} <= hardest below ${prevMax}`);
    prevMax = max;
  });
  for (let i = 1; i < means.length; i++) assert.ok(means[i]! > means[i - 1]! * 1.2, `${LEVELS[i]!.key}: ${means[i]} vs ${means[i - 1]}`);
  // The same holds in each theme and language on its own.
  COMBOS.forEach((combo, ci) => {
    const m = LEVELS.map((_, li) => SEEDS.reduce((a, s) => a + gen(li, ci, s).stats.work, 0));
    for (let i = 1; i < m.length; i++) assert.ok(m[i]! > m[i - 1]!, `${combo.lang} ${combo.theme} ${LEVELS[i]!.key}`);
  });
});

test('best of N: the sheet kept is the one with the most search work', () => {
  const level = LEVELS[2]!;
  const src = sourceFor('nature', 'en');
  const one = generate({ ...level, candidates: 1 }, 99, src);
  const many = generate(level, 99, src);
  assert.ok(many.stats.work >= one.stats.work);
});

test('the measure: false starts and partial words cost work', () => {
  // A 5 x 1 row with CAT once and two false Cs, one reading CA.
  const g = { cols: 7, rows: 1, grid: [...'CATXCAC'] };
  const words = [{ word: 'CAT', row: 0, col: 0, dir: 'E' as const }];
  const m = searchWork(g, words, ['E']);
  assert.equal(m.falseStarts, 2);
  assert.equal(m.nearMisses, 0);
  // glances 7 x 0.25, false starts: C at 4 reads A (1 + 1), C at 6 (1); true start 1 + 2.
  assert.equal(m.work, Math.round(0.5 * (7 * 0.25 + 2 + 1) + 3));
  const plain = searchWork({ cols: 7, rows: 1, grid: [...'CATXXXX'] }, words, ['E']);
  assert.ok(m.work > plain.work);
  assert.ok(SLANTED.length === 4);
});
