// Smutvej maze engine. Pure: no DOM, no globals, runs in Node and the browser.
//
// A maze is a grid of cells. Each cell stores which of its four sides are
// OPEN as bits (N=1, E=2, S=4, W=8). The entrance is an opening on the west
// edge, the exits are openings on the east edge. Exactly one exit is the true
// one; every other exit is a decoy that looks open but can never be reached
// from the entrance.
//
// How a sheet is made:
//   1. Carve a perfect maze (a spanning tree) with Growing Tree. The `newest`
//      dial blends depth-first (long, winding corridors) with Prim-like growth
//      (many short branches); `twist` keeps corridors from running straight.
//   2. Put the true exit at the exit slot farthest from the entrance.
//   3. Cut every decoy exit off at the point that best hides the cut: the
//      decoy's own branch keeps a long stub towards the entrance and a long
//      tail towards its exit, so neither end gives the cut away.
//   4. On the hardest level, open a few dead ends into loops ("braiding").
//      Loops defeat the hand-on-the-wall trick, but never shorten the route
//      or reconnect a decoy.
//   5. Do all of this for several candidates and keep the one with the best
//      score: a long winding route with many decisions on it, deep side
//      branches, and decisions spread to both ends so that solving backwards
//      from the exits is not a shortcut.
//   6. Place the items to collect (on the route for the youngest, at the end
//      of deep side passages from level 3) and score each candidate on the
//      whole walk, items included. Verify maze and items.

import { createRng } from '../../../packages/core/src/rng.js';

export const N = 1, E = 2, S = 4, W = 8;
const DIRS = [N, E, S, W];
const DR = { [N]: -1, [E]: 0, [S]: 1, [W]: 0 };
const DC = { [N]: 0, [E]: 1, [S]: 0, [W]: -1 };
const OPP = { [N]: S, [E]: W, [S]: N, [W]: E };

export const EXIT_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

// ---------------------------------------------------------------- grid basics

export function neighbour(maze, i, d) {
  const r = Math.floor(i / maze.cols) + DR[d];
  const c = (i % maze.cols) + DC[d];
  if (r < 0 || c < 0 || r >= maze.rows || c >= maze.cols) return -1;
  return r * maze.cols + c;
}

function link(maze, a, d) {
  const b = neighbour(maze, a, d);
  maze.cells[a] |= d;
  maze.cells[b] |= OPP[d];
}

function unlink(maze, a, d) {
  const b = neighbour(maze, a, d);
  maze.cells[a] &= ~d;
  maze.cells[b] &= ~OPP[d];
}

function dirBetween(maze, a, b) {
  for (const d of DIRS) if (neighbour(maze, a, d) === b) return d;
  return 0;
}

export function isOpen(maze, a, b) {
  const d = dirBetween(maze, a, b);
  return d !== 0 && (maze.cells[a] & d) !== 0;
}

// Inner degree: open sides that lead to another cell (the entrance and the
// exits are openings to the outside and do not count).
function degree(maze, i) {
  let n = 0;
  for (const d of DIRS) if ((maze.cells[i] & d) && neighbour(maze, i, d) >= 0) n++;
  return n;
}

// Breadth-first search from one cell. Returns distances (-1 = unreachable)
// and parents, so a path to any cell can be read back.
export function bfs(maze, from) {
  const size = maze.cols * maze.rows;
  const dist = new Int32Array(size).fill(-1);
  const parent = new Int32Array(size).fill(-1);
  const queue = new Int32Array(size);
  let head = 0, tail = 0;
  dist[from] = 0;
  queue[tail++] = from;
  while (head < tail) {
    const a = queue[head++];
    for (const d of DIRS) {
      if (!(maze.cells[a] & d)) continue;
      const b = neighbour(maze, a, d);
      if (b < 0 || dist[b] >= 0) continue;
      dist[b] = dist[a] + 1;
      parent[b] = a;
      queue[tail++] = b;
    }
  }
  return { dist, parent };
}

function pathTo(parent, from, to) {
  const out = [];
  for (let i = to; i !== -1; i = parent[i]) {
    out.push(i);
    if (i === from) return out.reverse();
  }
  return null;
}

export function shortestPath(maze, from, to) {
  const { parent, dist } = bfs(maze, from);
  if (dist[to] < 0) return null;
  return pathTo(parent, from, to);
}

// ---------------------------------------------------------------- carving

function carve(maze, rng, { newest, twist }) {
  const size = maze.cols * maze.rows;
  const visited = new Uint8Array(size);
  const cameFrom = new Uint8Array(size); // direction we entered by
  const active = [];
  const start = rng.int(size);
  visited[start] = 1;
  active.push(start);

  while (active.length) {
    const k = rng.chance(newest) ? active.length - 1 : rng.int(active.length);
    const a = active[k];
    const options = [];
    for (const d of DIRS) {
      const b = neighbour(maze, a, d);
      if (b >= 0 && !visited[b]) options.push(d);
    }
    if (!options.length) {
      active.splice(k, 1);
      continue;
    }
    let d = rng.pick(options);
    // Twist: avoid continuing straight when a turn is available.
    if (d === cameFrom[a] && options.length > 1 && rng.chance(twist)) {
      const turns = options.filter((x) => x !== cameFrom[a]);
      d = rng.pick(turns);
    }
    const b = neighbour(maze, a, d);
    link(maze, a, d);
    visited[b] = 1;
    cameFrom[b] = d;
    active.push(b);
  }
}

// ---------------------------------------------------------------- openings

// One exit per band of rows down the east edge, each jittered inside its band
// so the exits never sit on a predictable rhythm.
function exitRows(rows, count, rng) {
  const out = [];
  const band = rows / count;
  for (let i = 0; i < count; i++) {
    const lo = Math.ceil(i * band + (band > 3 ? 1 : 0));
    const hi = Math.floor((i + 1) * band - (band > 3 ? 1 : 0)) - 1;
    const r = hi > lo ? lo + rng.int(hi - lo + 1) : Math.min(rows - 1, Math.max(0, Math.round((i + 0.5) * band - 0.5)));
    out.push(r);
  }
  return out;
}

// ---------------------------------------------------------------- one candidate

function buildCandidate(level, rng) {
  const { cols, rows } = level;
  const maze = {
    cols, rows,
    cells: new Uint8Array(cols * rows),
    entrance: 0,
    exits: [],
    trueExit: 0,
    solution: [],
    loops: 0,
    cuts: []
  };
  carve(maze, rng, level);

  // Entrance: west edge, somewhere in the middle half.
  const lo = Math.floor(rows * 0.25), hi = Math.ceil(rows * 0.75) - 1;
  const entRow = lo + rng.int(Math.max(1, hi - lo + 1));
  maze.entrance = entRow * cols;
  maze.cells[maze.entrance] |= W;

  // Exits: east edge. The true one is the one farthest away along the maze.
  const rowsOut = exitRows(rows, level.exits, rng);
  const tree = bfs(maze, maze.entrance);
  const exitCells = rowsOut.map((r) => r * cols + cols - 1);
  let best = 0;
  for (let i = 1; i < exitCells.length; i++) {
    if (tree.dist[exitCells[i]] > tree.dist[exitCells[best]]) best = i;
  }
  maze.exits = exitCells.map((cell, i) => ({ cell, row: rowsOut[i], letter: EXIT_LETTERS[i], real: i === best }));
  maze.trueExit = best;
  for (const x of maze.exits) maze.cells[x.cell] |= E;

  const target = exitCells[best];
  let solution = pathTo(tree.parent, maze.entrance, target);
  const onSolution = new Uint8Array(cols * rows);
  for (const i of solution) onSolution[i] = 1;

  // Cut each decoy off where the cut is hardest to spot.
  for (const x of maze.exits) {
    if (x.real) continue;
    const now = bfs(maze, maze.entrance);
    if (now.dist[x.cell] < 0) continue; // an earlier cut already isolated it
    const p = pathTo(now.parent, maze.entrance, x.cell);
    let fork = 0;
    for (let i = 0; i < p.length; i++) if (onSolution[p[i]]) fork = i;
    // Edges p[i] -> p[i+1] for i >= fork are on the decoy's own branch.
    let bestI = -1, bestScore = -1;
    for (let i = fork; i < p.length - 1; i++) {
      const stub = i - fork;
      const tailLen = p.length - 1 - i;
      const s = Math.min(stub, tailLen) * 4 + rng.next();
      if (s > bestScore) { bestScore = s; bestI = i; }
    }
    if (bestI < 0) {
      // The decoy exit cell sits on the route itself (only possible on tiny
      // grids): close that exit's edge opening instead of failing.
      maze.cells[x.cell] &= ~E;
      continue;
    }
    unlink(maze, p[bestI], dirBetween(maze, p[bestI], p[bestI + 1]));
    maze.cuts.push(p[bestI]);
  }

  maze.solution = solution;
  return maze;
}

// Braid: turn some dead ends into loops, keeping the route long and the
// decoys sealed. Runs once, on the winning candidate.
function braid(maze, level, rng) {
  const { cols, rows } = maze;
  const target = maze.exits[maze.trueExit].cell;
  const onSolution = new Uint8Array(cols * rows);
  for (const i of maze.solution) onSolution[i] = 1;
  const reach = bfs(maze, maze.entrance);
  const minLen = Math.floor(maze.solution.length * 0.92);
  const dead = [];
  for (let i = 0; i < cols * rows; i++) {
    if (reach.dist[i] > 0 && !onSolution[i] && degree(maze, i) === 1) dead.push(i);
  }
  rng.shuffle(dead);
  const want = Math.round(dead.length * level.braid);
  for (const a of dead) {
    if (maze.loops >= want) break;
    if (degree(maze, a) !== 1) continue;
    const opts = DIRS.filter((d) => {
      const b = neighbour(maze, a, d);
      return b >= 0 && !(maze.cells[a] & d) && reach.dist[b] >= 0;
    });
    if (!opts.length) continue;
    const d = rng.pick(opts);
    link(maze, a, d);
    const check = bfs(maze, maze.entrance);
    const ok = check.dist[target] + 1 >= minLen &&
      maze.exits.every((x) => x.real || check.dist[x.cell] < 0);
    if (ok) maze.loops++;
    else unlink(maze, a, d);
  }
  maze.solution = shortestPath(maze, maze.entrance, target);
}

// ---------------------------------------------------------------- measuring

export function measure(maze) {
  const { cols, rows } = maze;
  const size = cols * rows;
  const sol = maze.solution;
  const onSol = new Uint8Array(size);
  for (const i of sol) onSol[i] = 1;
  const reach = bfs(maze, maze.entrance);

  // Decision points: route cells where a walker has a real choice.
  let decisions = 0;
  const decisionAt = [];
  for (let k = 0; k < sol.length; k++) {
    const extra = degree(maze, sol[k]) - (k === 0 || k === sol.length - 1 ? 1 : 2);
    if (extra > 0) { decisions++; decisionAt.push(k / Math.max(1, sol.length - 1)); }
  }

  // Turns along the route.
  let turns = 0;
  for (let k = 2; k < sol.length; k++) {
    const d1 = sol[k - 1] - sol[k - 2], d2 = sol[k] - sol[k - 1];
    if (d1 !== d2) turns++;
  }

  // Depth of every side branch: distance from the route, inside the part of
  // the maze a walker can reach.
  const depth = new Int32Array(size).fill(-1);
  const queue = [];
  for (const i of sol) { depth[i] = 0; queue.push(i); }
  for (let h = 0; h < queue.length; h++) {
    const a = queue[h];
    for (const d of DIRS) {
      if (!(maze.cells[a] & d)) continue;
      const b = neighbour(maze, a, d);
      if (b < 0 || depth[b] >= 0) continue;
      depth[b] = depth[a] + 1;
      queue.push(b);
    }
  }
  let deepest = 0, deadEnds = 0;
  for (let i = 0; i < size; i++) {
    if (reach.dist[i] < 0) continue;
    if (depth[i] > deepest) deepest = depth[i];
    if (!onSol[i] && i !== maze.entrance && degree(maze, i) === 1) deadEnds++;
  }

  const early = decisionAt.filter((t) => t < 1 / 3).length;
  const late = decisionAt.filter((t) => t > 2 / 3).length;

  const tour = maze.tour ? maze.tour.length : sol.length;
  return {
    route: sol.length,
    tour,
    detours: maze.detours || 0,
    decisions,
    turns,
    deepestBranch: deepest,
    deadEnds,
    reachable: Array.prototype.filter.call(reach.dist, (v) => v >= 0).length,
    exits: maze.exits.length,
    loops: maze.loops,
    early,
    late,
    depth
  };
}

export function score(maze, m = measure(maze)) {
  const wind = m.route / (maze.cols + maze.rows);
  const choiceDensity = m.decisions / Math.max(1, m.route);
  const branch = m.deepestBranch / Math.max(1, m.route);
  const turnRatio = m.turns / Math.max(1, m.route);
  const balance = Math.min(m.early, m.late) / Math.max(1, Math.max(m.early, m.late));
  const coverage = m.reachable / (maze.cols * maze.rows);
  // The walk with the items: every step spent going in and out of a side
  // passage is work the route alone does not count.
  const detourWork = (m.tour - m.route) / (maze.cols + maze.rows);
  return detourWork * 0.8 + wind * 1.0 + choiceDensity * 4.0 + branch * 1.2 + turnRatio * 1.0 + balance * 0.8 + coverage * 0.6;
}

// ---------------------------------------------------------------- checking

export function verify(maze) {
  const problems = [];
  const reach = bfs(maze, maze.entrance);
  if (!(maze.cells[maze.entrance] & W)) problems.push('entrance is closed');
  maze.exits.forEach((x) => {
    if (!(maze.cells[x.cell] & E)) problems.push(`exit ${x.letter} is closed`);
    if (x.real && reach.dist[x.cell] < 0) problems.push(`true exit ${x.letter} is unreachable`);
    if (!x.real && reach.dist[x.cell] >= 0) problems.push(`decoy exit ${x.letter} is reachable`);
  });
  if (maze.exits.filter((x) => x.real).length !== 1) problems.push('not exactly one true exit');
  const sol = maze.solution;
  if (!sol || sol[0] !== maze.entrance) problems.push('route does not start at the entrance');
  else {
    if (sol[sol.length - 1] !== maze.exits[maze.trueExit].cell) problems.push('route does not end at the true exit');
    for (let k = 1; k < sol.length; k++) {
      if (!isOpen(maze, sol[k - 1], sol[k])) { problems.push(`route crosses a wall at step ${k}`); break; }
    }
    const shortest = reach.dist[maze.exits[maze.trueExit].cell] + 1;
    if (sol.length !== shortest) problems.push('route is not the shortest way');
  }
  return problems;
}

// ---------------------------------------------------------------- items
//
// Two ways to place the things to collect, set per level (clueMode):
//   'route'   on the true route, evenly spread: a help for the youngest, the
//             items are stepping stones that say "you are on the right way".
//   'detour'  at the end of side passages at least `detourDepth` cells off the
//             route, each in its own passage: the child has to go in, fetch it
//             and come back out before taking the true exit.
// Decoy items sit at other deep dead ends, never in a passage that holds a
// real item, so a child who follows "the items" walks into a dead end.

// For every cell off the route: how far it is from the route and which side
// passage it belongs to (the first cell off the route, as an id).
function sideBranches(maze) {
  const size = maze.cols * maze.rows;
  const depth = new Int32Array(size).fill(-1);
  const branch = new Int32Array(size).fill(-1);
  const queue = [];
  for (const i of maze.solution) { depth[i] = 0; queue.push(i); }
  for (let h = 0; h < queue.length; h++) {
    const a = queue[h];
    for (const d of DIRS) {
      if (!(maze.cells[a] & d)) continue;
      const b = neighbour(maze, a, d);
      if (b < 0 || depth[b] >= 0) continue;
      depth[b] = depth[a] + 1;
      branch[b] = depth[a] === 0 ? b : branch[a];
      queue.push(b);
    }
  }
  return { depth, branch };
}

function manhattan(maze, a, b) {
  return Math.abs(Math.floor(a / maze.cols) - Math.floor(b / maze.cols)) + Math.abs((a % maze.cols) - (b % maze.cols));
}

function placeItems(maze, level, rng) {
  const sol = maze.solution;
  const size = maze.cols * maze.rows;
  const n = level.clues;
  const mode = level.clueMode || 'route';
  const { depth, branch } = sideBranches(maze);
  const reach = bfs(maze, maze.entrance);
  const ends = [];
  for (let i = 0; i < size; i++) {
    if (reach.dist[i] > 0 && depth[i] > 0 && degree(maze, i) === 1) ends.push(i);
  }
  // Deepest first; ties broken by the seed.
  const jitter = new Map(ends.map((i) => [i, rng.next()]));
  ends.sort((a, b) => (depth[b] - depth[a]) || (jitter.get(a) - jitter.get(b)));
  const minGap = Math.max(3, Math.round((maze.cols + maze.rows) / 8));

  const clues = [];
  if (mode === 'route') {
    if (n > 0 && sol.length >= n + 4) {
      for (let i = 0; i < n; i++) {
        const t = (i + 1) / (n + 1);
        const k = Math.min(sol.length - 2, Math.max(1, Math.round(t * (sol.length - 1))));
        clues.push({ cell: sol[k], slot: i });
      }
    }
  } else {
    // Each item in its own side passage, spread over the sheet, at a depth
    // between detourDepth and twice that: a real errand, not a trek. If the
    // maze has too few such passages, accept deeper ones, then shallower.
    const used = new Set();
    const base = level.detourDepth || 3;
    const tiers = [[base, 2 * base], [base, Infinity]];
    for (let want = base - 1; want >= 1; want--) tiers.push([want, Infinity]);
    const aim = 1.5 * base;
    const byAim = ends.slice().sort((a, b) => (Math.abs(depth[a] - aim) - Math.abs(depth[b] - aim)) || (jitter.get(a) - jitter.get(b)));
    for (const [lo, hi] of tiers) {
      for (const gap of [minGap, 2]) {
        for (const i of byAim) {
          if (clues.length >= n) break;
          if (depth[i] < lo || depth[i] > hi || used.has(branch[i])) continue;
          if (!clues.every((c) => manhattan(maze, c.cell, i) >= gap)) continue;
          used.add(branch[i]);
          clues.push({ cell: i, slot: clues.length });
        }
      }
    }
    // Number the items in the order a child meets them along the route.
    const along = new Map(sol.map((c, k) => [c, k]));
    const attach = (cell) => { let a = cell; while (depth[a] > 0) { for (const d of DIRS) { const b = neighbour(maze, a, d); if (b >= 0 && (maze.cells[a] & d) && depth[b] === depth[a] - 1) { a = b; break; } } } return along.get(a); };
    clues.sort((x, y) => attach(x.cell) - attach(y.cell)).forEach((c, k) => { c.slot = k; });
  }

  const clueBranches = new Set(clues.map((c) => branch[c.cell]));
  const decoys = [];
  for (const i of ends) {
    if (decoys.length >= level.decoyItems) break;
    if (clueBranches.has(branch[i])) continue;
    const far = decoys.every((d) => manhattan(maze, d.cell, i) >= minGap) &&
      clues.every((c) => manhattan(maze, c.cell, i) >= 2);
    if (far) decoys.push({ cell: i, slot: decoys.length });
  }
  return { clues, decoys };
}

// The whole walk the sheet asks for: from the entrance, past every item to
// collect (in whichever order is shortest), out through the true exit.
export function itemTour(maze, clues = maze.clues) {
  const target = maze.exits[maze.trueExit].cell;
  if (!clues.length) return maze.solution.slice();
  const stops = [maze.entrance, ...clues.map((c) => c.cell)];
  const trees = stops.map((s) => bfs(maze, s));
  const dist = (a, b) => trees[a].dist[b < stops.length ? stops[b] : target];
  const idx = clues.map((_, k) => k + 1);
  let best = null, bestLen = Infinity;
  const permute = (rest, order) => {
    if (!rest.length) {
      let len = 0, at = 0;
      for (const k of order) { len += dist(at, k); at = k; }
      len += dist(at, stops.length);
      if (len < bestLen) { bestLen = len; best = order; }
      return;
    }
    for (let j = 0; j < rest.length; j++) permute([...rest.slice(0, j), ...rest.slice(j + 1)], [...order, rest[j]]);
  };
  permute(idx, []);
  const walk = [maze.entrance];
  let at = 0;
  for (const k of [...best, stops.length]) {
    const to = k < stops.length ? stops[k] : target;
    const seg = pathTo(trees[at].parent, stops[at], to);
    walk.push(...seg.slice(1));
    at = k;
  }
  return walk;
}

// Places the items and measures the walk with them.
function withItems(maze, level, rng) {
  const items = placeItems(maze, level, rng);
  maze.clues = items.clues;
  maze.decoys = items.decoys;
  const onSol = new Set(maze.solution);
  maze.tour = itemTour(maze);
  maze.detours = maze.clues.filter((c) => !onSol.has(c.cell)).length;
  return maze;
}

// ---------------------------------------------------------------- public

// level: { cols, rows, exits, newest, twist, braid, candidates, clues,
//          clueMode, detourDepth, decoyItems }
export function generate(level, seed) {
  const rng = createRng(seed >>> 0);
  let best = null, bestScore = -Infinity, bestM = null;
  for (let k = 0; k < level.candidates; k++) {
    const crng = rng.fork();
    const maze = buildCandidate(level, crng);
    if (verify(maze).length) continue;
    withItems(maze, level, crng);
    const m = measure(maze);
    const s = score(maze, m);
    if (s > bestScore) { best = maze; bestScore = s; bestM = m; }
  }
  if (!best) throw new Error('Smutvej: no valid candidate for this level');
  if (level.braid > 0) {
    braid(best, level, rng.fork());
    withItems(best, level, rng.fork());
    if (verify(best).length) throw new Error('Smutvej: braiding broke the sheet');
    bestM = measure(best);
    bestScore = score(best, bestM);
  }
  const problems = verifyItems(best, level);
  if (problems.length) throw new Error(`Smutvej: ${problems.join(', ')}`);
  const { depth, early, late, ...stats } = bestM;
  return {
    ...best,
    seed: seed >>> 0,
    score: bestScore,
    stats
  };
}

// Checks the items against the level's mode.
export function verifyItems(maze, level) {
  const problems = [];
  const onSol = new Set(maze.solution);
  const reach = bfs(maze, maze.entrance);
  const mode = level.clueMode || 'route';
  for (const c of maze.clues) {
    if (reach.dist[c.cell] < 0) problems.push(`item ${c.slot} is unreachable`);
    if (mode === 'route' && !onSol.has(c.cell)) problems.push(`item ${c.slot} is off the route`);
    if (mode === 'detour' && onSol.has(c.cell)) problems.push(`item ${c.slot} is on the route`);
  }
  const { branch } = sideBranches(maze);
  const clueBranches = new Set(maze.clues.map((c) => branch[c.cell]));
  for (const d of maze.decoys) {
    if (onSol.has(d.cell)) problems.push('decoy item on the route');
    if (clueBranches.has(branch[d.cell])) problems.push('decoy item shares a passage with an item');
  }
  return problems;
}

export function cellRC(maze, i) {
  return { r: Math.floor(i / maze.cols), c: i % maze.cols };
}
