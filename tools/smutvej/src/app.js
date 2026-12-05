// Smutvej in the browser: controls, play, print and export.

import { generate, neighbour, shortestPath, isOpen } from './engine.js';
import { LEVELS, levelByKey, seedFor, levelForSeed } from './levels.js';
import { ANIMALS, ANIMAL_KEYS } from './themes.js';
import { drawSheet, sheetItems, PRINT_PX } from './sheet.js';
import { seedToCode, codeToSeed, randomSeed } from '../../../packages/core/src/rng.js';
import { pdfFromJpeg, jpegDataUrlToBytes, A4_LANDSCAPE_PT } from '../../../packages/core/src/pdf.js';

const $ = (id) => document.getElementById(id);
const el = {
  sheet: $('sheet'), frame: $('frame'), printSheet: $('printSheet'),
  levels: $('levels'), animal: $('animal'), clues: $('cluesToggle'), facit: $('facitToggle'),
  code: $('code'), controls: $('controls'), status: $('status'),
  newBtn: $('newBtn'), solveBtn: $('solveBtn'), resetBtn: $('resetBtn'),
  printBtn: $('printBtn'), pdfBtn: $('pdfBtn'), pngBtn: $('pngBtn'),
  stat: { route: $('statRoute'), decisions: $('statDecisions'), branch: $('statBranch'), exits: $('statExits'), loops: $('statLoops') }
};

const state = {
  level: levelByKey('svaer'),
  animalKey: 'fox',
  seed: 0,
  clues: true,
  facit: false,
  showSolution: false,
  maze: null,
  player: [],
  solved: false,
  layout: null,
  dragging: false
};

// ---------------------------------------------------------------- palette

function palette() {
  const css = getComputedStyle(document.documentElement);
  const v = (name) => css.getPropertyValue(name).trim();
  return {
    sheet: v('--color-paper-3'),
    ink: v('--color-ink'),
    muted: v('--color-muted'),
    start: v('--color-accent'),
    route: v('--color-accent'),
    solution: v('--color-accent-2-deep'),
    found: v('--color-accent-3'),
    display: v('--font-display'),
    body: v('--font-body')
  };
}
let pal = null;

// ---------------------------------------------------------------- url state

function readHash() {
  const p = new URLSearchParams(location.hash.slice(1));
  if (p.has('dyr') && ANIMALS[p.get('dyr')]) state.animalKey = p.get('dyr');
  if (p.has('spor')) state.clues = p.get('spor') === '1';
  if (p.has('facit')) state.facit = p.get('facit') === '1';
  const seed = codeToSeed(p.get('ark') || '');
  const lvl = seed === null ? null : levelForSeed(seed);
  if (lvl) { state.level = lvl; state.seed = seed; return true; }
  if (p.has('niveau')) state.level = levelByKey(p.get('niveau'));
  return false;
}

function writeHash() {
  const p = new URLSearchParams({
    ark: seedToCode(state.seed),
    dyr: state.animalKey,
    spor: state.clues ? '1' : '0',
    facit: state.facit ? '1' : '0'
  });
  history.replaceState(null, '', '#' + p.toString());
}

// ---------------------------------------------------------------- controls

function buildControls() {
  el.levels.replaceChildren(...LEVELS.map((lvl) => {
    const label = document.createElement('label');
    label.className = 'level';
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = 'level';
    input.value = lvl.key;
    input.className = 'level__input';
    const name = document.createElement('span');
    name.className = 'level__name';
    name.textContent = lvl.name;
    const age = document.createElement('span');
    age.className = 'level__age';
    age.textContent = lvl.age;
    const size = document.createElement('span');
    size.className = 'level__size';
    size.textContent = `${lvl.cols} × ${lvl.rows}`;
    label.append(input, name, age, size);
    return label;
  }));
  el.animal.replaceChildren(...ANIMAL_KEYS.map((key) => {
    const o = document.createElement('option');
    o.value = key;
    o.textContent = `${ANIMALS[key].parent} leder efter ${ANIMALS[key].childName}`;
    return o;
  }));
}

function syncControls() {
  for (const input of el.levels.querySelectorAll('input')) input.checked = input.value === state.level.key;
  el.animal.value = state.animalKey;
  el.clues.checked = state.clues;
  el.facit.checked = state.facit;
  el.code.value = seedToCode(state.seed);
  el.solveBtn.setAttribute('aria-pressed', String(state.showSolution));
  el.solveBtn.textContent = state.showSolution ? 'Skjul løsning' : 'Vis løsning';
}

function showStats() {
  const s = state.maze.stats;
  el.stat.route.textContent = state.clues && state.maze.clues.length ? s.tour : s.route;
  el.stat.decisions.textContent = s.decisions;
  el.stat.branch.textContent = s.deepestBranch;
  el.stat.exits.textContent = s.exits;
  el.stat.loops.textContent = s.loops;
  document.getElementById('loopsCell').hidden = s.loops === 0;
}

function say(text) { el.status.textContent = text; }

function intro() {
  const a = ANIMALS[state.animalKey];
  say(`Træk en streg fra ${a.parentLower} ind i labyrinten. Piletasterne og WASD virker også.`);
}

// ---------------------------------------------------------------- making a sheet

function build(seed) {
  state.seed = seed;
  state.maze = generate(state.level, seed);
  state.player = [state.maze.entrance];
  state.solved = false;
  state.showSolution = false;
  syncControls();
  showStats();
  writeHash();
  intro();
  draw();
}

function newSheet() { build(seedFor(state.level, randomSeed())); }

// ---------------------------------------------------------------- drawing

function sheetOpts(print) {
  const animal = ANIMALS[state.animalKey];
  const found = new Set();
  if (!print) {
    const walked = new Set(state.player);
    for (const it of sheetItems(animal, state.maze).clues) if (walked.has(it.cell)) found.add(it.cell);
  }
  return {
    maze: state.maze, animal, animalKey: state.animalKey, level: state.level, pal,
    print, showClues: state.clues,
    showSolution: print ? state.facit : state.showSolution,
    player: print ? [] : state.player,
    found, solved: !print && state.solved
  };
}

function draw() {
  if (!state.maze) return;
  const rect = el.frame.getBoundingClientRect();
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  const w = Math.max(1, Math.round(rect.width * dpr));
  const h = Math.round(w * 210 / 297);
  if (el.sheet.width !== w || el.sheet.height !== h) { el.sheet.width = w; el.sheet.height = h; }
  state.layout = drawSheet(el.sheet.getContext('2d'), w, h, sheetOpts(false));
}

function printCanvas(target = document.createElement('canvas')) {
  target.width = PRINT_PX.w;
  target.height = PRINT_PX.h;
  drawSheet(target.getContext('2d'), PRINT_PX.w, PRINT_PX.h, sheetOpts(true));
  return target;
}

// ---------------------------------------------------------------- play

function cellAt(clientX, clientY) {
  const L = state.layout;
  if (!L) return -1;
  const rect = el.sheet.getBoundingClientRect();
  const x = (clientX - rect.left) * (el.sheet.width / rect.width);
  const y = (clientY - rect.top) * (el.sheet.height / rect.height);
  const c = Math.floor((x - L.mazeX) / L.cell);
  const r = Math.floor((y - L.mazeY) / L.cell);
  if (c < 0 || r < 0 || c >= state.maze.cols || r >= state.maze.rows) return -1;
  return r * state.maze.cols + c;
}

function stepTo(target) {
  if (target < 0 || state.solved) return;
  const path = state.player;
  const head = path[path.length - 1];
  if (head === target) return;

  // Walking back over your own line rubs it out.
  for (let i = path.length - 2; i >= Math.max(0, path.length - 6); i--) {
    if (path[i] === target) { path.length = i + 1; return after(); }
  }
  if (isOpen(state.maze, head, target)) { path.push(target); return after(); }

  // A fast drag can skip cells; fill short gaps along open corridors.
  const m = state.maze;
  const dist = Math.abs((head % m.cols) - (target % m.cols)) + Math.abs(Math.floor(head / m.cols) - Math.floor(target / m.cols));
  if (dist <= 4) {
    const mini = shortestPath(m, head, target);
    if (mini && mini.length <= 5) {
      for (const step of mini.slice(1)) {
        if (path.length >= 2 && path[path.length - 2] === step) path.pop();
        else path.push(step);
      }
      after();
    }
  }
}

function after() {
  const m = state.maze;
  const animal = ANIMALS[state.animalKey];
  const head = state.player[state.player.length - 1];
  const exit = m.exits[m.trueExit];
  if (head === exit.cell) {
    state.solved = true;
    const spot = animal.spots[m.trueExit % animal.spots.length];
    const walked = new Set(state.player);
    const items = sheetItems(animal, m).clues;
    const got = items.filter((it) => walked.has(it.cell)).length;
    const tail = state.clues && items.length ? ` Du samlede ${got} af ${items.length} ting.` : '';
    say(`Fundet! ${animal.childName} gemte sig ved ${exit.letter}, ${spot.name.toLowerCase()}.${tail}`);
  }
  draw();
}

function onKey(e) {
  if (state.solved) return;
  const map = { ArrowUp: 1, w: 1, W: 1, ArrowRight: 2, d: 2, D: 2, ArrowDown: 4, s: 4, S: 4, ArrowLeft: 8, a: 8, A: 8 };
  const d = map[e.key];
  if (!d) return;
  e.preventDefault();
  const head = state.player[state.player.length - 1];
  const next = neighbour(state.maze, head, d);
  if (next >= 0) stepTo(next);
}

// ---------------------------------------------------------------- export

function fileName(ext) {
  return `smutvej-${state.level.key}-${seedToCode(state.seed)}${state.facit ? '-facit' : ''}.${ext}`;
}

function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function exportPdf() {
  const c = printCanvas();
  const jpeg = jpegDataUrlToBytes(c.toDataURL('image/jpeg', 0.92));
  const title = `Smutvej ${state.level.name} ${seedToCode(state.seed)}`;
  download(new Blob(pdfFromJpeg(jpeg, c.width, c.height, A4_LANDSCAPE_PT, title), { type: 'application/pdf' }), fileName('pdf'));
  say('PDF hentet. A4 liggende, klar til print.');
}

function exportPng() {
  printCanvas().toBlob((blob) => {
    download(blob, fileName('png'));
    say('Billedet er hentet i 300 dpi.');
  }, 'image/png');
}

// ---------------------------------------------------------------- wiring

function wire() {
  el.levels.addEventListener('change', (e) => {
    state.level = levelByKey(e.target.value);
    newSheet();
  });
  el.animal.addEventListener('change', () => {
    state.animalKey = el.animal.value;
    writeHash();
    if (!state.solved) intro();
    draw();
  });
  el.clues.addEventListener('change', () => { state.clues = el.clues.checked; writeHash(); showStats(); draw(); });
  el.facit.addEventListener('change', () => { state.facit = el.facit.checked; writeHash(); });
  el.controls.addEventListener('submit', (e) => {
    e.preventDefault();
    const seed = codeToSeed(el.code.value);
    const lvl = seed === null ? null : levelForSeed(seed);
    if (!lvl) {
      el.code.setAttribute('aria-invalid', 'true');
      say('Den kode kender jeg ikke. Den har seks tegn og står nederst på arket.');
      return;
    }
    el.code.removeAttribute('aria-invalid');
    state.level = lvl;
    build(seed);
    say(`Ark ${seedToCode(seed)} er hentet.`);
  });
  el.code.addEventListener('input', () => el.code.removeAttribute('aria-invalid'));

  el.newBtn.addEventListener('click', newSheet);
  el.solveBtn.addEventListener('click', () => {
    state.showSolution = !state.showSolution;
    syncControls();
    draw();
  });
  el.resetBtn.addEventListener('click', () => {
    state.player = [state.maze.entrance];
    state.solved = false;
    intro();
    draw();
  });

  el.printBtn.addEventListener('click', () => { printCanvas(el.printSheet); window.print(); });
  window.addEventListener('beforeprint', () => printCanvas(el.printSheet));
  el.pdfBtn.addEventListener('click', exportPdf);
  el.pngBtn.addEventListener('click', exportPng);

  el.sheet.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    el.sheet.focus({ preventScroll: true });
    state.dragging = true;
    try { el.sheet.setPointerCapture(e.pointerId); } catch { /* older browsers */ }
    stepTo(cellAt(e.clientX, e.clientY));
  });
  el.sheet.addEventListener('pointermove', (e) => {
    if (state.dragging) stepTo(cellAt(e.clientX, e.clientY));
  });
  const stop = () => { state.dragging = false; };
  el.sheet.addEventListener('pointerup', stop);
  el.sheet.addEventListener('pointercancel', stop);
  el.sheet.addEventListener('keydown', onKey);

  new ResizeObserver(() => draw()).observe(el.frame);
  window.addEventListener('hashchange', () => {
    if (location.hash.slice(1) === new URLSearchParams({ ark: seedToCode(state.seed), dyr: state.animalKey, spor: state.clues ? '1' : '0', facit: state.facit ? '1' : '0' }).toString()) return;
    if (readHash()) build(state.seed); else syncControls();
  });
}

async function start() {
  buildControls();
  const fromLink = readHash();
  pal = palette();
  wire();
  if (fromLink) build(state.seed); else newSheet();
  // Draw again once the faces have arrived, so the sheet's type is right.
  // A canvas does not ask for web fonts itself, so request them by name.
  if (document.fonts) {
    try {
      await Promise.all([
        document.fonts.load(`700 40px ${pal.display}`),
        document.fonts.load(`400 20px ${pal.body}`),
        document.fonts.load(`600 20px ${pal.body}`)
      ]);
    } catch { /* offline: the fallback faces draw the sheet */ }
    draw();
  }
}

start();
