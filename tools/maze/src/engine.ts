// The maze engine. Pure: no DOM, no globals, runs in Node and the browser.
//
// A maze is a grid of cells. Each cell stores which of its four sides are
// OPEN as bits (N=1, E=2, S=4, W=8). The entrance is an opening on the west
// edge. Where the goal is depends on level.goal:
//   'edge'    the exits are openings on the east edge. Exactly one exit is the
//             true one; every other exit is a decoy that looks open but can
//             never be reached from the entrance.
//   'inside'  (Meget svær, Ekspert, Mester) the goal is the animal's home, a closed room
//             with one door near the middle of the sheet. There are no exits.
//             The walls around the home are cut loose from the outer wall, so
//             a hand on the wall from the entrance walks back out without ever
//             passing the home (see buildInside()).
//
// How a sheet is made:
//   1. Carve a perfect maze (a spanning tree) with Growing Tree. The `newest`
//      dial blends depth-first (long, winding corridors) with Prim-like growth
//      (many short branches); `twist` keeps corridors from running straight.
//   2. Put the true exit at the exit slot farthest from the entrance. On the
//      upper levels a sheet tries several exit counts (level.exits is a list)
//      and the measure below picks: every decoy eats room that could have
//      carried long false trails in the true maze, so more exits is not
//      automatically harder.
//   3. Cut every decoy exit off where both halves stay big: the stub left
//      hanging off the route (a long false trail for someone coming from the
//      start) and the pocket behind the decoy exit (a long, branching search
//      for someone checking the exits backwards).
//   4. Braid: open some dead ends into loops, the short ones first, both in
//      the true maze and inside the decoy pockets. Short dead ends are seen
//      through at a glance, so turning them into loops leaves more real
//      choices. On 'edge' levels loops do NOT defeat the hand-on-the-wall
//      trick: the entrance and the true exit both sit on the outer wall, so
//      following either wall always gets out; the measure counts that walk
//      instead (see hardness()). On 'inside' levels the home is already cut
//      loose before braiding, and opening walls never joins wall pieces, so
//      the trick stays dead. Never shortens the route much, reconnects a
//      decoy or gives the home a second door.
//   5. Place the items (on the route for the youngest, at the end of deep
//      side passages from level 3).
//   6. Do all of this for several candidates. A candidate is dropped when a
//      decoy pocket is smaller than the level's minimum (level.pocket: cells
//      and forks), because a small pocket gives a backwards checker a free
//      answer. Keep the one that is hardest by hardness() below, by the
//      easiest strategy. Verify maze and items.
//
// Hardness for a person (hardness()): several solving strategies are
// simulated, each scored in cells a person looks through, and the sheet is
// as hard as the EASIEST one, because a solver may use any of them.
//   The eye: an option that visibly ends within EYE cells is dismissed at a
//   glance and costs nothing. Every cell a solver enters costs 1 (backing out
//   is free), every real decision (two or more live options) CHOICE.
//   forward    goal-directed, depth-first, from the entrance; tries the option
//              that gets closest to the east edge (or to the home) first.
//   backward   the same from the exits towards the entrance. A decoy exit is
//              only rejected once its pocket is searched out; on average half
//              the decoys are tried before the true exit.
//   wallLeft,  a hand on the left (right) wall from the entrance. With the
//   wallRight  entrance and the exit on the outer wall this always gets out;
//              it costs the cells passed on the way, no decisions. With the
//              goal inside it never arrives (Infinity), so it never wins.
//   random     short-sighted: depth-first with the eye but no sense of
//              direction, options in random order (average of a few fixed
//              runs, so the measure stays deterministic).
//   With a home only, solved backwards from the cell outside its door:
//   backEdge   goal-directed towards the west edge (where the entrance is)
//   backRandom as random, from the door
//   doorLeft,  a hand on the left (right) wall from the door, setting off in
//   doorRight  the best of the four directions. The home's walls are free of
//              the outer wall, but the entrance is on it, so this can arrive.
//   Also reported: `choices`, real decisions on the route; `decoyWork`, the
//   cost of searching out every decoy pocket; `idle`, the share of the maze
//   no goal-directed solver ever enters; `easiest`, the strategy that won.

import { createRng } from '../../../packages/core/src/rng.ts';
import type { Level } from './levels.ts';

type Rng = ReturnType<typeof createRng>;

// ---------------------------------------------------------------- types

// An opening on the east edge. Exactly one is `real`.
export interface Exit { cell: number; row: number; letter: string; real: boolean }

// The animal's home on 'inside' levels: the goal cell (inside the room, next
// to the door), the cell outside the door, and the room's corner and size.
export interface Home { cell: number; door: number; r0: number; c0: number; size: number }

// A thing to collect (or a look-alike decoy) at a cell; slot is its number.
export interface Item { cell: number; slot: number }

// The grid alone: what neighbour() and friends need.
export interface Grid { cols: number; rows: number; cells: Uint8Array }

// What the solvers need: a grid with an entrance and a goal. A generated Maze
// is one; a hand-made test grid may leave out the rest.
export interface Walkable extends Grid {
  entrance: number;
  exits: { cell: number; real: boolean; letter?: string }[];
  trueExit: number;
  solution: number[];
  home?: Home | null;
  tour?: number[];
}

// A maze while it is being built (buildCandidate, buildInside). Sheets with
// exits have no `home` key at all; sheets with a home have trueExit -1.
interface Candidate extends Grid {
  entrance: number;
  exits: Exit[];
  trueExit: number;
  home?: Home | null;
  solution: number[];
  loops: number;
  cuts: number[];
  clues?: Item[];
  decoys?: Item[];
  tour?: number[];
  detours?: number;
}

export interface Measure {
  route: number;
  tour: number;
  detours: number;
  decisions: number;
  turns: number;
  deepestBranch: number;
  deadEnds: number;
  reachable: number;
  exits: number;
  loops: number;
  early: number;
  late: number;
  depth: Int32Array;
}

export type Strategy = 'forward' | 'backward' | 'wallLeft' | 'wallRight' | 'random' | 'backEdge' | 'backRandom' | 'doorLeft' | 'doorRight';

export interface Hardness {
  forward: number;
  backward: number;
  wallLeft: number;
  wallRight: number;
  random: number;
  backEdge?: number;   // sheets with a home only
  backRandom?: number; // sheets with a home only
  doorLeft?: number;   // sheets with a home only
  doorRight?: number;  // sheets with a home only
  hardness: number;
  easiest: Strategy;
  choices: number;
  decoyWork: number;
  idle: number;
}

export type MazeStats = Omit<Measure, 'depth' | 'early' | 'late'> & Hardness;

// What generate() returns.
export interface Maze extends Candidate {
  clues: Item[];
  decoys: Item[];
  tour: number[];
  detours: number;
  seed: number;
  score: number;
  stats: MazeStats;
}

export interface Pocket { exit: string; cells: number; forks: number }

export const N = 1, E = 2, S = 4, W = 8;
const DIRS = [N, E, S, W];
const DR: Record<number, number> = { [N]: -1, [E]: 0, [S]: 1, [W]: 0 };
const DC: Record<number, number> = { [N]: 0, [E]: 1, [S]: 0, [W]: -1 };
const OPP: Record<number, number> = { [N]: S, [E]: W, [S]: N, [W]: E };

export const EXIT_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

// ---------------------------------------------------------------- grid basics

export function neighbour(maze: { cols: number; rows: number }, i: number, d: number): number {
  const r = Math.floor(i / maze.cols) + DR[d];
  const c = (i % maze.cols) + DC[d];
  if (r < 0 || c < 0 || r >= maze.rows || c >= maze.cols) return -1;
  return r * maze.cols + c;
}

function link(maze: Grid, a: number, d: number): void {
  const b = neighbour(maze, a, d);
  maze.cells[a] |= d;
  maze.cells[b] |= OPP[d];
}

function unlink(maze: Grid, a: number, d: number): void {
  const b = neighbour(maze, a, d);
  maze.cells[a] &= ~d;
  maze.cells[b] &= ~OPP[d];
}

function dirBetween(maze: Grid, a: number, b: number): number {
  for (const d of DIRS) if (neighbour(maze, a, d) === b) return d;
  return 0;
}

export function isOpen(maze: Grid, a: number, b: number): boolean {
  const d = dirBetween(maze, a, b);
  return d !== 0 && (maze.cells[a] & d) !== 0;
}

// Inner degree: open sides that lead to another cell (the entrance and the
// exits are openings to the outside and do not count).
function degree(maze: Grid, i: number): number {
  const nb = neighbourTable(maze.cols, maze.rows);
  let n = 0;
  for (let k = 0; k < 4; k++) if ((maze.cells[i] & DIRS[k]) && nb[i * 4 + k] >= 0) n++;
  return n;
}

// Breadth-first search from one cell. Returns distances (-1 = unreachable)
// and parents, so a path to any cell can be read back.
// Neighbour table for a grid size: NB[i * 4 + k] is the cell beyond side
// DIRS[k] of cell i, or -1. Built once per size; BFS runs thousands of times.
const tables = new Map<number, Int32Array>();
function neighbourTable(cols: number, rows: number): Int32Array {
  const key = cols * 4096 + rows;
  let t = tables.get(key);
  if (!t) {
    t = new Int32Array(cols * rows * 4);
    const g = { cols, rows };
    for (let i = 0; i < cols * rows; i++) for (let k = 0; k < 4; k++) t[i * 4 + k] = neighbour(g, i, DIRS[k]);
    tables.set(key, t);
  }
  return t;
}

export interface Tree { dist: Int32Array; parent: Int32Array }

export function bfs(maze: Grid, from: number): Tree {
  const size = maze.cols * maze.rows;
  const nb = neighbourTable(maze.cols, maze.rows);
  const cells = maze.cells;
  const dist = new Int32Array(size).fill(-1);
  const parent = new Int32Array(size).fill(-1);
  const queue = new Int32Array(size);
  let head = 0, tail = 0;
  dist[from] = 0;
  queue[tail++] = from;
  while (head < tail) {
    const a = queue[head++];
    const open = cells[a];
    for (let k = 0; k < 4; k++) {
      if (!(open & DIRS[k])) continue;
      const b = nb[a * 4 + k];
      if (b < 0 || dist[b] >= 0) continue;
      dist[b] = dist[a] + 1;
      parent[b] = a;
      queue[tail++] = b;
    }
  }
  return { dist, parent };
}

// Steps from one cell to another (-1 = unreachable): the same number as
// bfs(maze, from).dist[to], but the search stops as soon as it gets there.
let scratchDist = new Int32Array(0), scratchQueue = new Int32Array(0);
function distance(maze: Grid, from: number, to: number): number {
  if (from === to) return 0;
  const size = maze.cols * maze.rows;
  const nb = neighbourTable(maze.cols, maze.rows);
  const cells = maze.cells;
  if (scratchDist.length < size) { scratchDist = new Int32Array(size); scratchQueue = new Int32Array(size); }
  const dist = scratchDist, queue = scratchQueue;
  dist.fill(-1, 0, size);
  let head = 0, tail = 0;
  dist[from] = 0;
  queue[tail++] = from;
  while (head < tail) {
    const a = queue[head++];
    const open = cells[a];
    for (let k = 0; k < 4; k++) {
      if (!(open & DIRS[k])) continue;
      const b = nb[a * 4 + k];
      if (b < 0 || dist[b] >= 0) continue;
      dist[b] = dist[a] + 1;
      if (b === to) return dist[b];
      queue[tail++] = b;
    }
  }
  return -1;
}

// The route length from the entrance to `goal` once the wall between a and b
// is opened, from the distances before (bfs from the entrance and from the
// goal; -1 = unreachable): the new route either keeps away from the opening or
// passes it once. The same number as opening the wall and running bfs() again,
// which building the home would otherwise do for every wall in the chain.
function withDoor(fromStart: Int32Array, fromGoal: Int32Array, goal: number, a: number, b: number): number {
  let best = fromStart[goal] < 0 ? Infinity : fromStart[goal];
  if (fromStart[a] >= 0 && fromGoal[b] >= 0) best = Math.min(best, fromStart[a] + 1 + fromGoal[b]);
  if (fromStart[b] >= 0 && fromGoal[a] >= 0) best = Math.min(best, fromStart[b] + 1 + fromGoal[a]);
  return best === Infinity ? -1 : best;
}

function pathTo(parent: Int32Array, from: number, to: number): number[] | null {
  const out: number[] = [];
  for (let i = to; i !== -1; i = parent[i]) {
    out.push(i);
    if (i === from) return out.reverse();
  }
  return null;
}

export function shortestPath(maze: Grid, from: number, to: number): number[] | null {
  const { parent, dist } = bfs(maze, from);
  if (dist[to] < 0) return null;
  return pathTo(parent, from, to);
}

// The cell a solver must reach: the true exit, or the home inside the maze.
export function goalCell(maze: Walkable): number {
  return maze.home ? maze.home.cell : maze.exits[maze.trueExit].cell;
}

// ---------------------------------------------------------------- carving

// `blocked` (optional) marks cells the carving leaves alone (the home room).
function carve(maze: Grid, rng: Rng, { newest, twist }: { newest: number; twist: number }, blocked: Uint8Array | null = null): void {
  const size = maze.cols * maze.rows;
  const visited = blocked ? Uint8Array.from(blocked) : new Uint8Array(size);
  const cameFrom = new Uint8Array(size); // direction we entered by
  const active: number[] = [];
  let start = rng.int(size);
  while (visited[start]) start = rng.int(size);
  visited[start] = 1;
  active.push(start);

  while (active.length) {
    const k = rng.chance(newest) ? active.length - 1 : rng.int(active.length);
    const a = active[k];
    const options: number[] = [];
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
function exitRows(rows: number, count: number, rng: Rng): number[] {
  const out: number[] = [];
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

// Size of every subtree in the BFS tree `tree` (from bfs()), own cell included.
function subtreeSizes(maze: Grid, tree: Tree): Int32Array {
  const size = new Int32Array(maze.cols * maze.rows);
  const order: number[] = [];
  for (let i = 0; i < size.length; i++) if (tree.dist[i] >= 0) order.push(i);
  order.sort((a, b) => tree.dist[b] - tree.dist[a]);
  for (const i of order) {
    size[i] += 1;
    if (tree.parent[i] >= 0) size[tree.parent[i]] += size[i];
  }
  return size;
}

function buildCandidate(level: Level, rng: Rng, exitCount: number): Candidate {
  const { cols, rows } = level;
  const maze: Candidate = {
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
  const rowsOut = exitRows(rows, exitCount, rng);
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
  let solution = pathTo(tree.parent, maze.entrance, target)!;
  const onSolution = new Uint8Array(cols * rows);
  for (const i of solution) onSolution[i] = 1;

  const minPocket = level.pocket ? level.pocket.cells : 0;
  // Cut each decoy off where both halves stay big: the stub still hanging off
  // the route and the pocket behind the decoy exit. Sizes come from the tree
  // rooted at the entrance: cutting p[i] -> p[i+1] leaves the subtree under
  // p[i+1] as the pocket.
  for (const x of maze.exits) {
    if (x.real) continue;
    const now = bfs(maze, maze.entrance);
    if (now.dist[x.cell] < 0) continue; // an earlier cut already isolated it
    const p = pathTo(now.parent, maze.entrance, x.cell)!;
    let fork = 0;
    for (let i = 0; i < p.length; i++) if (onSolution[p[i]]) fork = i;
    if (fork >= p.length - 1) {
      // The decoy exit cell sits on the route itself (only possible on tiny
      // grids): close that exit's edge opening instead of failing.
      maze.cells[x.cell] &= ~E;
      continue;
    }
    const size = subtreeSizes(maze, now);
    const region = size[p[fork + 1]];
    // Edges p[i] -> p[i+1] for i >= fork are on the decoy's own branch.
    let bestI = -1, bestScore = -1;
    for (let i = fork; i < p.length - 1; i++) {
      const pocket = size[p[i + 1]], stub = region - pocket;
      const hide = Math.min(i - fork, p.length - 1 - i);
      const enough = pocket >= minPocket ? 10000 : 0;
      const s = enough + Math.min(pocket, stub) + 2 * hide + rng.next();
      if (s > bestScore) { bestScore = s; bestI = i; }
    }
    unlink(maze, p[bestI], dirBetween(maze, p[bestI], p[bestI + 1]));
    maze.cuts.push(p[bestI]);
  }

  maze.solution = solution;
  return maze;
}

// ---------------------------------------------------------------- the home inside
//
// On levels with goal: 'inside' there are no exits. The goal is the young
// animal's home, a small square room (level.home cells a side) near the middle
// of the sheet, with one door. The walls around the home must not hang
// together with the outer wall: a hand on the wall from the entrance only ever
// follows the walls joined to the outer wall, so it then goes round and comes
// back out without passing the home.

// The room: a home x home block near the middle, jittered a little.
function homeRoom(level: Level, rng: Rng): { r0: number; c0: number; size: number; cells: number[] } {
  const { cols, rows } = level;
  const k = level.home || 4;
  const jc = Math.floor(cols * 0.08), jr = Math.floor(rows * 0.08);
  const c0 = Math.floor((cols - k) / 2) - jc + rng.int(2 * jc + 1);
  const r0 = Math.floor((rows - k) / 2) - jr + rng.int(2 * jr + 1);
  const cells: number[] = [];
  for (let r = r0; r < r0 + k; r++) for (let c = c0; c < c0 + k; c++) cells.push(r * cols + c);
  return { r0, c0, size: k, cells };
}

// The walls as a graph on the grid's corner points ((cols+1) x (rows+1)).
// Returns the shortest chain of wall segments from the home's walls to the
// outer wall, as the cell pairs each segment separates ({ a, d }: open side d
// of cell a to remove it), or null when the home's walls stand free.
function wallChain(maze: Grid, home: { r0: number; c0: number; size: number }): { a: number; d: number }[] | null {
  const { cols, rows, cells } = maze;
  const P = cols + 1;
  const cell = (r: number, c: number) => r * cols + c;
  // Segment from point (r,c) to the right / downwards: is there a wall?
  const right = (r: number, c: number) => (r < rows ? !(cells[cell(r, c)] & N) : !(cells[cell(rows - 1, c)] & S));
  const down = (r: number, c: number) => (c < cols ? !(cells[cell(r, c)] & W) : !(cells[cell(r, cols - 1)] & E));
  const prev = new Int32Array(P * (rows + 1)).fill(-2);
  const queue: number[] = [];
  const { r0, c0, size } = home;
  for (let r = r0; r <= r0 + size; r++) {
    for (let c = c0; c <= c0 + size; c++) { prev[r * P + c] = -1; queue.push(r * P + c); }
  }
  const outer = (p: number) => { const r = Math.floor(p / P), c = p % P; return r === 0 || c === 0 || r === rows || c === cols; };
  for (let h = 0; h < queue.length; h++) {
    const p = queue[h];
    if (outer(p)) {
      const chain: { a: number; d: number }[] = [];
      for (let q = p; prev[q] >= 0; q = prev[q]) {
        const a = Math.min(q, prev[q]), b = Math.max(q, prev[q]);
        const r = Math.floor(a / P), c = a % P;
        // Horizontal (a, a+1) is the north side of cell (r, c); vertical
        // (a, a+P) the west side of cell (r, c). Only inner segments can go.
        if (b === a + 1 && r > 0 && r < rows) chain.push({ a: cell(r, c), d: N });
        if (b === a + P && c > 0 && c < cols) chain.push({ a: cell(r, c), d: W });
      }
      return chain;
    }
    const r = Math.floor(p / P), c = p % P;
    const steps: number[] = [];
    if (c < cols && right(r, c)) steps.push(p + 1);
    if (c > 0 && right(r, c - 1)) steps.push(p - 1);
    if (r < rows && down(r, c)) steps.push(p + P);
    if (r > 0 && down(r - 1, c)) steps.push(p - P);
    for (const q of steps) if (prev[q] === -2) { prev[q] = p; queue.push(q); }
  }
  return null;
}

// Free the home's walls from the outer wall: open one segment of the chain
// at a time, the one that shortens the route least, until no chain is left.
// Every opening makes a loop around the home. Opening walls never joins wall
// pieces again, so braiding afterwards keeps the home free.
function freeHome(maze: Candidate & { home: Home }, inRoom: Uint8Array, rng: Rng): boolean {
  const goal = maze.home.cell;
  for (let round = 0; round < 64; round++) {
    const chain = wallChain(maze, maze.home);
    if (!chain) return true;
    let best: { a: number; d: number } | null = null, bestScore = -Infinity;
    const fromStart = bfs(maze, maze.entrance).dist, fromGoal = bfs(maze, goal).dist;
    for (const { a, d } of chain) {
      const b = neighbour(maze, a, d);
      if (inRoom[a] || inRoom[b]) continue;
      const s = withDoor(fromStart, fromGoal, goal, a, b) + rng.next();
      if (s > bestScore) { bestScore = s; best = { a, d }; }
    }
    if (!best) return false;
    link(maze, best.a, best.d);
    maze.loops++;
  }
  return false;
}

function buildInside(level: Level, rng: Rng): Candidate | null {
  const { cols, rows } = level;
  const maze: Candidate = {
    cols, rows,
    cells: new Uint8Array(cols * rows),
    entrance: 0,
    exits: [],
    trueExit: -1,
    home: null,
    solution: [],
    loops: 0,
    cuts: []
  };
  const room = homeRoom(level, rng);
  const inRoom = new Uint8Array(cols * rows);
  for (const i of room.cells) inRoom[i] = 1;
  carve(maze, rng, level, inRoom);
  // The room is one open space.
  for (const a of room.cells) {
    for (const d of [E, S]) { const b = neighbour(maze, a, d); if (b >= 0 && inRoom[b]) link(maze, a, d); }
  }

  const lo = Math.floor(rows * 0.25), hi = Math.ceil(rows * 0.75) - 1;
  maze.entrance = (lo + rng.int(Math.max(1, hi - lo + 1))) * cols;
  maze.cells[maze.entrance] |= W;

  // The door: on the side of the room the maze reaches last.
  const tree = bfs(maze, maze.entrance);
  let door: { a: number; d: number; b: number; s: number } | null = null;
  for (const a of room.cells) {
    for (const d of DIRS) {
      const b = neighbour(maze, a, d);
      if (b < 0 || inRoom[b]) continue;
      const s = tree.dist[b] + rng.next();
      if (!door || s > door.s) door = { a, d, b, s };
    }
  }
  link(maze, door!.a, door!.d);
  maze.home = { cell: door!.a, door: door!.b, r0: room.r0, c0: room.c0, size: room.size };
  if (!freeHome(maze as Candidate & { home: Home }, inRoom, rng)) return null;
  maze.solution = shortestPath(maze, maze.entrance, door!.a)!;
  return maze;
}

// The home's cells (empty for a sheet with exits).
export function homeCells(maze: Grid & { home?: Home | null }): number[] {
  if (!maze.home) return [];
  const { r0, c0, size } = maze.home;
  const out: number[] = [];
  for (let r = r0; r < r0 + size; r++) for (let c = c0; c < c0 + size; c++) out.push(r * maze.cols + c);
  return out;
}

// Length of the dead-end corridor that ends at cell a: steps back to the
// first fork (or to the route, the entrance or an exit).
function stubLength(maze: Grid, a: number, stop: Uint8Array): number {
  let prev = -1, at = a, n = 0;
  while (degree(maze, at) <= 2 && !stop[at] && n < 64) {
    let next = -1;
    for (const d of DIRS) {
      if (!(maze.cells[at] & d)) continue;
      const b = neighbour(maze, at, d);
      if (b >= 0 && b !== prev) { next = b; break; }
    }
    if (next < 0) break;
    prev = at; at = next; n++;
  }
  return n;
}

// Braid: turn some dead ends into loops, the short ones first, keeping the
// route long and the decoys sealed. A dead end in the true maze may only join
// the true maze; one in a decoy pocket only its own pocket.
function braid(maze: Candidate, level: Level, rng: Rng): void {
  const { cols, rows } = maze;
  const size = cols * rows;
  const target = goalCell(maze);
  const onSolution = new Uint8Array(size);
  for (const i of maze.solution) onSolution[i] = 1;
  // Which piece every cell is in: 0 the true maze, k > 0 the k-th pocket,
  // -1 the home (it keeps its one door).
  const piece = new Int32Array(size).fill(-1);
  const reach = bfs(maze, maze.entrance);
  for (let i = 0; i < size; i++) if (reach.dist[i] >= 0) piece[i] = 0;
  for (const i of homeCells(maze)) piece[i] = -1;
  let k = 0;
  for (const x of maze.exits) {
    if (x.real || piece[x.cell] >= 0) continue;
    k++;
    const t = bfs(maze, x.cell);
    for (let i = 0; i < size; i++) if (t.dist[i] >= 0) piece[i] = k;
  }
  const stop = new Uint8Array(size);
  for (let i = 0; i < size; i++) if (onSolution[i] || i === maze.entrance) stop[i] = 1;
  for (const x of maze.exits) stop[x.cell] = 1;
  const minLen = Math.floor(maze.solution.length * 0.92);
  const dead: { cell: number; len: number; r: number }[] = [];
  for (let i = 0; i < size; i++) {
    if (piece[i] >= 0 && !stop[i] && degree(maze, i) === 1) dead.push({ cell: i, len: stubLength(maze, i, stop), r: rng.next() });
  }
  dead.sort((a, b) => (a.len - b.len) || (a.r - b.r));
  const want = Math.round(dead.length * level.braid);
  let opened = 0;
  for (const { cell: a } of dead) {
    if (opened >= want) break;
    if (degree(maze, a) !== 1) continue;
    const opts = DIRS.filter((d) => {
      const b = neighbour(maze, a, d);
      return b >= 0 && !(maze.cells[a] & d) && piece[b] === piece[a];
    });
    if (!opts.length) continue;
    const d = rng.pick(opts);
    link(maze, a, d);
    let ok = true;
    if (piece[a] === 0 && !maze.exits.length) {
      // A home and no exits: only the route length to check.
      ok = distance(maze, maze.entrance, target) + 1 >= minLen;
    } else if (piece[a] === 0) {
      const check = bfs(maze, maze.entrance);
      ok = check.dist[target] + 1 >= minLen && maze.exits.every((x) => x.real || check.dist[x.cell] < 0);
    }
    if (ok) { opened++; maze.loops++; } else unlink(maze, a, d);
  }
  maze.solution = shortestPath(maze, maze.entrance, target)!;
}

// ---------------------------------------------------------------- measuring

export function measure(maze: Candidate): Measure {
  const { cols, rows } = maze;
  const size = cols * rows;
  const sol = maze.solution;
  const onSol = new Uint8Array(size);
  for (const i of sol) onSol[i] = 1;
  const reach = bfs(maze, maze.entrance);

  // Decision points: route cells where a walker has a real choice.
  let decisions = 0;
  const decisionAt: number[] = [];
  for (let k = 0; k < sol.length; k++) {
    if (maze.home && k === sol.length - 1) continue; // the open room is no choice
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
  const queue: number[] = [];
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
    reachable: Array.prototype.filter.call(reach.dist, (v: number) => v >= 0).length,
    exits: maze.exits.length,
    loops: maze.loops,
    early,
    late,
    depth
  };
}

// ---------------------------------------------------------------- decoy pockets

// The part of the maze behind each decoy exit, counted once even when one
// pocket holds two decoy exits: { cells, forks } (forks = cells with three or
// more open inner sides).
export function decoyPockets(maze: Grid & { exits: Exit[] }): Pocket[] {
  const out: Pocket[] = [];
  const seen = new Uint8Array(maze.cols * maze.rows);
  for (const x of maze.exits) {
    if (x.real || seen[x.cell]) continue;
    const t = bfs(maze, x.cell);
    let cells = 0, forks = 0;
    for (let i = 0; i < seen.length; i++) {
      if (t.dist[i] < 0) continue;
      seen[i] = 1;
      cells++;
      if (degree(maze, i) >= 3) forks++;
    }
    out.push({ exit: x.letter, cells, forks });
  }
  return out;
}

// Problems with the pockets against the level's minimum.
export function checkPockets(maze: Grid & { exits: Exit[] }, level: Level): string[] {
  const min = level.pocket || { cells: 0, forks: 0 };
  return decoyPockets(maze)
    .filter((p) => p.cells < min.cells || p.forks < min.forks)
    .map((p) => `decoy pocket ${p.exit} has ${p.cells} cells and ${p.forks} forks`);
}

// ---------------------------------------------------------------- hardness
//
// See the top of the file. Every term is in "cells a person looks through",
// so the two directions and the levels compare directly.

export const EYE = 3;      // a side passage that ends this close is seen through at a glance
export const CHOICE = 3;   // the cost of one real decision (two or more live options)

// What the eye takes in from cell `from` looking into neighbour b: the cells
// within EYE steps (not back through `from`, not into cells already walked).
// Returns null when that part of the maze visibly ends there (a short dead
// end, nothing to explore); otherwise how close to the goal it gets.
// The cells the eye has taken in are marked with a stamp, a new one per
// glance, so nothing is cleared or allocated between glances.
let glanceMark = new Int32Array(0), glanceDepth = new Int32Array(0), glanceStamp = 0;
const glanceQueue: number[] = [];
function glance(maze: Grid, from: number, b: number, walked: Uint8Array, goalOf: (i: number) => number, isGoal: (i: number) => boolean): { near: number } | null {
  if (isGoal(b)) return { near: -1 };
  const size = maze.cols * maze.rows;
  if (glanceMark.length < size || glanceStamp > 0x3fffffff) { glanceMark = new Int32Array(size); glanceDepth = new Int32Array(size); glanceStamp = 0; }
  const mark = glanceMark, depth = glanceDepth, stamp = ++glanceStamp;
  const nb = neighbourTable(maze.cols, maze.rows);
  const cells = maze.cells;
  mark[from] = stamp; mark[b] = stamp; depth[b] = 0;
  const queue = glanceQueue;
  queue.length = 0;
  queue.push(b);
  let near = goalOf(b), open = false;
  for (let h = 0; h < queue.length; h++) {
    const a = queue[h], da = depth[a];
    for (let k = 0; k < 4; k++) {
      if (!(cells[a] & DIRS[k])) continue;
      const c = nb[a * 4 + k];
      if (c < 0 || mark[c] === stamp || walked[c]) continue;
      if (isGoal(c)) return { near: -1 };
      if (da + 1 > EYE) { open = true; continue; }
      mark[c] = stamp; depth[c] = da + 1;
      near = Math.min(near, goalOf(c));
      queue.push(c);
    }
  }
  return open ? { near } : null;
}

// A person walking depth-first from `start`: at every cell they drop the
// options the eye sees through, take the rest in order of how close each gets
// to the goal, and back out of what turns out blind. Returns the cells walked
// (each counted once, backing out is free) plus CHOICE per real decision, and
// whether the goal was reached.
function walker(maze: Grid, start: number, goalOf: (i: number) => number, isGoal: (i: number) => boolean, walked: Uint8Array, rng: Rng | null = null): { cost: number; reached: boolean } {
  let cost = 0;
  const stack: { opts: { b: number; near: number }[]; k: number }[] = [];
  const enter = (cell: number) => {
    walked[cell] = 1;
    cost++;
    if (isGoal(cell)) return true;
    const opts: { b: number; near: number }[] = [];
    for (const d of DIRS) {
      if (!(maze.cells[cell] & d)) continue;
      const b = neighbour(maze, cell, d);
      if (b < 0 || walked[b]) continue;
      const g = glance(maze, cell, b, walked, goalOf, isGoal);
      if (g) opts.push({ b, near: g.near });
    }
    if (rng) rng.shuffle(opts);
    else opts.sort((x, y) => (x.near - y.near) || (x.b - y.b));
    if (opts.length >= 2) cost += CHOICE;
    stack.push({ opts, k: 0 });
    return false;
  };
  if (enter(start)) return { cost, reached: true };
  while (stack.length) {
    const top = stack[stack.length - 1];
    if (top.k >= top.opts.length) { stack.pop(); continue; }
    const { b } = top.opts[top.k++];
    if (walked[b]) continue;
    if (enter(b)) return { cost, reached: true };
  }
  return { cost, reached: false };
}

// A hand on one wall, from the entrance, until the true exit (or from
// `from`, facing `face`, until `to`). Returns the cells passed, each counted
// once, leaving out short dead ends (EYE cells or less): the eye sees through
// them, so they are no work even for a hand on the wall. Infinity if it never
// arrives.
const LEFT: Record<number, number> = { [N]: W, [E]: N, [S]: E, [W]: S };
const RIGHT: Record<number, number> = { [N]: E, [E]: S, [S]: W, [W]: N };
export function wallWalker(
  maze: Walkable, hand: 'left' | 'right', short: Uint8Array = new Uint8Array(maze.cols * maze.rows),
  from: number = maze.entrance, to: number = goalCell(maze), startFace: number = E
): number {
  const size = maze.cols * maze.rows;
  const target = to;
  const turn = hand === 'left' ? LEFT : RIGHT, away = hand === 'left' ? RIGHT : LEFT;
  const walked = new Uint8Array(size);
  const nb = neighbourTable(maze.cols, maze.rows);
  const side: Record<number, number> = { [N]: 0, [E]: 1, [S]: 2, [W]: 3 };
  // A walk that comes back to a cell facing the same way goes round for ever.
  const been = new Uint8Array(size);
  let at = from, face = startFace, cost = 1;
  walked[at] = 1;
  for (let steps = 0; at !== target && steps < 4 * size; steps++) {
    if (been[at] & face) return Infinity;
    been[at] |= face;
    for (const d of [turn[face], face, away[face], OPP[face]]) {
      if (!(maze.cells[at] & d)) continue;
      const b = nb[at * 4 + side[d]];
      if (b < 0) continue;
      at = b; face = d;
      break;
    }
    if (!walked[at]) { walked[at] = 1; if (!short[at]) cost++; }
  }
  return at === target ? cost : Infinity;
}

// Cells in dead ends of EYE cells or less, as seen from the junction.
function shortDeadEnds(maze: Grid, keep: (i: number) => boolean): Uint8Array {
  const size = maze.cols * maze.rows;
  const short = new Uint8Array(size);
  for (let i = 0; i < size; i++) {
    if (keep(i) || degree(maze, i) !== 1) continue;
    const run = [i];
    let prev = -1, at = i;
    while (run.length <= EYE) {
      let next = -1;
      for (const d of DIRS) {
        if (!(maze.cells[at] & d)) continue;
        const c = neighbour(maze, at, d);
        if (c >= 0 && c !== prev) { next = c; break; }
      }
      if (next < 0 || keep(next)) break;
      if (degree(maze, next) >= 3) { for (const c of run) short[c] = 1; break; }
      prev = at; at = next; run.push(at);
    }
  }
  return short;
}

const RANDOM_RUNS = 3;

export function hardness(maze: Walkable): Hardness {
  return measureHardness(maze, -Infinity)!;
}

// hardness(), but it gives up (null) as soon as the sheet can no longer
// score above `beat`: once one strategy is that cheap, the easiest one is too.
// generate() uses this to drop most candidates after a strategy or two; the
// winner is measured in full. A candidate it drops would have lost anyway, so
// the sheets are exactly the ones a full measure would pick.
function measureHardness(maze: Walkable, beat: number): Hardness | null {
  const { cols, rows } = maze;
  const size = cols * rows;
  const sol = maze.solution;
  const target = goalCell(maze);
  const home = maze.home;
  let least = Infinity;
  const lost = (v: number) => { least = Math.min(least, v); return Math.round(least) <= beat; };
  const zero = () => 0;
  const towardStart = (i: number) => manhattan(maze, i, maze.entrance);
  const atStart = (i: number) => i === maze.entrance;

  // From the home's door back to the entrance (only on sheets with a home).
  // The entrance is an opening in the west edge, and the room itself is no
  // search (the solver sees the door), so these walks start outside it.
  //   backEdge    heading for the west edge, where the entrance is
  //   backRandom  short-sighted, options in random order (as `random`)
  //   doorLeft,   a hand on the left (right) wall, best of four starts
  //   doorRight
  let backEdge: number | undefined, backRandom: number | undefined;
  let doorLeft: number | undefined, doorRight: number | undefined;
  if (home) {
    const room = new Uint8Array(size);
    for (const i of homeCells(maze)) room[i] = 1;
    backEdge = walker(maze, home.door, (i) => i % cols, atStart, Uint8Array.from(room)).cost;
    if (lost(backEdge)) return null;
    backRandom = 0;
    for (let run = 1; run <= RANDOM_RUNS; run++) {
      backRandom += walker(maze, home.door, zero, atStart, Uint8Array.from(room), createRng(run)).cost / RANDOM_RUNS;
    }
    if (lost(backRandom)) return null;
    // The solver may set off in any direction: the best start counts.
    const doorShort = shortDeadEnds(maze, (i) => i === maze.entrance || i === home.door || room[i] === 1);
    doorLeft = Math.min(...DIRS.map((f) => wallWalker(maze, 'left', doorShort, home.door, maze.entrance, f)));
    doorRight = Math.min(...DIRS.map((f) => wallWalker(maze, 'right', doorShort, home.door, maze.entrance, f)));
    if (lost(Math.min(doorLeft, doorRight))) return null;
  }

  // Forwards: from the entrance, heading east (any exit it reaches is the true
  // one), or heading for the home inside the maze.
  const fwdWalked = new Uint8Array(size);
  const towardGoal = home ? (i: number) => manhattan(maze, i, target) : (i: number) => cols - 1 - (i % cols);
  const forward = walker(maze, maze.entrance, towardGoal, (i) => i === target, fwdWalked).cost;
  if (lost(forward)) return null;

  // Backwards: from each exit (or from the home), heading for the entrance. A
  // decoy is rejected only when its pocket is searched out; on average half
  // of them are tried before the true exit.
  const bwdWalked = new Uint8Array(size);
  let decoyWork = 0;
  for (const x of maze.exits) {
    if (x.real || bwdWalked[x.cell]) continue;
    decoyWork += walker(maze, x.cell, towardStart, atStart, bwdWalked).cost;
  }
  const back = walker(maze, target, towardStart, atStart, bwdWalked);
  const backward = back.cost + decoyWork / 2;
  if (lost(backward)) return null;
  const short = shortDeadEnds(maze, (i) => i === maze.entrance || i === target);
  const wallLeft = wallWalker(maze, 'left', short);
  const wallRight = wallWalker(maze, 'right', short);
  if (lost(Math.min(wallLeft, wallRight))) return null;
  let random = 0;
  for (let run = 1; run <= RANDOM_RUNS; run++) {
    random += walker(maze, maze.entrance, zero, (i) => i === target, new Uint8Array(size), createRng(run)).cost / RANDOM_RUNS;
  }
  if (lost(random)) return null;
  const by: Partial<Record<Strategy, number>> = { forward, backward, wallLeft, wallRight, random };
  if (home) { by.backEdge = backEdge; by.backRandom = backRandom; by.doorLeft = doorLeft; by.doorRight = doorRight; }
  const easiest = (Object.keys(by) as Strategy[]).reduce((a, k) => (by[k]! < by[a]! ? k : a));

  // Real decisions on the route: a junction where the eye cannot dismiss a
  // side option.
  const onSol = new Uint8Array(size);
  for (const i of sol) onSol[i] = 1;
  let choices = 0;
  const never = () => false;
  for (let k = 0; k < sol.length - 1; k++) {
    const a = sol[k];
    for (const d of DIRS) {
      if (!(maze.cells[a] & d)) continue;
      const b = neighbour(maze, a, d);
      if (b < 0 || onSol[b]) continue;
      if (glance(maze, a, b, onSol, zero, never)) { choices++; break; }
    }
  }

  // Never in play: cells neither walker ever enters.
  let idle = 0;
  for (let i = 0; i < size; i++) if (!fwdWalked[i] && !bwdWalked[i] && !onSol[i]) idle++;

  return {
    forward: Math.round(forward),
    backward: Math.round(backward),
    wallLeft,
    wallRight,
    random: Math.round(random),
    // Only on sheets with a home, so the sheets with exits keep their stats.
    ...(home ? { backEdge: Math.round(backEdge!), backRandom: Math.round(backRandom!), doorLeft: doorLeft!, doorRight: doorRight! } : {}),
    hardness: Math.round(by[easiest]!),
    easiest,
    choices,
    decoyWork,
    idle: Math.round((idle / size) * 1000) / 1000
  };
}

// Candidates are ranked by hardness; the errands to the items add a little,
// as every step in and out of a side passage is work the route does not count.
export function score(maze: Walkable, h: Hardness = hardness(maze)): number {
  return h.hardness + detourWork(maze);
}

function detourWork(maze: Walkable): number {
  return 0.25 * (maze.tour ? maze.tour.length - maze.solution.length : 0);
}

// ---------------------------------------------------------------- checking

export function verify(maze: Walkable): string[] {
  const problems: string[] = [];
  const reach = bfs(maze, maze.entrance);
  if (!(maze.cells[maze.entrance] & W)) problems.push('entrance is closed');
  if (maze.home) {
    // Exactly one goal: the home, with one door, no exits, and out of reach
    // for a hand on either wall.
    if (maze.exits.length) problems.push('a sheet with a home has no exits');
    const room = new Set(homeCells(maze));
    if (!room.has(maze.home.cell)) problems.push('the goal is not in the home');
    if (reach.dist[maze.home.cell] < 0) problems.push('the home is unreachable');
    let doors = 0;
    for (const a of room) {
      for (const d of DIRS) {
        const b = neighbour(maze, a, d);
        if ((maze.cells[a] & d) && (b < 0 || !room.has(b))) doors++;
      }
    }
    if (doors !== 1) problems.push(`the home has ${doors} doors`);
    for (let i = 0; i < maze.cols * maze.rows; i++) {
      if ((maze.cells[i] & E) && i % maze.cols === maze.cols - 1) problems.push('an exit on the east edge');
    }
    if (Number.isFinite(wallWalker(maze, 'left')) || Number.isFinite(wallWalker(maze, 'right'))) problems.push('a hand on the wall reaches the home');
  } else {
    maze.exits.forEach((x) => {
      if (!(maze.cells[x.cell] & E)) problems.push(`exit ${x.letter} is closed`);
      if (x.real && reach.dist[x.cell] < 0) problems.push(`true exit ${x.letter} is unreachable`);
      if (!x.real && reach.dist[x.cell] >= 0) problems.push(`decoy exit ${x.letter} is reachable`);
    });
    if (maze.exits.filter((x) => x.real).length !== 1) problems.push('not exactly one true exit');
  }
  const sol = maze.solution;
  if (!sol || sol[0] !== maze.entrance) problems.push('route does not start at the entrance');
  else {
    if (sol[sol.length - 1] !== goalCell(maze)) problems.push('route does not end at the goal');
    for (let k = 1; k < sol.length; k++) {
      if (!isOpen(maze, sol[k - 1], sol[k])) { problems.push(`route crosses a wall at step ${k}`); break; }
    }
    const shortest = reach.dist[goalCell(maze)] + 1;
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
function sideBranches(maze: Grid & { solution: number[] }): { depth: Int32Array; branch: Int32Array } {
  const size = maze.cols * maze.rows;
  const depth = new Int32Array(size).fill(-1);
  const branch = new Int32Array(size).fill(-1);
  const queue: number[] = [];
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

function manhattan(maze: Grid, a: number, b: number): number {
  return Math.abs(Math.floor(a / maze.cols) - Math.floor(b / maze.cols)) + Math.abs((a % maze.cols) - (b % maze.cols));
}

function placeItems(maze: Candidate, level: Level, rng: Rng): { clues: Item[]; decoys: Item[] } {
  const sol = maze.solution;
  const size = maze.cols * maze.rows;
  const n = level.clues;
  const mode = level.clueMode || 'route';
  const { depth, branch } = sideBranches(maze);
  const reach = bfs(maze, maze.entrance);
  const ends: number[] = [];
  for (let i = 0; i < size; i++) {
    if (reach.dist[i] > 0 && depth[i] > 0 && degree(maze, i) === 1) ends.push(i);
  }
  // Deepest first; ties broken by the seed.
  const jitter = new Map(ends.map((i) => [i, rng.next()]));
  ends.sort((a, b) => (depth[b] - depth[a]) || (jitter.get(a)! - jitter.get(b)!));
  const minGap = Math.max(3, Math.round((maze.cols + maze.rows) / 8));

  const clues: Item[] = [];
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
    const used = new Set<number>();
    const base = level.detourDepth || 3;
    const tiers: [number, number][] = [[base, 2 * base], [base, Infinity]];
    for (let want = base - 1; want >= 1; want--) tiers.push([want, Infinity]);
    const aim = 1.5 * base;
    const byAim = ends.slice().sort((a, b) => (Math.abs(depth[a] - aim) - Math.abs(depth[b] - aim)) || (jitter.get(a)! - jitter.get(b)!));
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
    const attach = (cell: number) => { let a = cell; while (depth[a] > 0) { for (const d of DIRS) { const b = neighbour(maze, a, d); if (b >= 0 && (maze.cells[a] & d) && depth[b] === depth[a] - 1) { a = b; break; } } } return along.get(a)!; };
    clues.sort((x, y) => attach(x.cell) - attach(y.cell)).forEach((c, k) => { c.slot = k; });
  }

  const clueBranches = new Set(clues.map((c) => branch[c.cell]));
  const decoys: Item[] = [];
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
export function itemTour(maze: Candidate, clues: Item[] = maze.clues!): number[] {
  const target = goalCell(maze);
  if (!clues.length) return maze.solution.slice();
  const stops = [maze.entrance, ...clues.map((c) => c.cell)];
  const trees = stops.map((s) => bfs(maze, s));
  const dist = (a: number, b: number) => trees[a].dist[b < stops.length ? stops[b] : target];
  const idx = clues.map((_, k) => k + 1);
  let best: number[] | null = null, bestLen = Infinity;
  const permute = (rest: number[], order: number[]) => {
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
  for (const k of [...best!, stops.length]) {
    const to = k < stops.length ? stops[k] : target;
    const seg = pathTo(trees[at].parent, stops[at], to)!;
    walk.push(...seg.slice(1));
    at = k;
  }
  return walk;
}

// Places the items and measures the walk with them.
function withItems(maze: Candidate, level: Level, rng: Rng): Candidate {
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
// exits is a number, or a list of counts the candidates take turns trying.
export function exitChoices(level: Level): number[] {
  return Array.isArray(level.exits) ? level.exits : [level.exits as number];
}

export function generate(level: Level, seed: number): Maze {
  const rng = createRng(seed >>> 0);
  const inside = level.goal === 'inside';
  const counts = inside ? [0] : exitChoices(level);
  let best: Candidate | null = null, bestScore = -Infinity, bestH: Hardness | null = null;
  // Rarely every candidate fails a check; then keep drawing (deterministic,
  // the same seed always gives the same sheet).
  for (let k = 0; k < level.candidates || (!best && k < 8 * level.candidates); k++) {
    const crng = rng.fork();
    const maze = inside ? buildInside(level, crng) : buildCandidate(level, crng, counts[k % counts.length]);
    if (!maze || verify(maze).length) continue;
    if (level.braid > 0) {
      braid(maze, level, crng);
      if (verify(maze).length) continue;
    }
    if (checkPockets(maze, level).length) continue;
    withItems(maze, level, crng);
    if (verifyItems(maze, level).length) continue;
    // Only a candidate that can still beat the best so far is measured in full.
    const h = measureHardness(maze, bestScore - detourWork(maze));
    if (!h) continue;
    const s = score(maze, h);
    if (s > bestScore) { best = maze; bestScore = s; bestH = h; }
  }
  if (!best) throw new Error('maze: no valid candidate for this level');
  const { depth, early, late, ...stats } = measure(best);
  return {
    ...best,
    seed: seed >>> 0,
    score: bestScore,
    stats: { ...stats, ...bestH! }
  } as Maze;
}

// Checks the items against the level's mode.
export function verifyItems(maze: Candidate, level: Level): string[] {
  const problems: string[] = [];
  const onSol = new Set(maze.solution);
  const reach = bfs(maze, maze.entrance);
  const mode = level.clueMode || 'route';
  for (const c of maze.clues!) {
    if (reach.dist[c.cell] < 0) problems.push(`item ${c.slot} is unreachable`);
    if (mode === 'route' && !onSol.has(c.cell)) problems.push(`item ${c.slot} is off the route`);
    if (mode === 'detour' && onSol.has(c.cell)) problems.push(`item ${c.slot} is on the route`);
  }
  const { branch } = sideBranches(maze);
  const clueBranches = new Set(maze.clues!.map((c) => branch[c.cell]));
  for (const d of maze.decoys!) {
    if (onSol.has(d.cell)) problems.push('decoy item on the route');
    if (clueBranches.has(branch[d.cell])) problems.push('decoy item shares a passage with an item');
  }
  return problems;
}

export function cellRC(maze: Grid, i: number): { r: number; c: number } {
  return { r: Math.floor(i / maze.cols), c: i % maze.cols };
}
