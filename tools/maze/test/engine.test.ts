import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generate, verify, verifyItems, measure, hardness, decoyPockets, exitChoices, bfs, isOpen, goalCell, homeCells, neighbour, shortestPath, N, E, S, W } from '../src/engine.ts';
import { LEVELS, levelByKey } from '../src/levels.ts';
import type { Level } from '../src/levels.ts';
import type { Maze, Strategy, Walkable } from '../src/engine.ts';
import { drawSheet, PRINT_PX } from '../src/sheet.ts';
import { animalFor } from '../src/themes.ts';
import { recorder, PAL, toolTexts } from '../../../packages/core/test/helpers.ts';

const { t } = await toolTexts(new URL('..', import.meta.url).pathname);

// Sheets are made once per level and seed and shared between the tests.
const made = new Map<string, Maze>();
function gen(level: Level, seed: number): Maze {
  const key = `${level.key}/${seed}`;
  if (!made.has(key)) made.set(key, generate(level, seed));
  return made.get(key)!;
}

const SEEDS = Array.from({ length: 25 }, (_, i) => (i * 2654435761) >>> 2);
const EDGE = LEVELS.filter((l) => l.goal !== 'inside');
const INSIDE = LEVELS.filter((l) => l.goal === 'inside');

for (const level of LEVELS) {
  test(`${level.key}: every sheet verifies across ${SEEDS.length} seeds`, () => {
    for (const seed of SEEDS) {
      const m = gen(level, seed);
      assert.deepEqual(verify(m), [], `seed ${seed}`);
      const reach = bfs(m, m.entrance);
      if (level.goal === 'inside') {
        // Exactly one goal: the home, no exits at all.
        assert.equal(m.exits.length, 0);
        assert.ok(homeCells(m).includes(m.home!.cell));
        assert.ok(reach.dist[m.home!.cell] >= 0, 'home reachable');
      } else {
        assert.ok(exitChoices(level).includes(m.exits.length), `exit count ${m.exits.length}`);
        assert.equal(m.exits.filter((x) => x.real).length, 1);
        for (const x of m.exits) assert.ok(m.cells[x.cell] & E, `exit ${x.letter} open`);
        for (const x of m.exits) {
          assert.equal(reach.dist[x.cell] >= 0, x.real, `exit ${x.letter} reachability, seed ${seed}`);
        }
      }
      // The facit route is the shortest way to the goal.
      assert.equal(m.solution.length, shortestPath(m, m.entrance, goalCell(m))!.length, `shortest route, seed ${seed}`);
      assert.equal(m.clues.length, level.clues);
      assert.deepEqual(verifyItems(m, level), [], `items, seed ${seed}`);
      for (const c of m.clues) {
        assert.ok(reach.dist[c.cell] >= 0, 'item reachable');
        if (level.clueMode === 'route') assert.ok(m.solution.includes(c.cell), `item on route, seed ${seed}`);
        else assert.ok(!m.solution.includes(c.cell), `item off route, seed ${seed}`);
      }
      // The walk starts at the entrance, passes every item, ends at the true exit.
      assert.equal(m.tour[0], m.entrance);
      assert.equal(m.tour[m.tour.length - 1], goalCell(m));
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
  for (const key of ['hard', 'master']) {
    const lvl = levelByKey(key);
    const a = generate(lvl, 123456);
    const b = generate(lvl, 123456);
    assert.deepEqual(Array.from(a.cells), Array.from(b.cells));
    assert.deepEqual(a.solution, b.solution);
    assert.deepEqual(a.home, b.home);
    assert.deepEqual(a.clues, b.clues);
    assert.deepEqual(a.decoys, b.decoys);
    assert.deepEqual(a.tour, b.tour);
    const c = generate(lvl, 123457);
    assert.notDeepEqual(Array.from(a.cells), Array.from(c.cells));
  }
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
  const lvl = levelByKey('expert');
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
  const m = gen(levelByKey('hard'), 42);
  const s = measure(m);
  assert.equal(s.route, m.solution.length);
  assert.equal(s.exits, m.exits.length);
});

test('level 1 puts the items on the route, 2 to 6 send the child on detours', () => {
  for (const level of LEVELS) {
    const detour = LEVELS.indexOf(level) >= 1;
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
  for (const level of LEVELS.slice(1)) {
    for (const seed of SEEDS.slice(0, 10)) {
      const m = gen(level, seed);
      assert.ok(!verifyItems(m, level).some((p) => p.includes('shares a passage')), `${level.key} seed ${seed}`);
    }
  }
});

// ---------------------------------------------------------------- hardness

// Every level is measured by these; the sheets with a home also from its door.
const STRATEGIES: Strategy[] = ['forward', 'backward', 'wallLeft', 'wallRight', 'random'];
const DOOR: Strategy[] = ['backEdge', 'backRandom'];
// A hand on the wall from the door: it arrives on some sheets only (Infinity
// on the rest), so it is no average to compare, but it counts on every sheet.
const DOOR_WALL: Strategy[] = ['doorLeft', 'doorRight'];
// What the measure knew up to PR #4, for comparing with the fixtures of then.
const OLD: Strategy[] = ['forward', 'backward', 'random'];

const average = (sheets: object[]) => {
  const keys = 'backEdge' in sheets[0] ? [...STRATEGIES, ...DOOR] : STRATEGIES;
  const out = Object.fromEntries((keys as string[]).concat('hardness', 'oldHardness').map((k) => [k, 0]));
  for (const h of sheets) {
    const by = h as Record<string, number>;
    for (const k in out) out[k] += (k === 'oldHardness' ? Math.min(...OLD.map((s) => by[s])) : by[k]) / sheets.length;
  }
  return out;
};
const HARD = LEVELS.map((lvl) => average(SEEDS.slice(0, 12).map((seed) => gen(lvl, seed).stats)));

test('there are six levels with English ids and no ages (their names are in the locales)', () => {
  assert.deepEqual(LEVELS.map((l) => l.key), ['easy', 'medium', 'hard', 'very-hard', 'expert', 'master']);
  for (const l of LEVELS) {
    assert.equal((l as { name?: unknown }).name, undefined, `${l.key}: the name is in locales/*.json`);
    assert.equal((l as { age?: unknown }).age, undefined, `${l.key} has no age`);
  }
});

test('every level is strictly harder than the one below, by every strategy and by the easiest', () => {
  for (let i = 1; i < LEVELS.length; i++) {
    // The door strategies exist where both levels have a home (Meget svær, Ekspert, Mester).
    const door = LEVELS[i - 1].goal === 'inside' ? DOOR : [];
    for (const k of [...STRATEGIES, ...door, 'hardness']) {
      // A hand on the wall never reaches a home inside the maze: that
      // strategy is out (Infinity) on those levels, not the easiest one.
      if (k.startsWith('wall') && LEVELS[i].goal === 'inside') {
        assert.equal(HARD[i][k], Infinity, `${k} never arrives at ${LEVELS[i].key}`);
        continue;
      }
      assert.ok(HARD[i][k] > HARD[i - 1][k], `${k} grows at ${LEVELS[i].key}: ${HARD.map((h) => Math.round(h[k]))}`);
    }
  }
});

test('Ekspert and Mester are at least as hard as after PR #3, by every strategy that still arrives', () => {
  const was = JSON.parse(readFileSync(new URL('./fixtures/pr3-hardness.json', import.meta.url), 'utf8'));
  for (const key of ['expert', 'master']) {
    const now = HARD[LEVELS.findIndex((l) => l.key === key)];
    const old = ({ expert: 'ekspert', master: 'mester' } as Record<string, string>)[key]!; // the fixture keeps the Danish keys it was written with
    for (const k of ['forward', 'backward', 'random', 'hardness']) {
      assert.ok(now[k] >= was[old][k], `${key} ${k}: PR #3 ${was[old][k]}, now ${Math.round(now[k])}`);
    }
    assert.equal(now.wallLeft, Infinity);
    assert.equal(now.wallRight, Infinity);
  }
});

// PR #4 put the home inside, but measured backwards only from inside the home
// towards the entrance; a solver who walks from the door towards the west
// edge was much faster on some sheets. The measure now walks from the door
// too, and the sheets are picked against it. Ekspert and Mester must not get
// easier for that: not by what the measure knew then, and not by what it
// knows now either.
test('Ekspert and Mester are at least as hard as after PR #4, by the old strategies and by every strategy', () => {
  const was = JSON.parse(readFileSync(new URL('./fixtures/pr4-hardness.json', import.meta.url), 'utf8'));
  for (const key of ['expert', 'master']) {
    const now = HARD[LEVELS.findIndex((l) => l.key === key)];
    assert.ok(now.oldHardness >= was[key].hardness, `${key} by forward, backward and random: PR #4 ${was[key].hardness}, now ${Math.round(now.oldHardness)}`);
    assert.ok(now.hardness >= was[key].hardness, `${key} by every strategy, from the door too: PR #4 ${was[key].hardness}, now ${Math.round(now.hardness)}`);
  }
});

test('on a sheet with a home, the measure walks back from the door, and the easiest strategy counts', () => {
  for (const level of INSIDE) {
    for (const seed of SEEDS.slice(0, 5)) {
      const h = gen(level, seed).stats;
      const by = [...STRATEGIES, ...DOOR, ...DOOR_WALL].map((k) => h[k]!);
      for (const k of DOOR) assert.ok(Number.isFinite(h[k]) && h[k]! > 0, `${level.key} seed ${seed}: ${k} arrives`);
      assert.equal(h.hardness, Math.min(...by), `${level.key} seed ${seed}`);
      assert.equal(h[h.easiest], h.hardness, `${level.key} seed ${seed}: ${h.easiest}`);
    }
  }
  // The sheets with exits have no door: their measure is the one of before.
  for (const level of EDGE) for (const k of [...DOOR, ...DOOR_WALL]) assert.ok(!(k in gen(level, SEEDS[0]).stats), `${level.key} ${k}`);
});

// The review of PR #6 found that a hand on the wall from the door reached the
// entrance on some Ekspert and Mester sheets, cheaper than the measure said.
// It is measured now, so a sheet where it arrives is only as hard as that walk.
test('a hand on the wall from the door counts where it arrives', () => {
  let arrives = 0;
  for (const level of INSIDE) {
    for (const seed of SEEDS) {
      const h = gen(level, seed).stats;
      for (const k of DOOR_WALL) {
        assert.ok(k in h, `${level.key} seed ${seed}: ${k} measured`);
        if (Number.isFinite(h[k])) { arrives++; assert.ok(h.hardness <= h[k]!, `${level.key} seed ${seed}: ${k} ${h[k]} vs ${h.hardness}`); }
      }
    }
  }
  assert.ok(arrives > 0, 'the walk from the door arrives on some sheet');
});

test('the new Ekspert is markedly harder than the old one, by the easiest strategy', () => {
  const old = JSON.parse(readFileSync(new URL('./fixtures/old-ekspert.json', import.meta.url), 'utf8')).sheets
    .map((o: Omit<Walkable, 'cells'> & { cells: string }) => hardness({ ...o, cells: Uint8Array.from(o.cells, (ch) => parseInt(ch, 16)) }));
  const was = average(old);
  const now = HARD[LEVELS.findIndex((l) => l.key === 'expert')];
  assert.ok(now.hardness >= 1.5 * was.hardness, `old ${Math.round(was.hardness)}, new ${Math.round(now.hardness)}`);
  for (const k of STRATEGIES) {
    assert.ok(now[k] > was[k], `${k}: old ${Math.round(was[k])}, new ${Math.round(now[k])}`);
  }
});

// Ekspert is the old Mester since the ladder moved up. The new Mester is the
// largest grid that keeps 4.0 mm cells on A4 (61 x 38 against 58 x 33), so
// about a fifth more cells, and it is held to a fifth harder than Ekspert.
test('Mester is clearly harder than Ekspert, by the easiest strategy', () => {
  const ekspert = HARD[LEVELS.findIndex((l) => l.key === 'expert')];
  const mester = HARD[LEVELS.findIndex((l) => l.key === 'master')];
  assert.ok(mester.hardness >= 1.2 * ekspert.hardness, `Ekspert ${Math.round(ekspert.hardness)}, Mester ${Math.round(mester.hardness)}`);
});

// The ladder moved one step up (docs/DECISIONS.md, nr. 12). The old recipes
// are kept in fixtures/old-levels.json: each level is now the old level above
// it, Mester is new and larger, and every level is harder than the one with
// the same name before, Let too.
const OLD_LEVELS = JSON.parse(readFileSync(new URL('./fixtures/old-levels.json', import.meta.url), 'utf8')) as Level[];
const OLD_HARD = OLD_LEVELS.map((lvl) => average(SEEDS.slice(0, 12).map((seed) => generate(lvl, seed).stats)));

test('the ladder moved one step up: each level is the old level above it, Mester is new', () => {
  assert.deepEqual(OLD_LEVELS.map((l) => l.key), LEVELS.map((l) => l.key));
  for (let i = 0; i < LEVELS.length - 1; i++) {
    assert.deepEqual({ ...LEVELS[i], key: '' }, { ...OLD_LEVELS[i + 1], key: '' }, `${LEVELS[i].key} is the old ${OLD_LEVELS[i + 1].key}`);
  }
  const [now, was] = [LEVELS[5], OLD_LEVELS[5]];
  assert.ok(now.cols * now.rows > was.cols * was.rows, 'Mester is larger than before');
});

test('every level is harder than the same level before, Let too', () => {
  for (let i = 0; i < LEVELS.length; i++) {
    assert.ok(HARD[i].hardness > OLD_HARD[i].hardness, `${LEVELS[i].key}: before ${Math.round(OLD_HARD[i].hardness)}, now ${Math.round(HARD[i].hardness)}`);
  }
  // The new Let is the old Mellem: about twice the work of the old Let.
  assert.ok(HARD[0].hardness >= 1.5 * OLD_HARD[0].hardness, `Let: before ${Math.round(OLD_HARD[0].hardness)}, now ${Math.round(HARD[0].hardness)}`);
  assert.ok(HARD[5].hardness >= 1.2 * OLD_HARD[5].hardness, `Mester: before ${Math.round(OLD_HARD[5].hardness)}, now ${Math.round(HARD[5].hardness)}`);
});

test('the upper levels with exits let the measure choose 2, 3 or 4 exits', () => {
  for (const level of EDGE.slice(1)) {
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
    const m = gen(levelByKey('hard'), seed);
    const h = hardness(m);
    assert.equal(h.backward >= h.decoyWork / 2, true);
    const by = STRATEGIES.map((k) => h[k]!);
    assert.equal(h.hardness, Math.round(Math.min(...by)), `seed ${seed}`);
    assert.equal(h[h.easiest], Math.min(...by), `seed ${seed}: ${h.easiest}`);
    assert.ok(Number.isFinite(h.wallLeft) && Number.isFinite(h.wallRight), 'with exits on the edge, a hand on the wall always gets out');
    assert.ok(h.idle >= 0 && h.idle < 1);
  }
});

test('every decoy pocket meets the level minimum: no free answers from behind', () => {
  for (const level of EDGE) {
    for (const seed of SEEDS.slice(0, 12)) {
      for (const p of decoyPockets(gen(level, seed))) {
        assert.ok(p.cells >= level.pocket!.cells && p.forks >= level.pocket!.forks,
          `${level.key} seed ${seed}: exit ${p.exit} has ${p.cells} cells, ${p.forks} forks`);
      }
    }
  }
  for (let i = 1; i < EDGE.length; i++) {
    assert.ok(EDGE[i].pocket!.cells > EDGE[i - 1].pocket!.cells, `pocket minimum grows at ${EDGE[i].key}`);
  }
});

test('every level prints cells wide enough for a pencil (at least 4.0 mm)', () => {
  const { ctx } = recorder();
  for (const level of LEVELS) {
    const maze = gen(level, 7);
    const at = drawSheet(ctx, PRINT_PX.w, PRINT_PX.h, { maze, animal: animalFor('fox', t('da')), animalKey: 'fox', level, code: '000000', pal: PAL, t: t('da'), lang: 'da', print: true, showClues: true, showSolution: false, player: [], found: new Set(), solved: false })!;
    const mm = at.cell / (PRINT_PX.w / 297);
    assert.ok(mm >= 4.0, `${level.key}: ${mm.toFixed(2)} mm`);
  }
});

// ---------------------------------------------------------------- the home inside

// A hand on one wall, written out here on its own (not the engine's walker):
// from the entrance, facing east, keep the hand on the wall until the walk
// leaves the maze again through the entrance. Returns the cells passed.
const TURN: Record<'left' | 'right', Record<number, number>> = { left: { [N]: W, [E]: N, [S]: E, [W]: S }, right: { [N]: E, [E]: S, [S]: W, [W]: N } };
const BACK: Record<number, number> = { [N]: S, [E]: W, [S]: N, [W]: E };
function handOnWall(m: Maze, hand: 'left' | 'right') {
  const turn = TURN[hand], away = TURN[hand === 'left' ? 'right' : 'left'];
  const passed = new Set([m.entrance]);
  let at = m.entrance, face = E;
  for (let steps = 0; steps < 8 * m.cols * m.rows; steps++) {
    for (const d of [turn[face], face, away[face], BACK[face]]) {
      if (!(m.cells[at] & d)) continue;
      const b = neighbour(m, at, d);
      if (b < 0) return { passed, out: at === m.entrance && d === W };
      at = b; face = d;
      break;
    }
    passed.add(at);
  }
  return { passed, out: false };
}

test('Meget svær, Ekspert and Mester hide the goal inside: a hand on either wall never reaches it', () => {
  for (const level of INSIDE) {
    for (const seed of SEEDS) {
      const m = gen(level, seed);
      const room = homeCells(m);
      for (const hand of ['left', 'right'] as const) {
        const walk = handOnWall(m, hand);
        assert.ok(walk.out, `${level.key} seed ${seed}: the ${hand} hand comes back out of the entrance`);
        assert.ok(room.every((i) => !walk.passed.has(i)), `${level.key} seed ${seed}: the ${hand} hand passes the home`);
      }
      assert.equal(m.stats.wallLeft, Infinity);
      assert.equal(m.stats.wallRight, Infinity);
      assert.ok(!m.stats.easiest.startsWith('wall'), `${level.key} seed ${seed}: ${m.stats.easiest}`);
    }
  }
});

test('the home is a room near the middle with one door and no exits on the edge', () => {
  for (const level of INSIDE) {
    for (const seed of SEEDS.slice(0, 12)) {
      const m = gen(level, seed);
      const { r0, c0, size } = m.home!;
      assert.equal(size, level.home);
      // The room is jittered by up to 8 % of the grid (whole cells) from the
      // middle, plus half a cell where the grid and the room do not split
      // evenly: exactly that much and no more.
      const midR = r0 + size / 2, midC = c0 + size / 2;
      const offR = Math.floor(level.rows * 0.08) + ((level.rows - size) % 2) / 2;
      const offC = Math.floor(level.cols * 0.08) + ((level.cols - size) % 2) / 2;
      assert.ok(Math.abs(midR - level.rows / 2) <= offR, `${level.key} seed ${seed}: row ${midR}`);
      assert.ok(Math.abs(midC - level.cols / 2) <= offC, `${level.key} seed ${seed}: col ${midC}`);
      const room = new Set(homeCells(m));
      let doors = 0;
      for (const a of room) for (const d of [N, E, S, W]) if ((m.cells[a] & d) && !room.has(neighbour(m, a, d))) doors++;
      assert.equal(doors, 1, `${level.key} seed ${seed}`);
      for (let r = 0; r < m.rows; r++) assert.equal(m.cells[r * m.cols + m.cols - 1] & E, 0, 'no exit on the east edge');
      assert.equal(m.solution[m.solution.length - 1], m.home!.cell);
      for (const it of [...m.clues, ...m.decoys]) assert.ok(!room.has(it.cell), 'no item inside the home');
    }
  }
});

test('levels 1 to 3 keep their exits on the edge, 4 to 6 put the goal inside', () => {
  assert.deepEqual(LEVELS.map((l) => l.goal || 'edge'), ['edge', 'edge', 'edge', 'inside', 'inside', 'inside']);
});
