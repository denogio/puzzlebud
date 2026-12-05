// The maze in the browser. The page, the rail, the URL, the language, print
// and export come from packages/core; this file says what a maze sheet is and
// how a child plays it on screen: drawing a line through the maze. Every word
// it shows comes from t() (tools/maze/locales and packages/core/locales).

import { startTool } from '../../../packages/core/src/app.ts';
import { generate, neighbour, shortestPath, isOpen, goalCell } from './engine.ts';
import { LEVELS } from './levels.ts';
import { CODE } from './code.ts';
import { ANIMAL_KEYS, animalFor } from './themes.ts';
import { drawSheet, sheetItems, homeSpot } from './sheet.ts';
import type { App, DrawOpts } from '../../../packages/core/src/app.ts';
import type { Ctx } from '../../../packages/core/src/sheet.ts';
import type { Maze } from './engine.ts';
import type { MazeSheet } from './code.ts';
import type { MazeLayout } from './sheet.ts';

type MazeApp = App<MazeSheet, Maze>;

// What the child has drawn on screen.
const play = { player: [] as number[], solved: false, dragging: false };

function intro(app: MazeApp): string {
  return app.t('play.intro', { parent: animalFor(app.sheet.animalKey, app.t).parentLower });
}

function draw(ctx: Ctx, w: number, h: number, { print, sheet, puzzle, code, pal, showSolution, t, lang }: DrawOpts<MazeSheet, Maze>): MazeLayout | undefined {
  const animal = animalFor(sheet.animalKey, t);
  const found = new Set<number>();
  if (!print) {
    const walked = new Set(play.player);
    for (const it of sheetItems(animal, puzzle).clues) if (walked.has(it.cell)) found.add(it.cell);
  }
  return drawSheet(ctx, w, h, {
    maze: puzzle, animal, animalKey: sheet.animalKey, level: sheet.level, code, pal, t, lang,
    // Print, PDF and PNG are black on white; the screen keeps the colours.
    print, mono: print, showClues: sheet.clues, showSolution,
    player: print ? [] : play.player,
    found, solved: !print && play.solved
  });
}

// ---------------------------------------------------------------- play

function cellAt(app: MazeApp, clientX: number, clientY: number): number {
  const L = app.layout as MazeLayout | null;
  const m = app.puzzle;
  if (!L || !m) return -1;
  const rect = app.canvas.getBoundingClientRect();
  const x = (clientX - rect.left) * (app.canvas.width / rect.width);
  const y = (clientY - rect.top) * (app.canvas.height / rect.height);
  const c = Math.floor((x - L.mazeX) / L.cell);
  const r = Math.floor((y - L.mazeY) / L.cell);
  if (c < 0 || r < 0 || c >= m.cols || r >= m.rows) return -1;
  return r * m.cols + c;
}

function stepTo(app: MazeApp, target: number): void {
  const m = app.puzzle;
  if (target < 0 || play.solved || !m) return;
  const path = play.player;
  const head = path[path.length - 1]!;
  if (head === target) return;

  // Walking back over your own line rubs it out.
  for (let i = path.length - 2; i >= Math.max(0, path.length - 6); i--) {
    if (path[i] === target) { path.length = i + 1; return after(app); }
  }
  if (isOpen(m, head, target)) { path.push(target); return after(app); }

  // A fast drag can skip cells; fill short gaps along open corridors.
  const dist = Math.abs((head % m.cols) - (target % m.cols)) + Math.abs(Math.floor(head / m.cols) - Math.floor(target / m.cols));
  if (dist <= 4) {
    const mini = shortestPath(m, head, target);
    if (mini && mini.length <= 5) {
      for (const step of mini.slice(1)) {
        if (path.length >= 2 && path[path.length - 2] === step) path.pop();
        else path.push(step);
      }
      after(app);
    }
  }
}

function after(app: MazeApp): void {
  const m = app.puzzle!;
  const t = app.t;
  const low = (text: string) => text.toLocaleLowerCase(app.lang);
  const animal = animalFor(app.sheet.animalKey, t);
  const head = play.player[play.player.length - 1];
  if (head === goalCell(m)) {
    play.solved = true;
    const walked = new Set(play.player);
    const items = sheetItems(animal, m).clues;
    const got = items.filter((it) => walked.has(it.cell)).length;
    const tail = app.sheet.clues && items.length ? ' ' + t('play.collected', { got, count: items.length }) : '';
    const child = animal.childName;
    if (m.home) {
      app.say(t('play.foundHome', { child, spot: low(homeSpot(animal).name) }) + tail);
    } else {
      const spot = animal.spots[m.trueExit % animal.spots.length]!;
      app.say(t('play.foundExit', { child, letter: m.exits[m.trueExit]!.letter, spot: low(spot.name) }) + tail);
    }
  }
  app.redraw();
}

const KEYS: Record<string, number> = { ArrowUp: 1, w: 1, W: 1, ArrowRight: 2, d: 2, D: 2, ArrowDown: 4, s: 4, S: 4, ArrowLeft: 8, a: 8, A: 8 };

function onKey(app: MazeApp, e: KeyboardEvent): void {
  if (play.solved || !app.puzzle) return;
  const d = KEYS[e.key];
  if (!d) return;
  e.preventDefault();
  const head = play.player[play.player.length - 1]!;
  const next = neighbour(app.puzzle, head, d);
  if (next >= 0) stepTo(app, next);
}

function reset(app: MazeApp): void {
  play.player = [app.puzzle!.entrance];
  play.solved = false;
}

function setup(app: MazeApp): void {
  const canvas = app.canvas;
  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    canvas.focus({ preventScroll: true });
    play.dragging = true;
    try { canvas.setPointerCapture(e.pointerId); } catch { /* older browsers */ }
    stepTo(app, cellAt(app, e.clientX, e.clientY));
  });
  canvas.addEventListener('pointermove', (e) => {
    if (play.dragging) stepTo(app, cellAt(app, e.clientX, e.clientY));
  });
  const stop = () => { play.dragging = false; };
  canvas.addEventListener('pointerup', stop);
  canvas.addEventListener('pointercancel', stop);
  canvas.addEventListener('keydown', (e) => onKey(app, e));
}

// ---------------------------------------------------------------- the tool

startTool<MazeSheet, Maze>({
  code: CODE,
  levels: LEVELS,
  defaultLevel: 'hard',
  levelSize: (lvl) => `${lvl.cols} × ${lvl.rows}`,
  defaults: { animalKey: 'fox', clues: true },
  options: [
    {
      key: 'animalKey', type: 'select', label: 'option.story',
      choices: (t) => ANIMAL_KEYS.map((key) => {
        const a = animalFor(key, t);
        return { value: key, label: t('option.storyChoice', { parent: a.parent, child: a.childName }) };
      })
    },
    { key: 'clues', type: 'check', label: 'option.items', tone: 'found' }
  ],
  generate: (sheet) => generate(sheet.level, sheet.seed),
  draw,
  stats: [
    { label: 'stat.route', lead: true, value: (m, s) => (s.clues && m.clues.length ? m.stats.tour : m.stats.route) },
    { label: 'stat.decisions', value: (m) => m.stats.decisions },
    { label: 'stat.deadEnd', value: (m) => m.stats.deepestBranch },
    { label: 'stat.exits', value: (m) => m.stats.exits, hideZero: true },
    { label: 'stat.loops', value: (m) => m.stats.loops, hideZero: true }
  ],
  intro,
  actions: [{
    id: 'resetBtn', label: 'action.erase',
    onClick(app) { reset(app); app.intro(); app.redraw(); }
  }],
  setup,
  reset,
  onOption(key, app) { if (key === 'animalKey' && !play.solved) app.intro(); },
  // A new language keeps the sheet and the child's line; only the words change.
  onLang(app) { if (!play.solved) app.intro(); }
});
