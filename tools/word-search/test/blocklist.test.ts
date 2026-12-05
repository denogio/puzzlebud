// The filler never spells an ugly word, in any language or direction.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generate, blockedHits, verify, ALL_DIRS, DIRS } from '../src/engine.ts';
import { BLOCKED, blockedWords } from '../src/blocklist.ts';
import { LEVELS } from '../src/levels.ts';
import { COMBOS, SEEDS } from './helpers.ts';
import type { DirKey } from '../src/levels.ts';

test('the lists cover both languages and are checked together', () => {
  assert.deepEqual(Object.keys(BLOCKED).sort(), ['da', 'en']);
  const all = blockedWords();
  assert.ok(all.includes('RØV') && all.includes('SHIT'));
  for (const w of all) assert.ok(w.length >= 3, w);
});

test('a blocked word is found in all eight directions', () => {
  for (const dir of ALL_DIRS) {
    const [dr, dc] = DIRS[dir as DirKey];
    const grid = new Array(25).fill('X');
    // PIS from the centre outwards
    [...'PIS'].forEach((ch, i) => { grid[(2 + dr * i) * 5 + 2 + dc * i] = ch; });
    assert.equal(blockedHits({ cols: 5, rows: 5, grid }, [], blockedWords()).length, 1, dir);
  }
});

test('every word on both lists is found in all eight directions', () => {
  const blocked = blockedWords();
  for (const word of blocked) {
    const n = word.length * 2 - 1, mid = word.length - 1;
    for (const dir of ALL_DIRS) {
      const [dr, dc] = DIRS[dir as DirKey];
      // Q is in no blocked word, so the word alone, from the centre outwards, is the only hit.
      const grid = new Array(n * n).fill('Q');
      [...word].forEach((ch, i) => { grid[(mid + dr * i) * n + mid + dc * i] = ch; });
      const hits = blockedHits({ cols: n, rows: n, grid }, [], blocked);
      assert.ok(hits.some((cells) => cells.length === word.length), `${word} ${dir}`);
    }
  }
});

test('the lists are short stems: none is caught by another, and none is in both lists', () => {
  const all = blockedWords();
  for (const a of all) for (const b of all) if (a !== b) assert.ok(!b.includes(a), `${b} is already caught by a shorter stem`);
  const en = new Set(BLOCKED.en!.map((w) => w.toUpperCase()));
  for (const w of BLOCKED.da!) assert.ok(!en.has(w.toLocaleUpperCase('da')), `${w} is in both lists`);
  for (const w of [...BLOCKED.da!, ...BLOCKED.en!]) assert.equal(w, w.toLowerCase(), w);
});

test('a blocked word inside one of the sheet\'s own words is the word itself', () => {
  const grid = [...'GRAPE'];
  assert.equal(blockedHits({ cols: 5, rows: 1, grid }, [{ word: 'GRAPE', row: 0, col: 0, dir: 'E' }], blockedWords()).length, 0);
  assert.equal(blockedHits({ cols: 5, rows: 1, grid }, [], blockedWords()).length, 1, 'RAPE in the filler');
});

test('no sheet spells a blocked word, in any theme, language or level', () => {
  const blocked = blockedWords();
  for (const level of LEVELS) {
    for (const { src } of COMBOS) {
      for (const seed of SEEDS.slice(0, 6)) {
        const ws = generate(level, seed, src);
        assert.deepEqual(blockedHits(ws, ws.words, blocked), []);
      }
    }
  }
});

test('the filler is mended, or the candidate dropped, even when ugly words are likely', () => {
  // A filler of nothing but the letters of PIS, PIK, LORT and TIT.
  const src = { ...COMBOS[0]!.src, alphabet: 'PISKLORT' };
  for (const level of LEVELS.slice(0, 3)) {
    for (const seed of SEEDS.slice(0, 4)) {
      const ws = generate(level, seed, src);
      assert.deepEqual(verify(ws, level, src), [], `${level.key} ${seed}`);
    }
  }
});
