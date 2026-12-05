// Smutvej in the browser. The page, the rail, the URL, print and export come
// from packages/core; this file says what a Smutvej sheet is and how a child
// plays it on screen: drawing a line through the maze.

import { startTool } from '../../../packages/core/src/app.ts';
import { generate, neighbour, shortestPath, isOpen, goalCell } from './engine.ts';
import { LEVELS } from './levels.ts';
import { CODE } from './code.ts';
import { ANIMALS, ANIMAL_KEYS } from './themes.ts';
import { drawSheet, sheetItems, homeSpot } from './sheet.ts';

// What the child has drawn on screen.
const play = { player: [], solved: false, dragging: false };

function intro(app) {
  return `Træk en streg fra ${ANIMALS[app.sheet.animalKey].parentLower} ind i labyrinten. Piletasterne og WASD virker også.`;
}

function draw(ctx, w, h, { print, sheet, puzzle, code, pal, showSolution }) {
  const animal = ANIMALS[sheet.animalKey];
  const found = new Set();
  if (!print) {
    const walked = new Set(play.player);
    for (const it of sheetItems(animal, puzzle).clues) if (walked.has(it.cell)) found.add(it.cell);
  }
  return drawSheet(ctx, w, h, {
    maze: puzzle, animal, animalKey: sheet.animalKey, level: sheet.level, code, pal,
    print, showClues: sheet.clues, showSolution,
    player: print ? [] : play.player,
    found, solved: !print && play.solved
  });
}

// ---------------------------------------------------------------- play

function cellAt(app, clientX, clientY) {
  const L = app.layout;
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

function stepTo(app, target) {
  if (target < 0 || play.solved) return;
  const path = play.player;
  const head = path[path.length - 1];
  if (head === target) return;

  // Walking back over your own line rubs it out.
  for (let i = path.length - 2; i >= Math.max(0, path.length - 6); i--) {
    if (path[i] === target) { path.length = i + 1; return after(app); }
  }
  const m = app.puzzle;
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

function after(app) {
  const m = app.puzzle;
  const animal = ANIMALS[app.sheet.animalKey];
  const head = play.player[play.player.length - 1];
  if (head === goalCell(m)) {
    play.solved = true;
    const walked = new Set(play.player);
    const items = sheetItems(animal, m).clues;
    const got = items.filter((it) => walked.has(it.cell)).length;
    const tail = app.sheet.clues && items.length ? ` Du samlede ${got} af ${items.length} ting.` : '';
    if (m.home) {
      app.say(`Fundet! ${animal.childName} gemte sig ved ${homeSpot(animal).name.toLowerCase()}.${tail}`);
    } else {
      const spot = animal.spots[m.trueExit % animal.spots.length];
      app.say(`Fundet! ${animal.childName} gemte sig ved ${m.exits[m.trueExit].letter}, ${spot.name.toLowerCase()}.${tail}`);
    }
  }
  app.redraw();
}

function onKey(app, e) {
  if (play.solved || !app.puzzle) return;
  const map = { ArrowUp: 1, w: 1, W: 1, ArrowRight: 2, d: 2, D: 2, ArrowDown: 4, s: 4, S: 4, ArrowLeft: 8, a: 8, A: 8 };
  const d = map[e.key];
  if (!d) return;
  e.preventDefault();
  const head = play.player[play.player.length - 1];
  const next = neighbour(app.puzzle, head, d);
  if (next >= 0) stepTo(app, next);
}

function reset(app) {
  play.player = [app.puzzle.entrance];
  play.solved = false;
}

function setup(app) {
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

startTool({
  name: 'Smutvej',
  code: CODE,
  levels: LEVELS,
  defaultLevel: 'svaer',
  levelSize: (lvl) => `${lvl.cols} × ${lvl.rows}`,
  defaults: { animalKey: 'fox', clues: true },
  options: [
    {
      key: 'animalKey', type: 'select', label: 'Historie',
      choices: ANIMAL_KEYS.map((key) => ({ value: key, label: `${ANIMALS[key].parent} leder efter ${ANIMALS[key].childName}` }))
    },
    { key: 'clues', type: 'check', label: 'Ting at samle på vejen', tone: 'found' }
  ],
  generate: (sheet) => generate(sheet.level, sheet.seed),
  draw,
  stats: [
    { label: 'Felter på vejen', lead: true, value: (m, s) => (s.clues && m.clues.length ? m.stats.tour : m.stats.route) },
    { label: 'Valg undervejs', value: (m) => m.stats.decisions },
    { label: 'Længste blindgyde', value: (m) => m.stats.deepestBranch },
    { label: 'Udgange', value: (m) => m.stats.exits, hideZero: true },
    { label: 'Løkker', value: (m) => m.stats.loops, hideZero: true }
  ],
  intro,
  actions: [{
    id: 'resetBtn', label: 'Visk ud',
    onClick(app) { reset(app); app.intro(); app.redraw(); }
  }],
  setup,
  reset,
  onOption(key, app) { if (key === 'animalKey' && !play.solved) app.intro(); }
});
