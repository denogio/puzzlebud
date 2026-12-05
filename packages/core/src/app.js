// The browser side every PuzzleBud tool shares: the controls in the rail, the
// URL state, drawing the sheet on screen, print, PDF and PNG. A tool hands
// startTool() its definition and writes nothing of this itself.
//
// The page comes from packages/core/ui/page.html (see scripts/page.mjs); the
// ids below are the ones it has.
//
// definition:
//   name          'Smutvej'
//   code          a sheetCode() from code.js; its tool key names the files
//   levels        the tool's levels: { key, name, age, ... }
//   defaultLevel  the level key a fresh page starts on
//   levelSize     (level) -> the small figure on a level's row, optional
//   defaults      start values for the code's other fields: { animalKey: 'fox', clues: true }
//   options       the rail's own settings, each a field of the code:
//                   { key, type: 'select', label, choices: [{ value, label }] }
//                   { key, type: 'check', label, tone: 'found' }   (in "På arket")
//   generate      (sheet) -> puzzle, where sheet = { level, ...fields, seed }
//   draw          (ctx, width, height, { print, sheet, puzzle, code, pal, showSolution, app })
//                 -> the layout, kept as app.layout for pointer mapping
//   stats         the figures under the sheet: [{ label, value: (puzzle, sheet) -> n, lead, hideZero }]
//   intro         (app) -> the status line for a fresh sheet
//   actions       extra buttons beside "Vis løsning": [{ id, label, onClick(app) }]
//   setup         (app) -> called once; wire play on app.canvas here
//   reset         (app) -> called for every new sheet; clear play state here
//   onOption      (key, app) -> called after one of the options changed

import { randomSeed } from './rng.js';
import { hashFor, parseHash } from './url.js';
import { PRINT_PX, PRINT_DPI, A4_MM } from './sheet.js';
import { pngWithDpi } from './png.js';
import { pdfFromJpeg, jpegDataUrlToBytes, A4_LANDSCAPE_PT } from './pdf.js';

// The sheet's colours and faces, read from the design tokens.
export function palette() {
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

// A canvas does not ask for web fonts itself: load the faces the sheet uses
// by name and wait, so the first drawing, the print and the PDF use them.
export async function fontsReady(pal) {
  if (!document.fonts) return;
  try {
    await Promise.all([
      document.fonts.load(`700 40px ${pal.display}`),
      document.fonts.load(`400 20px ${pal.body}`),
      document.fonts.load(`600 20px ${pal.body}`)
    ]);
    await document.fonts.ready;
  } catch { /* a face that will not load: the fallback draws the sheet */ }
}

export function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function startTool(def) {
  const $ = (id) => document.getElementById(id);
  const el = {
    canvas: $('sheet'), frame: $('frame'), printSheet: $('printSheet'),
    levels: $('levels'), onSheet: $('onSheet'), facitCheck: $('facitCheck'), facit: $('facitToggle'),
    code: $('code'), controls: $('controls'), status: $('status'), ledger: $('ledger'), tools: $('tools'),
    newBtn: $('newBtn'), solveBtn: $('solveBtn'),
    printBtn: $('printBtn'), pdfBtn: $('pdfBtn'), pngBtn: $('pngBtn')
  };
  const levelByKey = (key) => def.levels.find((l) => l.key === key) || def.levels.find((l) => l.key === def.defaultLevel) || def.levels[0];

  const app = {
    canvas: el.canvas,
    sheet: { level: levelByKey(def.defaultLevel), ...def.defaults, seed: 0 },
    facit: false,
    showSolution: false,
    puzzle: null,
    layout: null,
    pal: null,
    code: () => def.code.encode(app.sheet),
    say: (text) => { el.status.textContent = text; },
    redraw: () => draw(),
    intro: () => { if (def.intro) app.say(def.intro(app)); }
  };
  const optionInputs = new Map();

  // ---------------------------------------------------------------- url state

  function useCode(text) {
    const sheet = def.code.decode(text);
    if (!sheet) return false;
    app.sheet = sheet;
    return true;
  }
  const hashText = () => hashFor({ code: app.code(), facit: app.facit });
  function readHash() {
    const { code, facit } = parseHash(location.hash);
    app.facit = facit;
    return useCode(code);
  }
  const writeHash = () => history.replaceState(null, '', '#' + hashText());

  // ---------------------------------------------------------------- controls

  function buildControls() {
    el.levels.replaceChildren(...def.levels.map((lvl) => {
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
      label.append(input, name, age);
      if (def.levelSize) {
        const size = document.createElement('span');
        size.className = 'level__size';
        size.textContent = def.levelSize(lvl);
        label.append(size);
      }
      return label;
    }));

    for (const opt of def.options || []) {
      const id = `opt-${opt.key}`;
      if (opt.type === 'select') {
        const group = document.createElement('div');
        group.className = 'group';
        const label = document.createElement('label');
        label.className = 'group__label';
        label.htmlFor = id;
        label.textContent = opt.label;
        const select = document.createElement('select');
        select.id = id;
        select.className = 'select';
        select.replaceChildren(...opt.choices.map((ch) => {
          const o = document.createElement('option');
          o.value = ch.value;
          o.textContent = ch.label;
          return o;
        }));
        group.append(label, select);
        el.onSheet.before(group);
        optionInputs.set(opt.key, { opt, input: select });
      } else {
        const label = document.createElement('label');
        label.className = 'check' + (opt.tone ? ` check--${opt.tone}` : '');
        const input = document.createElement('input');
        input.type = 'checkbox';
        input.id = id;
        const span = document.createElement('span');
        span.textContent = opt.label;
        label.append(input, ' ', span);
        el.facitCheck.before(label);
        optionInputs.set(opt.key, { opt, input });
      }
    }

    el.ledger.replaceChildren(...(def.stats || []).map((st) => {
      const cell = document.createElement('div');
      if (st.lead) cell.className = 'ledger__lead';
      const dt = document.createElement('dt');
      dt.textContent = st.label;
      const dd = document.createElement('dd');
      dd.textContent = '0';
      cell.append(dt, dd);
      st.cell = cell;
      st.dd = dd;
      return cell;
    }));
    el.ledger.hidden = !(def.stats || []).length;

    for (const action of def.actions || []) {
      const b = document.createElement('button');
      b.className = 'btn';
      b.type = 'button';
      b.id = action.id;
      b.textContent = action.label;
      b.addEventListener('click', () => action.onClick(app));
      el.status.before(b);
    }
  }

  function syncControls() {
    for (const input of el.levels.querySelectorAll('input')) input.checked = input.value === app.sheet.level.key;
    for (const [key, { opt, input }] of optionInputs) {
      if (opt.type === 'select') input.value = app.sheet[key];
      else input.checked = !!app.sheet[key];
    }
    el.facit.checked = app.facit;
    el.code.value = app.code();
    el.solveBtn.setAttribute('aria-pressed', String(app.showSolution));
    el.solveBtn.textContent = app.showSolution ? 'Skjul løsning' : 'Vis løsning';
  }

  function showStats() {
    for (const st of def.stats || []) {
      const n = st.value(app.puzzle, app.sheet);
      st.dd.textContent = n;
      if (st.hideZero) st.cell.hidden = n === 0;
    }
  }

  // ---------------------------------------------------------------- making a sheet

  function build() {
    app.puzzle = def.generate(app.sheet);
    app.showSolution = false;
    if (def.reset) def.reset(app);
    syncControls();
    showStats();
    writeHash();
    app.intro();
    draw();
  }

  function newSheet() {
    app.sheet = { ...app.sheet, seed: randomSeed() % def.code.seeds };
    build();
  }

  // ---------------------------------------------------------------- drawing

  function drawOpts(print) {
    return { print, sheet: app.sheet, puzzle: app.puzzle, code: app.code(), pal: app.pal, showSolution: print ? app.facit : app.showSolution, app };
  }

  function draw() {
    if (!app.puzzle) return;
    const rect = el.frame.getBoundingClientRect();
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.round(w * A4_MM.h / A4_MM.w);
    if (el.canvas.width !== w || el.canvas.height !== h) { el.canvas.width = w; el.canvas.height = h; }
    app.layout = def.draw(el.canvas.getContext('2d'), w, h, drawOpts(false));
  }

  // The printed sheet at 300 dpi: the worksheet, or the facit when asked for.
  function printCanvas(target = document.createElement('canvas')) {
    target.width = PRINT_PX.w;
    target.height = PRINT_PX.h;
    def.draw(target.getContext('2d'), PRINT_PX.w, PRINT_PX.h, drawOpts(true));
    return target;
  }

  // ---------------------------------------------------------------- export

  const fileName = (ext) => `${def.code.label(app.sheet, app.facit ? '-facit' : '')}.${ext}`;

  function exportPdf() {
    if (!app.puzzle) return;
    const c = printCanvas();
    const jpeg = jpegDataUrlToBytes(c.toDataURL('image/jpeg', 0.92));
    const title = `${def.name} ${app.sheet.level.name} ${app.code()}`;
    download(new Blob(pdfFromJpeg(jpeg, c.width, c.height, A4_LANDSCAPE_PT, title), { type: 'application/pdf' }), fileName('pdf'));
    app.say('PDF hentet. A4 liggende, klar til print.');
  }

  function exportPng() {
    if (!app.puzzle) return;
    printCanvas().toBlob(async (blob) => {
      const png = pngWithDpi(new Uint8Array(await blob.arrayBuffer()), PRINT_DPI);
      download(new Blob([png], { type: 'image/png' }), fileName('png'));
      app.say('Billedet er hentet i 300 dpi.');
    }, 'image/png');
  }

  // ---------------------------------------------------------------- wiring

  function wire() {
    el.levels.addEventListener('change', (e) => {
      app.sheet = { ...app.sheet, level: levelByKey(e.target.value) };
      newSheet();
    });
    for (const [key, { opt, input }] of optionInputs) {
      input.addEventListener('change', () => {
        app.sheet = { ...app.sheet, [key]: opt.type === 'select' ? input.value : input.checked };
        writeHash();
        syncControls();
        showStats();
        if (def.onOption) def.onOption(key, app);
        draw();
      });
    }
    el.facit.addEventListener('change', () => { app.facit = el.facit.checked; writeHash(); });
    el.controls.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!useCode(el.code.value)) {
        el.code.setAttribute('aria-invalid', 'true');
        app.say('Den kode kender jeg ikke. Den har seks tegn og står nederst på arket.');
        return;
      }
      el.code.removeAttribute('aria-invalid');
      build();
      app.say(`Ark ${app.code()} er hentet.`);
    });
    el.code.addEventListener('input', () => el.code.removeAttribute('aria-invalid'));

    el.newBtn.addEventListener('click', newSheet);
    el.solveBtn.addEventListener('click', () => {
      app.showSolution = !app.showSolution;
      syncControls();
      draw();
    });

    el.printBtn.addEventListener('click', () => {
      if (!app.puzzle) return;
      printCanvas(el.printSheet);
      window.print();
    });
    window.addEventListener('beforeprint', () => { if (app.puzzle) printCanvas(el.printSheet); });
    el.pdfBtn.addEventListener('click', exportPdf);
    el.pngBtn.addEventListener('click', exportPng);

    new ResizeObserver(() => draw()).observe(el.frame);
    window.addEventListener('hashchange', () => {
      if (location.hash.slice(1) === hashText()) return;
      if (readHash()) build(); else syncControls();
    });
  }

  async function start() {
    buildControls();
    const fromLink = readHash();
    app.pal = palette();
    wire();
    if (def.setup) def.setup(app);
    // The sheet is drawn only once its faces are in, so screen, print and
    // PDF all use them.
    await fontsReady(app.pal);
    if (fromLink) build(); else newSheet();
  }

  start();
  return app;
}
