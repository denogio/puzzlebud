import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generate, verify, verifyItems, measure, hardness, decoyPockets, exitChoices, bfs, isOpen, E, W } from '../src/engine.js';
import { LEVELS, levelByKey } from '../src/levels.js';
import { drawSheet, PRINT_PX } from '../src/sheet.js';
import { ANIMALS } from '../src/themes.js';

// Sheets are made once per level and seed and shared between the tests.
const made = new Map();
function gen(level, seed) {
  const key = `${level.key}/${seed}`;
  if (!made.has(key)) made.set(key, generate(level, seed));
  return made.get(key);
}

const SEEDS = Array.from({ length: 25 }, (_, i) => (i * 2654435761) >>> 2);

for (const level of LEVELS) {
  test(`${level.name}: every sheet verifies across ${SEEDS.length} seeds`, () => {
    for (const seed of SEEDS) {
      const m = gen(level, seed);
      assert.deepEqual(verify(m), [], `seed ${seed}`);
      assert.ok(exitChoices(level).includes(m.exits.length), `exit count ${m.exits.length}`);
      assert.equal(m.exits.filter((x) => x.real).length, 1);
      for (const x of m.exits) assert.ok(m.cells[x.cell] & E, `exit ${x.letter} open`);
      const reach = bfs(m, m.entrance);
      for (const x of m.exits) {
        assert.equal(reach.dist[x.cell] >= 0, x.real, `exit ${x.letter} reachability, seed ${seed}`);
      }
      assert.equal(m.clues.length, level.clues);
      assert.deepEqual(verifyItems(m, level), [], `items, seed ${seed}`);
      for (const c of m.clues) {
        assert.ok(reach.dist[c.cell] >= 0, 'item reachable');
        if (level.clueMode === 'route') assert.ok(m.solution.includes(c.cell), `item on route, seed ${seed}`);
        else assert.ok(!m.solution.includes(c.cell), `item off route, seed ${seed}`);
      }
      // The walk starts at the entrance, passes every item, ends at the true exit.
      assert.equal(m.tour[0], m.entrance);
      assert.equal(m.tour[m.tour.length - 1], m.exits[m.trueExit].cell);
      for (let k = 1; k < m.tour.length; k++) assert.ok(isOpen(m, m.tour[k - 1], m.tour[k]), 'walk stays in the corridors');
      for (const c of m.clues) assert.ok(m.tour.includes(c.cell), 'walk passes every item');
      for (const d of m.decoys) {
        assert.ok(!m.solution.includes(d.cell), 'decoy off route');
        assert.ok(reach.dist[d.cell] > 0, 'decoy reachable');
      }
    }
  });
}

test('same seed, same sheet', () => {
  const lvl = levelByKey('meget-svaer');
  const a = generate(lvl, 123456);
  const b = generate(lvl, 123456);
  assert.deepEqual(Array.from(a.cells), Array.from(b.cells));
  assert.deepEqual(a.solution, b.solution);
  assert.deepEqual(a.clues, b.clues);
  assert.deepEqual(a.decoys, b.decoys);
  assert.deepEqual(a.tour, b.tour);
  const c = generate(lvl, 123457);
  assert.notDeepEqual(Array.from(a.cells), Array.from(c.cells));
});

test('levels get harder', () => {
  const avg = LEVELS.map((lvl) => {
    let route = 0, decisions = 0;
    for (const seed of SEEDS.slice(0, 8)) {
      const s = gen(lvl, seed).stats;
      route += s.route; decisions += s.decisions;
    }
    return { route: route / 8, decisions: decisions / 8 };
  });
  for (let i = 1; i < avg.length; i++) {
    assert.ok(avg[i].route > avg[i - 1].route, `route grows at ${LEVELS[i].key}`);
    assert.ok(avg[i].decisions > avg[i - 1].decisions, `decisions grow at ${LEVELS[i].key}`);
  }
});

test('expert has loops and still seals every decoy', () => {
  const lvl = levelByKey('ekspert');
  let loops = 0;
  for (const seed of SEEDS.slice(0, 10)) {
    const m = gen(lvl, seed);
    loops += m.loops;
    assert.deepEqual(verify(m), []);
  }
  assert.ok(loops > 0, 'braiding opened some loops');
});

test('a route is never trivially short', () => {
  for (const lvl of LEVELS) {
    for (const seed of SEEDS.slice(0, 10)) {
      const m = gen(lvl, seed);
      assert.ok(m.stats.route >= lvl.cols * 1.5, `${lvl.key} route ${m.stats.route} at seed ${seed}`);
    }
  }
});

test('measure reports what the sheet shows', () => {
  const m = gen(levelByKey('svaer'), 42);
  const s = measure(m);
  assert.equal(s.route, m.solution.length);
  assert.equal(s.exits, m.exits.length);
});

test('levels 1 and 2 put the items on the route, 3 to 6 send the child on detours', () => {
  for (const level of LEVELS) {
    const detour = LEVELS.indexOf(level) >= 2;
    assert.equal(level.clueMode, detour ? 'detour' : 'route', level.key);
    for (const seed of SEEDS.slice(0, 10)) {
      const m = gen(level, seed);
      assert.equal(m.stats.detours, detour ? m.clues.length : 0, `${level.key} seed ${seed}`);
      if (!detour) assert.equal(m.stats.tour, m.stats.route);
      else assert.ok(m.stats.tour > m.stats.route, `${level.key} detours lengthen the walk`);
    }
  }
});

test('the walk with the items gets longer at every level', () => {
  const avg = LEVELS.map((lvl) => {
    let tour = 0;
    for (const seed of SEEDS) tour += gen(lvl, seed).stats.tour;
    return tour / SEEDS.length;
  });
  for (let i = 1; i < avg.length; i++) assert.ok(avg[i] > avg[i - 1], `walk grows at ${LEVELS[i].key}: ${avg.map(Math.round)}`);
});

test('decoy items never share a side passage with an item to collect', () => {
  for (const level of LEVELS.slice(2)) {
    for (const seed of SEEDS.slice(0, 10)) {
      const m = gen(level, seed);
      assert.ok(!verifyItems(m, level).some((p) => p.includes('shares a passage')), `${level.key} seed ${seed}`);
    }
  }
});

// ---------------------------------------------------------------- hardness

const STRATEGIES = ['forward', 'backward', 'wallLeft', 'wallRight', 'random'];

const average = (sheets) => {
  const out = Object.fromEntries(STRATEGIES.concat('hardness').map((k) => [k, 0]));
  for (const h of sheets) for (const k in out) out[k] += h[k] / sheets.length;
  return out;
};
const HARD = LEVELS.map((lvl) => average(SEEDS.slice(0, 12).map((seed) => gen(lvl, seed).stats)));

test('there are six levels with names and no ages', () => {
  assert.deepEqual(LEVELS.map((l) => l.key), ['let', 'mellem', 'svaer', 'meget-svaer', 'ekspert', 'mester']);
  for (const l of LEVELS) {
    assert.ok(l.name, l.key);
    assert.equal(l.age, undefined, `${l.key} has no age`);
  }
});

test('every level is strictly harder than the one below, by every strategy and by the easiest', () => {
  for (let i = 1; i < LEVELS.length; i++) {
    for (const k of [...STRATEGIES, 'hardness']) {
      assert.ok(HARD[i][k] > HARD[i - 1][k], `${k} grows at ${LEVELS[i].key}: ${HARD.map((h) => Math.round(h[k]))}`);
    }
  }
});

test('the new Ekspert is markedly harder than the old one, by the easiest strategy', () => {
  const old = JSON.parse(readFileSync(new URL('./fixtures/old-ekspert.json', import.meta.url), 'utf8')).sheets
    .map((o) => hardness({ ...o, cells: Uint8Array.from(o.cells, (ch) => parseInt(ch, 16)) }));
  const was = average(old);
  const now = HARD[LEVELS.findIndex((l) => l.key === 'ekspert')];
  assert.ok(now.hardness >= 1.5 * was.hardness, `old ${Math.round(was.hardness)}, new ${Math.round(now.hardness)}`);
  for (const k of STRATEGIES) {
    assert.ok(now[k] > was[k], `${k}: old ${Math.round(was[k])}, new ${Math.round(now[k])}`);
  }
});

test('Mester is clearly harder than Ekspert, by the easiest strategy', () => {
  const ekspert = HARD[LEVELS.findIndex((l) => l.key === 'ekspert')];
  const mester = HARD[LEVELS.findIndex((l) => l.key === 'mester')];
  assert.ok(mester.hardness >= 1.3 * ekspert.hardness, `Ekspert ${Math.round(ekspert.hardness)}, Mester ${Math.round(mester.hardness)}`);
});

test('the upper levels let the measure choose 2, 3 or 4 exits', () => {
  for (const level of LEVELS.slice(2)) {
    assert.deepEqual(exitChoices(level), [2, 3, 4], level.key);
    const counts = new Set(SEEDS.slice(0, 12).map((seed) => gen(level, seed).exits.length));
    assert.ok(counts.size >= 2, `${level.key} uses more than one exit count: ${[...counts]}`);
  }
});

test('a straight corridor costs its length from both ends, a glance-sized dead end costs nothing', () => {
  // One row: entrance on the west, true exit on the east, nothing else.
  const line = { cols: 5, rows: 1, cells: Uint8Array.from([W | E, W | E, W | E, W | E, W | E]), entrance: 0, exits: [{ cell: 4, real: true }], trueExit: 0, solution: [0, 1, 2, 3, 4] };
  const h = hardness(line);
  assert.deepEqual([h.forward, h.backward, h.wallLeft, h.wallRight, h.random, h.hardness, h.choices], [5, 5, 5, 5, 5, 5, 0]);
  // Two rows: the route along the top, a two-cell dead end below its middle.
  const N_ = 1, S_ = 4;
  const cells = new Uint8Array(10);
  for (let i = 0; i < 5; i++) cells[i] = W | E;
  cells[2] |= S_; cells[7] = N_ | E; cells[8] = W;
  const nook = { cols: 5, rows: 2, cells, entrance: 0, exits: [{ cell: 4, real: true }], trueExit: 0, solution: [0, 1, 2, 3, 4] };
  assert.equal(hardness(nook).forward, 5);
  assert.equal(hardness(nook).wallLeft, 5, 'a hand on the wall walks into the nook, but the eye already saw it');
  assert.equal(hardness(nook).wallRight, 5);
  assert.equal(hardness(nook).choices, 0);
});

test('a backwards checker pays for every decoy pocket', () => {
  for (const seed of SEEDS.slice(0, 5)) {
    const m = gen(levelByKey('ekspert'), seed);
    const h = hardness(m);
    assert.equal(h.backward >= h.decoyWork / 2, true);
    const by = STRATEGIES.map((k) => h[k]);
    assert.equal(h.hardness, Math.round(Math.min(...by)), `seed ${seed}`);
    assert.equal(h[h.easiest], Math.min(...by), `seed ${seed}: ${h.easiest}`);
    assert.ok(Number.isFinite(h.wallLeft) && Number.isFinite(h.wallRight), 'a hand on the wall always gets out');
    assert.ok(h.idle >= 0 && h.idle < 1);
  }
});

test('every decoy pocket meets the level minimum: no free answers from behind', () => {
  for (const level of LEVELS) {
    for (const seed of SEEDS.slice(0, 12)) {
      for (const p of decoyPockets(gen(level, seed))) {
        assert.ok(p.cells >= level.pocket.cells && p.forks >= level.pocket.forks,
          `${level.key} seed ${seed}: exit ${p.exit} has ${p.cells} cells, ${p.forks} forks`);
      }
    }
  }
  for (let i = 1; i < LEVELS.length; i++) {
    assert.ok(LEVELS[i].pocket.cells > LEVELS[i - 1].pocket.cells, `pocket minimum grows at ${LEVELS[i].key}`);
  }
});

test('every level prints cells wide enough for a pencil (at least 3.8 mm)', () => {
  const ctx = new Proxy({}, { get: (_, n) => (n === 'measureText' ? (t) => ({ width: String(t).length * 10 }) : () => {}), set: () => true });
  const pal = { paper: '#fff', sheet: '#fff', ink: '#000', muted: '#555', rule: '#999', start: '#00f', route: '#00f', solution: '#f00', found: '#0f0', display: 'serif', body: 'sans-serif' };
  for (const level of LEVELS) {
    const maze = gen(level, 7);
    const at = drawSheet(ctx, PRINT_PX.w, PRINT_PX.h, { maze, animal: ANIMALS.fox, animalKey: 'fox', level, code: '000000', pal, print: true, showClues: true, showSolution: false, player: [], found: new Set(), solved: false });
    const mm = at.cell / (PRINT_PX.w / 297);
    assert.ok(mm >= 3.8, `${level.key}: ${mm.toFixed(2)} mm`);
  }
});
