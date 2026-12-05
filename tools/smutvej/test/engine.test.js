import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generate, verify, verifyItems, measure, bfs, isOpen, E } from '../src/engine.js';
import { LEVELS, levelByKey } from '../src/levels.js';

const SEEDS = Array.from({ length: 25 }, (_, i) => (i * 2654435761) >>> 2);

for (const level of LEVELS) {
  test(`${level.name}: every sheet verifies across ${SEEDS.length} seeds`, () => {
    for (const seed of SEEDS) {
      const m = generate(level, seed);
      assert.deepEqual(verify(m), [], `seed ${seed}`);
      assert.equal(m.exits.length, level.exits);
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
      const s = generate(lvl, seed).stats;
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
    const m = generate(lvl, seed);
    loops += m.loops;
    assert.deepEqual(verify(m), []);
  }
  assert.ok(loops > 0, 'braiding opened some loops');
});

test('a route is never trivially short', () => {
  for (const lvl of LEVELS) {
    for (const seed of SEEDS.slice(0, 10)) {
      const m = generate(lvl, seed);
      assert.ok(m.stats.route >= lvl.cols * 1.5, `${lvl.key} route ${m.stats.route} at seed ${seed}`);
    }
  }
});

test('measure reports what the sheet shows', () => {
  const m = generate(levelByKey('svaer'), 42);
  const s = measure(m);
  assert.equal(s.route, m.solution.length);
  assert.equal(s.exits, 4);
});

test('levels 1 and 2 put the items on the route, 3 to 5 send the child on detours', () => {
  for (const level of LEVELS) {
    const detour = LEVELS.indexOf(level) >= 2;
    assert.equal(level.clueMode, detour ? 'detour' : 'route', level.key);
    for (const seed of SEEDS.slice(0, 10)) {
      const m = generate(level, seed);
      assert.equal(m.stats.detours, detour ? m.clues.length : 0, `${level.key} seed ${seed}`);
      if (!detour) assert.equal(m.stats.tour, m.stats.route);
      else assert.ok(m.stats.tour > m.stats.route, `${level.key} detours lengthen the walk`);
    }
  }
});

test('the walk with the items gets longer at every level', () => {
  const avg = LEVELS.map((lvl) => {
    let tour = 0;
    for (const seed of SEEDS) tour += generate(lvl, seed).stats.tour;
    return tour / SEEDS.length;
  });
  for (let i = 1; i < avg.length; i++) assert.ok(avg[i] > avg[i - 1], `walk grows at ${LEVELS[i].key}: ${avg.map(Math.round)}`);
});

test('decoy items never share a side passage with an item to collect', () => {
  for (const level of LEVELS.slice(2)) {
    for (const seed of SEEDS.slice(0, 10)) {
      const m = generate(level, seed);
      assert.ok(!verifyItems(m, level).some((p) => p.includes('shares a passage')), `${level.key} seed ${seed}`);
    }
  }
});
