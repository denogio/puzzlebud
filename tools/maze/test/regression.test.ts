// The maze's sheets must not change by accident. For fixed codes on all six
// levels, the engine's output (maze, items, decoys, facit route) and a
// fingerprint of every canvas call on the printed worksheet and facit are
// compared with a snapshot. The snapshot was last rewritten on purpose when
// Ekspert and Mester moved the goal inside the maze (the home): the codes on
// those two levels give other sheets since then; the codes on Let, Mellem,
// Svær and Meget svær kept their sheets and drawings unchanged.
//
// The snapshot is from before the texts moved into locales (Fase 2b) and is
// kept as it was: the Danish sheets drawn now must give the same fingerprints.
// The one change on purpose is the footer, which now names the language
// ("Ark 040C1S · da"), so that line is read back as "Ark 040C1S" before
// hashing. Everything else, every word and every line, is the old sheet.
//
// The animals were drawn anew (tools/maze/art/animals/*.svg), so `worksheet`
// and `facit` were rewritten on purpose then. `worksheetBare` and `facitBare`
// are the same sheets with every animal reduced to its place and size
// (withoutAnimals below). They were written by the code from before the new
// animals and the new code gives the same: the new drawings changed nothing
// but the animals themselves, not a wall, an item, a word or where the
// animal stands.
//
// The printed sheet then became black on white (docs/DECISIONS.md, nr. 9):
// no colour and no grey area on the worksheet or the facit (mono), the real
// exit told by a heavy frame, the facit route by a row of dots, the items
// drawn as line art. These fingerprints are of that printed sheet.
// All four drawing fingerprints (worksheet, facit and the bare ones) were
// rewritten on purpose then, and nothing else: every engine field below
// (maze, exits, home, route, tour, items, decoys, stats) is the same as
// before, so every code still gives the same maze.
//
// The frame from packages/core then got a lower header and footer, so the
// body has more of the page. All four drawing fingerprints were rewritten on
// purpose for that, and nothing else: every engine field stayed the same.
// After that the start box, the exit cards and the gaps beside the maze were
// made narrower, so the maze is bigger; the four fingerprints were rewritten
// on purpose again, with every engine field the same.
//
// Then the ladder moved one step up (docs/DECISIONS.md, nr. 12): Let is the
// old Mellem, and so on, and Mester is a new, larger recipe. A code keeps its
// level, but the level has another recipe, so every code below gives another
// maze since then, on all six levels. The whole snapshot was rewritten on
// purpose for that.
//
// Only to be rewritten on purpose:  MAZE_SNAPSHOT=1 node --test tools/maze/test/regression.test.ts

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { decodeSheet } from '../src/code.ts';
import { generate } from '../src/engine.ts';
import { animalFor } from '../src/themes.ts';
import { drawSheet, sheetItems, PRINT_PX } from '../src/sheet.ts';
import { recorder, texts, toolTexts } from '../../../packages/core/test/helpers.ts';
import type { Call } from '../../../packages/core/test/helpers.ts';
import type { MazeSheet } from '../src/code.ts';
import type { Maze } from '../src/engine.ts';
import type { Palette } from '../../../packages/core/src/sheet.ts';

const FILE = new URL('./fixtures/regression.json', import.meta.url);
const { t } = await toolTexts(new URL('..', import.meta.url).pathname);

// The snapshot was written when the level keys were Danish; the keys are
// English ids now, the levels themselves did not change.
const OLD_KEY: Record<string, string> = { easy: 'let', medium: 'mellem', hard: 'svaer', 'very-hard': 'meget-svaer', expert: 'ekspert', master: 'mester' };

// Two codes per level, one with items and one without, across the stories.
const CODES = ['040C1S', '1RR3K0', '4WYWKW', '6HPM53', '9NXD5Z', 'BAN4Q6', 'EEVXR2', 'CKKN99', 'K7TEA5', 'H8J5VC', 'M6ZVYR', 'MJJYJ9'];

// The palette the snapshot was drawn with (paper and rule are not read).
// The printed sheet (mono) draws black on white whatever it gets
// (inkOnPaper); only the fonts are read from it there.
const PAL = { paper: '#fff', sheet: '#fff', ink: '#000', muted: '#555', rule: '#999', start: '#00f', route: '#00f', solution: '#f00', found: '#0f0', display: 'serif', body: 'sans-serif' } as Palette;

function draw(s: MazeSheet, maze: Maze, code: string, facit: boolean, lang: string, width?: (text: string) => number): Call[] {
  const { ctx, log } = recorder(width);
  drawSheet(ctx, PRINT_PX.w, PRINT_PX.h, {
    maze, animal: animalFor(s.animalKey, t(lang)), animalKey: s.animalKey, level: s.level, code, pal: PAL, t: t(lang), lang,
    print: true, mono: true, showClues: s.clues, showSolution: facit, player: [], found: new Set(), solved: false
  });
  return log;
}

// The footer as it read before the language stood beside the code.
function oldFooter(log: Call[]): Call[] {
  return log.map((call) => (call[0] === 'fillText' && /^Ark \w{6} · da$/.test(String(call[1])) ? ['fillText', String(call[1]).slice(0, -5), ...call.slice(2)] : call));
}

// Every animal drawn by drawAnimal() starts with save, translate(cx, cy),
// scale(k, k), translate(-50, -50) and ends with the matching restore. Here
// each such drawing becomes one ['animal', cx, cy, k] call: where it stands
// and how big, but not how it looks.
function withoutAnimals(log: Call[]): Call[] {
  const out: Call[] = [];
  for (let i = 0; i < log.length; i++) {
    const [a, b, k, o] = [log[i]!, log[i + 1], log[i + 2], log[i + 3]];
    if (a[0] === 'save' && b?.[0] === 'translate' && k?.[0] === 'scale' && k[1] === k[2] && o?.[0] === 'translate' && o[1] === -50 && o[2] === -50) {
      let depth = 0, j = i;
      for (; j < log.length; j++) {
        if (log[j]![0] === 'save') depth++;
        else if (log[j]![0] === 'restore' && --depth === 0) break;
      }
      out.push(['animal', b[1], b[2], k[1]]);
      i = j;
    } else out.push(a);
  }
  return out;
}

function hash(log: Call[]): string {
  return createHash('sha256').update(JSON.stringify(log)).digest('hex');
}

function fingerprint(s: MazeSheet, maze: Maze, code: string, facit: boolean): string {
  return hash(oldFooter(draw(s, maze, code, facit, 'da')));
}

// The same sheet with every animal reduced to its place and size.
function bareFingerprint(s: MazeSheet, maze: Maze, code: string, facit: boolean): string {
  return hash(withoutAnimals(oldFooter(draw(s, maze, code, facit, 'da'))));
}

interface Snapshot { code: string; level: string; animal: string; withItems: boolean; worksheet: string; facit: string; worksheetBare: string; facitBare: string; [key: string]: unknown }

function snapshot(code: string): Snapshot {
  const s = decodeSheet(code)!;
  const m = generate(s.level, s.seed);
  return {
    code, level: OLD_KEY[s.level.key]!, animal: s.animalKey, withItems: s.clues, seed: s.seed,
    cols: m.cols, rows: m.rows,
    cells: Array.from(m.cells, (v) => v.toString(16)).join(''),
    entrance: m.entrance, exits: m.exits, trueExit: m.trueExit,
    home: m.home,
    // Through JSON, so a strategy that never arrives (Infinity) reads as null both ways.
    solution: m.solution, tour: m.tour, clues: m.clues, decoys: m.decoys, stats: JSON.parse(JSON.stringify(m.stats)),
    items: sheetItems(animalFor(s.animalKey, t('da')), m),
    worksheet: fingerprint(s, m, code, false),
    facit: fingerprint(s, m, code, true),
    worksheetBare: bareFingerprint(s, m, code, false),
    facitBare: bareFingerprint(s, m, code, true)
  };
}

if (process.env.MAZE_SNAPSHOT === '1') {
  writeFileSync(FILE, JSON.stringify(CODES.map(snapshot), null, 1) + '\n');
}
const SAVED = JSON.parse(readFileSync(FILE, 'utf8')) as Snapshot[];

test('the fixed codes cover all six levels, with and without items', () => {
  assert.equal(new Set(SAVED.map((x) => x.level)).size, 6);
  assert.equal(new Set(SAVED.map((x) => x.withItems)).size, 2);
  assert.deepEqual(SAVED.map((x) => x.code), CODES);
});

for (const saved of SAVED) {
  test(`${saved.code} (${saved.level}, ${saved.animal}): same maze, items, decoys, facit route and Danish drawing`, () => {
    const now = snapshot(saved.code);
    for (const key of ['level', 'animal', 'withItems', 'seed', 'cols', 'rows', 'cells', 'entrance', 'exits', 'trueExit', 'home', 'solution', 'tour', 'clues', 'decoys', 'stats', 'items']) {
      assert.deepEqual(now[key], saved[key], key);
    }
    assert.equal(now.worksheetBare, saved.worksheetBare, 'the printed worksheet, every animal only as place and size');
    assert.equal(now.facitBare, saved.facitBare, 'the printed facit, every animal only as place and size');
    assert.equal(now.worksheet, saved.worksheet, 'the printed worksheet');
    assert.equal(now.facit, saved.facit, 'the printed facit');
  });
}

// With every text the same width, a sheet in English is the Danish sheet
// call for call: only the words differ. So the language never moves a wall,
// an item, an exit or the facit route.
test('the language changes the words on a sheet and nothing else', () => {
  const same = () => 400;
  const words = (log: Call[]) => log.map((call) => (call[0] === 'fillText' ? ['fillText', '…', ...call.slice(2)] : call));
  for (const code of CODES) {
    const s = decodeSheet(code)!;
    const m = generate(s.level, s.seed);
    for (const facit of [false, true]) {
      const da = draw(s, m, code, facit, 'da', same), en = draw(s, m, code, facit, 'en', same);
      assert.deepEqual(words(en), words(da), `${code} ${facit ? 'facit' : 'worksheet'}`);
      assert.notDeepEqual(texts(en), texts(da));
      assert.ok(texts(en).includes(`Sheet ${code} · en`));
      assert.ok(texts(da).includes(`Ark ${code} · da`));
    }
  }
});
