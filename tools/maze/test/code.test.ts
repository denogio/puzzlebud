import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encodeSheet, decodeSheet, MAZE_SEEDS } from '../src/code.ts';
import { generate } from '../src/engine.ts';
import { LEVELS } from '../src/levels.ts';
import { ANIMALS, ANIMAL_KEYS } from '../src/themes.ts';
import { drawSheet, sheetItems, PRINT_PX } from '../src/sheet.ts';
import { createRng } from '../../../packages/core/src/rng.ts';

// A canvas stand-in that writes down every call and setting, so two drawings
// can be compared and the printed code read back.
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

// Code -> everything the sheet shows, the way the app builds it.
function sheetFromCode(code, facit) {
  const s = decodeSheet(code);
  const maze = generate(s.level, s.seed);
  const animal = ANIMALS[s.animalKey];
  const { ctx, log } = recorder();
  drawSheet(ctx, PRINT_PX.w, PRINT_PX.h, {
    maze, animal, animalKey: s.animalKey, level: s.level, code: encodeSheet(s), pal: PAL,
    print: true, showClues: s.clues, showSolution: facit, player: [], found: new Set(), solved: false
  });
  return { s, maze, items: sheetItems(animal, maze), log };
}

// Codes on all five levels, with and without items, across the stories.
const rng = createRng(2026);
const CASES = [];
LEVELS.forEach((level, l) => {
  for (const clues of [false, true]) {
    for (let k = 0; k < 3; k++) {
      const animalKey = ANIMAL_KEYS[(l * 6 + (clues ? 3 : 0) + k) % ANIMAL_KEYS.length];
      CASES.push({ level, animalKey, clues, seed: rng.int(MAZE_SEEDS) });
    }
  }
});

test('the cases cover every level, both item settings and every story', () => {
  assert.equal(new Set(CASES.map((c) => c.level)).size, LEVELS.length);
  assert.equal(new Set(CASES.map((c) => c.clues)).size, 2);
  assert.equal(new Set(CASES.map((c) => c.animalKey)).size, ANIMAL_KEYS.length);
});

test('a code is six characters and decodes to what made it', () => {
  for (const c of CASES) {
    const code = encodeSheet(c);
    assert.match(code, /^[0-9A-HJKMNP-TV-Z]{6}$/);
    assert.deepEqual(decodeSheet(code), c);
    assert.deepEqual(decodeSheet(code.toLowerCase().slice(0, 3) + '-' + code.slice(3)), c, 'forgiving input');
  }
});

test('code -> sheet -> code gives the same code, printed at the foot', () => {
  for (const c of CASES) {
    const code = encodeSheet(c);
    for (const facit of [false, true]) {
      const { s, maze, log } = sheetFromCode(code, facit);
      assert.equal(encodeSheet({ ...s, seed: maze.seed }), code);
      const printed = log.filter(([n, t]) => n === 'fillText' && /^Ark /.test(t)).map(([, t]) => t);
      assert.deepEqual(printed, [`Ark ${code}`], `${c.level.key} ${c.animalKey}`);
    }
  }
});

test('the same code twice gives the same engine output, items, decoys and drawing', () => {
  for (const c of CASES) {
    const code = encodeSheet(c);
    for (const facit of [false, true]) {
      const a = sheetFromCode(code, facit), b = sheetFromCode(code, facit);
      assert.deepEqual(Array.from(a.maze.cells), Array.from(b.maze.cells));
      for (const key of ['entrance', 'exits', 'trueExit', 'solution', 'tour', 'clues', 'decoys', 'stats']) {
        assert.deepEqual(a.maze[key], b.maze[key], key);
      }
      assert.deepEqual(a.items, b.items, 'items and decoys on the sheet');
      assert.deepEqual(a.log, b.log, 'the drawn sheet');
    }
  }
});

test('the items setting and the story change the sheet, so the code must carry them', () => {
  const c = CASES.find((x) => x.level.clueMode === 'detour' && x.clues);
  const draw = (x, facit) => sheetFromCode(encodeSheet(x), facit).log;
  assert.notDeepEqual(draw(c, true), draw({ ...c, clues: false }, true), 'facit follows the items');
  const other = ANIMAL_KEYS.find((k) => k !== c.animalKey);
  assert.notDeepEqual(draw(c, false), draw({ ...c, animalKey: other }, false), 'the story is drawn');
});

test('codes that name no sheet are refused', () => {
  assert.equal(decodeSheet(''), null);
  assert.equal(decodeSheet('ABC'), null, 'too short');
  assert.equal(decodeSheet('ABCDEFG'), null, 'too long');
  assert.equal(decodeSheet('ZZZZZZ'), null, 'level 8 does not exist');
  assert.throws(() => encodeSheet({ ...CASES[0], seed: MAZE_SEEDS }));
});
