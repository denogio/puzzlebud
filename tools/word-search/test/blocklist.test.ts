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
