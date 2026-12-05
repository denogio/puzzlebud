// Smutvej's sheets must not change by accident. For fixed codes on all six
// levels, the engine's output (maze, items, decoys, facit route) and a
// fingerprint of every canvas call on the printed worksheet and facit are
// compared with a snapshot. The snapshot was last rewritten on purpose when
// Ekspert and Mester moved the goal inside the maze (the home): the codes on
// those two levels give other sheets since then; the codes on Let, Mellem,
// Svær and Meget svær kept their sheets and drawings unchanged.
//
// Only to be rewritten on purpose:  SMUTVEJ_SNAPSHOT=1 node --test tools/smutvej/test/regression.test.js

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { decodeSheet } from '../src/code.ts';
import { generate } from '../src/engine.ts';
import { ANIMALS } from '../src/themes.ts';
import { drawSheet, sheetItems, PRINT_PX } from '../src/sheet.ts';

const FILE = new URL('./fixtures/regression.json', import.meta.url);

// The snapshot was written when the level keys were Danish; the keys are
// English ids now, the levels themselves did not change.
const OLD_KEY = { easy: 'let', medium: 'mellem', hard: 'svaer', 'very-hard': 'meget-svaer', expert: 'ekspert', master: 'mester' };

// Two codes per level, one with items and one without, across the stories.
const CODES = ['040C1S', '1RR3K0', '4WYWKW', '6HPM53', '9NXD5Z', 'BAN4Q6', 'EEVXR2', 'CKKN99', 'K7TEA5', 'H8J5VC', 'M6ZVYR', 'MJJYJ9'];

function recorder() {
  const log = [];
  const ctx = new Proxy({}, {
    get(_, name) {
      if (name === 'measureText') return (t) => ({ width: String(t).length * 10 });
      return (...args) => { log.push([name, ...args]); };
    },
    set(_, name, value) { log.push(['set', name, value]); return true; }
  });
  return { ctx, log };
}

const PAL = { paper: '#fff', sheet: '#fff', ink: '#000', muted: '#555', rule: '#999', start: '#00f', route: '#00f', solution: '#f00', found: '#0f0', display: 'serif', body: 'sans-serif' };

function fingerprint(s, maze, code, facit) {
  const { ctx, log } = recorder();
  drawSheet(ctx, PRINT_PX.w, PRINT_PX.h, {
    maze, animal: ANIMALS[s.animalKey], animalKey: s.animalKey, level: s.level, code, pal: PAL,
    print: true, showClues: s.clues, showSolution: facit, player: [], found: new Set(), solved: false
  });
  return createHash('sha256').update(JSON.stringify(log)).digest('hex');
}

function snapshot(code) {
  const s = decodeSheet(code);
  const m = generate(s.level, s.seed);
  return {
    code, level: OLD_KEY[s.level.key], animal: s.animalKey, withItems: s.clues, seed: s.seed,
    cols: m.cols, rows: m.rows,
    cells: Array.from(m.cells, (v) => v.toString(16)).join(''),
    entrance: m.entrance, exits: m.exits, trueExit: m.trueExit,
    home: m.home,
    // Through JSON, so a strategy that never arrives (Infinity) reads as null both ways.
    solution: m.solution, tour: m.tour, clues: m.clues, decoys: m.decoys, stats: JSON.parse(JSON.stringify(m.stats)),
    items: sheetItems(ANIMALS[s.animalKey], m),
    worksheet: fingerprint(s, m, code, false),
    facit: fingerprint(s, m, code, true)
  };
}

if (process.env.SMUTVEJ_SNAPSHOT === '1') {
  writeFileSync(FILE, JSON.stringify(CODES.map(snapshot), null, 1) + '\n');
}
const SAVED = JSON.parse(readFileSync(FILE, 'utf8'));

test('the fixed codes cover all six levels, with and without items', () => {
  assert.equal(new Set(SAVED.map((x) => x.level)).size, 6);
  assert.equal(new Set(SAVED.map((x) => x.withItems)).size, 2);
  assert.deepEqual(SAVED.map((x) => x.code), CODES);
});

for (const saved of SAVED) {
  test(`${saved.code} (${saved.level}, ${saved.animal}): same maze, items, decoys, facit route and drawing`, () => {
    const now = snapshot(saved.code);
    for (const key of ['level', 'animal', 'withItems', 'seed', 'cols', 'rows', 'cells', 'entrance', 'exits', 'trueExit', 'home', 'solution', 'tour', 'clues', 'decoys', 'stats', 'items']) {
      assert.deepEqual(now[key], saved[key], key);
    }
    assert.equal(now.worksheet, saved.worksheet, 'the printed worksheet');
    assert.equal(now.facit, saved.facit, 'the printed facit');
  });
}
