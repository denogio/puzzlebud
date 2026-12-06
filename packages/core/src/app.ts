// The browser side every PuzzleBud tool shares: the controls in the rail, the
// language, the URL state, drawing the sheet on screen, print, PDF and PNG. A
// tool hands startTool() its definition and writes nothing of this itself.
//
// The page comes from packages/core/ui/page.html (see scripts/page.ts); the
// ids below are the ones it has. Every text is a key into the locales the
// page carries (packages/core/locales and the tool's locales), looked up with
// app.t(key, params); a level's name is "level.<key>".

import { randomSeed } from './rng.ts';
import { hashFor, parseHash } from './url.ts';
import { PRINT_PX, PRINT_DPI, A4_MM } from './sheet.ts';
import { pngWithDpi } from './png.ts';
import { pdfFromJpeg, jpegDataUrlToBytes, A4_LANDSCAPE_PT } from './pdf.ts';
import { translator, pickLang, formatNumber, FALLBACK_LANG } from './i18n.ts';
import type { Palette, Ctx } from './sheet.ts';
import type { SheetBase, SheetCode } from './code.ts';
import type { Locales, Translate } from './i18n.ts';

/** What a tool draws with: the same for the screen and the printer. */
export interface DrawOpts<S extends SheetBase, P> {
  print: boolean;
  sheet: S;
  puzzle: P;
  code: string;
  pal: Palette;
  showSolution: boolean;
  t: Translate;
  lang: string;
  app: App<S, P>;
}

export type Option<S> =
  | { key: keyof S & string; type: 'select'; label: string; choices: (t: Translate) => { value: string; label: string }[] }
  | { key: keyof S & string; type: 'check'; label: string; tone?: string };

export interface Stat<S, P> {
  /** a message key */
  label: string;
  value: (puzzle: P, sheet: S) => number;
  lead?: boolean;
  hideZero?: boolean;
}

export interface Action<S extends SheetBase, P> {
  id: string;
  /** a message key */
  label: string;
  onClick: (app: App<S, P>) => void;
}

/**
 * definition:
 *   code          a sheetCode() from code.ts; its tool id names the files
 *   levels        the tool's levels: { key, ... }; shown as t('level.<key>')
 *   defaultLevel  the level key a fresh page starts on
 *   levelSize     (level) -> the small figure on a level's row, optional
 *   defaults      start values for the code's other fields: { animalKey: 'fox', clues: true }
 *   options       the rail's own settings, each a field of the code:
 *                   { key, type: 'select', label, choices: (t) => [{ value, label }] }
 *                   { key, type: 'check', label, tone: 'found' }   (in "On the sheet")
 *                 labels are message keys
 *   generate      (sheet) -> puzzle, where sheet = { level, ...fields, seed }
 *   draw          (ctx, width, height, { print, sheet, puzzle, code, pal, showSolution, t, lang, app })
 *                 -> the layout, kept as app.layout for pointer mapping
 *   stats         the figures under the sheet: [{ label, value: (puzzle, sheet) -> n, lead, hideZero }]
 *   intro         (app) -> the status line for a fresh sheet
 *   actions       extra buttons beside "Show solution": [{ id, label, onClick(app) }]
 *   setup         (app) -> called once; wire play on app.canvas here
 *   reset         (app) -> called for every new sheet; clear play state here
 *   onOption      (key, app) -> called after one of the options changed
 */
export interface ToolDef<S extends SheetBase, P, Layout = unknown> {
  code: SheetCode<S>;
  levels: readonly S['level'][];
  defaultLevel: string;
  levelSize?: (level: S['level'], t: Translate) => string;
  defaults: Omit<S, 'level' | 'seed'>;
  options?: Option<S>[];
  generate: (sheet: S) => P;
  draw: (ctx: Ctx, width: number, height: number, opts: DrawOpts<S, P>) => Layout;
  stats?: Stat<S, P>[];
  intro?: (app: App<S, P>) => string;
  actions?: Action<S, P>[];
  setup?: (app: App<S, P>) => void;
  reset?: (app: App<S, P>) => void;
  onOption?: (key: string, app: App<S, P>) => void;
  onLang?: (app: App<S, P>) => void;
}

export interface App<S extends SheetBase, P, Layout = unknown> {
  canvas: HTMLCanvasElement;
  sheet: S;
  facit: boolean;
  showSolution: boolean;
  puzzle: P | null;
  layout: Layout | null;
  pal: Palette | null;
  lang: string;
  t: Translate;
  code: () => string;
  say: (text: string) => void;
  redraw: () => void;
  intro: () => void;
}

// The sheet's colours and faces, read from the design tokens.
export function palette(): Palette {
  const css = getComputedStyle(document.documentElement);
  const v = (name: string) => css.getPropertyValue(name).trim();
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
export async function fontsReady(pal: Palette): Promise<void> {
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

export function download(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/** The texts the page carries (scripts/page.ts puts them in #locales). */
export function readLocales(): Locales {
  const el = document.getElementById('locales');
  return JSON.parse(el?.textContent || '{}') as Locales;
}

export function startTool<S extends SheetBase, P, Layout = unknown>(def: ToolDef<S, P, Layout>): App<S, P, Layout> {
  const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;
  const el = {
    canvas: $<HTMLCanvasElement>('sheet'), frame: $('frame'), printSheet: $<HTMLCanvasElement>('printSheet'),
    levels: $('levels'), onSheet: $('onSheet'), facitCheck: $('facitCheck'), facit: $<HTMLInputElement>('facitToggle'),
    code: $<HTMLInputElement>('code'), controls: $<HTMLFormElement>('controls'), status: $('status'), ledger: $('ledger'), tools: $('tools'),
    newBtn: $('newBtn'), solveBtn: $('solveBtn'), lang: $<HTMLSelectElement>('lang'),
    printBtn: $('printBtn'), pdfBtn: $('pdfBtn'), pngBtn: $('pngBtn')
  };
  const levelByKey = (key: string): S['level'] => def.levels.find((l) => l.key === key) || def.levels.find((l) => l.key === def.defaultLevel) || def.levels[0]!;
  const locales = readLocales();
  const langs = Object.keys(locales);

  const app: App<S, P, Layout> = {
    canvas: el.canvas,
    sheet: { level: levelByKey(def.defaultLevel), ...def.defaults, seed: 0 } as S,
    facit: false,
    showSolution: false,
    puzzle: null,
    layout: null,
    pal: null,
    lang: FALLBACK_LANG,
    t: (key) => key,
    code: () => def.code.encode(app.sheet),
    say: (text) => { el.status.textContent = text; },
    redraw: () => draw(),
    intro: () => { if (def.intro) app.say(def.intro(app)); }
  };
  const optionInputs = new Map<string, { opt: Option<S>; input: HTMLInputElement | HTMLSelectElement; label: HTMLElement }>();
  const levelNames = new Map<string, HTMLElement>();
  const statCells = new Map<Stat<S, P>, { cell: HTMLElement; dt: HTMLElement; dd: HTMLElement }>();
  const actionButtons = new Map<Action<S, P>, HTMLButtonElement>();

  // ---------------------------------------------------------------- language

  function setLang(lang: string) {
    app.lang = langs.includes(lang) ? lang : FALLBACK_LANG;
    app.t = translator(app.lang, locales[app.lang] || {}, locales[FALLBACK_LANG]);
    const t = app.t;
    const name = t('tool.name');
    document.documentElement.lang = app.lang;
    document.title = t('page.title');
    for (const node of document.querySelectorAll<HTMLElement>('[data-i18n]')) node.textContent = t(node.dataset.i18n!, { name });
    for (const node of document.querySelectorAll<HTMLElement>('[data-i18n-aria-label]')) node.setAttribute('aria-label', t(node.dataset.i18nAriaLabel!, { name }));
    for (const node of document.querySelectorAll<HTMLElement>('[data-i18n-content]')) node.setAttribute('content', t(node.dataset.i18nContent!, { name }));
    el.lang.value = app.lang;
    // The links to the other tools keep the language when the address names
    // one: a link that came with ?lang= or #lang=, or a language picked here
    // (the page then writes it into the hash). Otherwise they stay plain, and
    // the next tool picks the browser's language as this one did.
    const named = new URLSearchParams(location.search).has('lang') || !!parseHash(location.hash).lang;
    for (const a of document.querySelectorAll<HTMLAnchorElement>('a[data-nav-href]')) {
      a.setAttribute('href', a.dataset.navHref! + (named ? `?lang=${encodeURIComponent(app.lang)}` : ''));
    }

    for (const [key, span] of levelNames) span.textContent = t(`level.${key}`);
    for (const { opt, input, label } of optionInputs.values()) {
      label.textContent = t(opt.label);
      if (opt.type === 'select') {
        const sel = input as HTMLSelectElement;
        const choices = opt.choices(t);
        for (const [i, ch] of choices.entries()) if (sel.options[i]) sel.options[i]!.textContent = ch.label;
      }
    }
    for (const [st, { dt }] of statCells) dt.textContent = t(st.label);
    for (const [action, b] of actionButtons) b.textContent = t(action.label);
  }

  // ---------------------------------------------------------------- url state

  function useCode(text: string): boolean {
    const sheet = def.code.decode(text);
    if (!sheet) return false;
    app.sheet = sheet;
    return true;
  }
  const hashText = () => hashFor({ code: app.code(), facit: app.facit, lang: app.lang });
  function readHash(): boolean {
    const { code, facit } = parseHash(location.hash);
    app.facit = facit;
    return useCode(code);
  }
  function writeHash() {
    // A ?lang= in the address follows the picker, so a reload keeps it.
    const search = new URLSearchParams(location.search);
    if (search.has('lang')) search.set('lang', app.lang);
    const query = search.toString();
    history.replaceState(null, '', location.pathname + (query ? '?' + query : '') + '#' + hashText());
  }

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
      levelNames.set(lvl.key, name);
      label.append(input, name);
      if (def.levelSize) {
        const size = document.createElement('span');
        size.className = 'level__size';
        size.textContent = def.levelSize(lvl, app.t);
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
        const select = document.createElement('select');
        select.id = id;
        select.className = 'select';
        select.replaceChildren(...opt.choices(app.t).map((ch) => {
          const o = document.createElement('option');
          o.value = ch.value;
          return o;
        }));
        group.append(label, select);
        el.onSheet.before(group);
        optionInputs.set(opt.key, { opt, input: select, label });
      } else {
        const label = document.createElement('label');
        label.className = 'check' + (opt.tone ? ` check--${opt.tone}` : '');
        const input = document.createElement('input');
        input.type = 'checkbox';
        input.id = id;
        const span = document.createElement('span');
        label.append(input, ' ', span);
        el.facitCheck.before(label);
        optionInputs.set(opt.key, { opt, input, label: span });
      }
    }

    el.ledger.replaceChildren(...(def.stats || []).map((st) => {
      const cell = document.createElement('div');
      if (st.lead) cell.className = 'ledger__lead';
      const dt = document.createElement('dt');
      const dd = document.createElement('dd');
      dd.textContent = '0';
      cell.append(dt, dd);
      statCells.set(st, { cell, dt, dd });
      return cell;
    }));
    el.ledger.hidden = !(def.stats || []).length;

    for (const action of def.actions || []) {
      const b = document.createElement('button');
      b.className = 'btn';
      b.type = 'button';
      b.id = action.id;
      b.addEventListener('click', () => action.onClick(app));
      el.status.before(b);
      actionButtons.set(action, b);
    }
  }

  function syncControls() {
    const fields = app.sheet as unknown as Record<string, unknown>;
    for (const input of el.levels.querySelectorAll('input')) input.checked = input.value === app.sheet.level.key;
    for (const [key, { opt, input }] of optionInputs) {
      if (opt.type === 'select') input.value = String(fields[key]);
      else (input as HTMLInputElement).checked = !!fields[key];
    }
    el.facit.checked = app.facit;
    el.code.value = app.code();
    el.solveBtn.setAttribute('aria-pressed', String(app.showSolution));
    el.solveBtn.textContent = app.t(app.showSolution ? 'core.hideSolution' : 'core.showSolution');
  }

  function showStats() {
    if (!app.puzzle) return;
    for (const [st, { cell, dd }] of statCells) {
      const n = st.value(app.puzzle, app.sheet);
      dd.textContent = formatNumber(app.lang, n);
      if (st.hideZero) cell.hidden = n === 0;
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

  function drawOpts(print: boolean): DrawOpts<S, P> {
    return {
      print, sheet: app.sheet, puzzle: app.puzzle as P, code: app.code(), pal: app.pal!,
      showSolution: print ? app.facit : app.showSolution, t: app.t, lang: app.lang, app
    };
  }

  function draw() {
    if (!app.puzzle) return;
    const rect = el.frame.getBoundingClientRect();
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.round(w * A4_MM.h / A4_MM.w);
    if (el.canvas.width !== w || el.canvas.height !== h) { el.canvas.width = w; el.canvas.height = h; }
    app.layout = def.draw(el.canvas.getContext('2d')!, w, h, drawOpts(false));
    schedulePrint();
  }

  // The printed sheet at 300 dpi: the worksheet, or the facit when asked for.
  function printCanvas(target = document.createElement('canvas')): HTMLCanvasElement {
    target.width = PRINT_PX.w;
    target.height = PRINT_PX.h;
    def.draw(target.getContext('2d')!, PRINT_PX.w, PRINT_PX.h, drawOpts(true));
    return target;
  }

  // The sheet the printer gets (#printSheet) is drawn ahead of printing,
  // never inside the print event. Chromium prints a canvas that is drawn
  // during 'beforeprint' at 125/128 of its size (97.7 %), so the sheet missed
  // about 7 mm on the right and 5 mm at the bottom of the page; the same
  // canvas drawn before the print starts fills the page. So the print sheet
  // follows the sheet shortly after every change (what prints depends on the
  // code, the facit choice and the language only), and the Print button
  // draws it, if it is behind, before it calls print().
  let printedFor = '';
  let printTimer = 0;
  const printKey = () => `${app.code()}|${app.facit}|${app.lang}`;
  function preparePrint() {
    clearTimeout(printTimer);
    if (!app.puzzle || printedFor === printKey()) return;
    printCanvas(el.printSheet);
    printedFor = printKey();
  }
  function schedulePrint() {
    clearTimeout(printTimer);
    printTimer = window.setTimeout(preparePrint, 300);
  }

  // ---------------------------------------------------------------- export

  // File names are ids, the same in every language: maze-hard-8P7DS0-solution.pdf
  const fileName = (ext: string) => `${def.code.label(app.sheet, app.facit ? '-solution' : '')}.${ext}`;

  function exportPdf() {
    if (!app.puzzle) return;
    const c = printCanvas();
    const jpeg = jpegDataUrlToBytes(c.toDataURL('image/jpeg', 0.92));
    const title = `${app.t('tool.name')} ${app.t(`level.${app.sheet.level.key}`)} ${app.code()}`;
    download(new Blob(pdfFromJpeg(jpeg, c.width, c.height, A4_LANDSCAPE_PT, title) as BlobPart[], { type: 'application/pdf' }), fileName('pdf'));
    app.say(app.t('core.pdfDone'));
  }

  // toBlob answers later, in a callback: an error there (no blob when the
  // browser runs out of memory for the 300 dpi canvas, a failed read) would
  // be lost, so every way of failing ends in a short message.
  function exportPng() {
    if (!app.puzzle) return;
    const failed = () => app.say(app.t('core.pngFailed'));
    try {
      printCanvas().toBlob(async (blob) => {
        try {
          if (!blob) { failed(); return; }
          const png = pngWithDpi(new Uint8Array(await blob.arrayBuffer()), PRINT_DPI);
          download(new Blob([png as BlobPart], { type: 'image/png' }), fileName('png'));
          app.say(app.t('core.pngDone'));
        } catch {
          failed();
        }
      }, 'image/png');
    } catch {
      failed();
    }
  }

  // ---------------------------------------------------------------- wiring

  function wire() {
    el.levels.addEventListener('change', (e) => {
      app.sheet = { ...app.sheet, level: levelByKey((e.target as HTMLInputElement).value) };
      newSheet();
    });
    for (const [key, { opt, input }] of optionInputs) {
      input.addEventListener('change', () => {
        app.sheet = { ...app.sheet, [key]: opt.type === 'select' ? input.value : (input as HTMLInputElement).checked };
        writeHash();
        syncControls();
        showStats();
        if (def.onOption) def.onOption(key, app);
        draw();
      });
    }
    el.facit.addEventListener('change', () => { app.facit = el.facit.checked; writeHash(); schedulePrint(); });
    el.controls.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!useCode(el.code.value)) {
        el.code.setAttribute('aria-invalid', 'true');
        app.say(app.t('core.codeUnknown'));
        return;
      }
      el.code.removeAttribute('aria-invalid');
      build();
      app.say(app.t('core.codeLoaded', { code: app.code() }));
    });
    el.code.addEventListener('input', () => el.code.removeAttribute('aria-invalid'));
    el.lang.addEventListener('change', () => changeLang(el.lang.value));

    el.newBtn.addEventListener('click', newSheet);
    el.solveBtn.addEventListener('click', () => {
      app.showSolution = !app.showSolution;
      syncControls();
      draw();
    });

    el.printBtn.addEventListener('click', () => {
      if (!app.puzzle) return;
      preparePrint();
      window.print();
    });
    // The browser's own print (Ctrl+P) within the moment after a change: the
    // right sheet still prints, even if Chromium then sets it a little small.
    window.addEventListener('beforeprint', preparePrint);
    el.pdfBtn.addEventListener('click', exportPdf);
    el.pngBtn.addEventListener('click', exportPng);

    new ResizeObserver(() => draw()).observe(el.frame);
    window.addEventListener('hashchange', () => {
      if (location.hash.slice(1) === hashText()) return;
      const { lang } = parseHash(location.hash);
      if (lang && lang !== app.lang && langs.includes(lang)) changeLang(lang);
      if (readHash()) build(); else syncControls();
    });
  }

  // The same sheet in another language: same code, same maze, new words.
  function changeLang(lang: string) {
    setLang(lang);
    syncControls();
    if (app.puzzle) {
      writeHash();
      if (def.onLang) def.onLang(app); else app.intro();
      draw();
    }
  }

  async function start() {
    setLang(pickLang({ search: location.search, hash: location.hash, languages: navigator.languages || [navigator.language], supported: langs }));
    buildControls();
    setLang(app.lang);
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
