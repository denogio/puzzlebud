// The six maze levels. Each one is a recipe for engine.generate(). The
// ladder was moved one step up in December 2026 (docs/DECISIONS.md, nr. 12):
// Let is the old Mellem, Mellem the old Svær and so on, and Mester is a new,
// larger recipe. The old ladder is kept in test/fixtures/old-levels.json. The key
// is a neutral English id (file names, tests); what a level is called on
// screen and on the sheet is in locales/*.json under "level.<key>". Levels
// have names only, no ages: a ten-year-old who loves mazes and an adult who
// does not are both welcome anywhere.
//
// cols, rows    grid size; the printed cell shrinks as the grid grows, so the
//               hardest level still has cells wide enough for a pencil line
//               (at least 4.0 mm on A4, see test/engine.test.js)
// goal          'edge' (default): the goal is an exit on the right edge.
//               'inside': the goal is the animal's home, a room of home x home
//               cells with one door near the middle; no exits, and the walls
//               around it are cut loose from the outer wall, so a hand on the
//               wall never gets there
// exits         openings on the right edge; one is true, the rest are sealed.
//               'edge' levels only.
//               A list means: candidates try each count, and the hardness
//               measure picks (every decoy eats room that could have carried
//               long false trails, so more exits is not automatically harder)
// newest        Growing Tree dial: 1 = depth-first (long winding corridors,
//               long false trails); lower = more, shorter branches, which the
//               eye dismisses at a glance
// twist         chance to turn instead of running straight
// braid         share of dead ends turned into loops, the short ones first
//               (removes the dead ends a glance rejects; on its own it does
//               not stop a hand on the wall, the goal 'inside' does that)
// pocket        minimum size of every decoy pocket, the part behind a false
//               exit: cells, and forks (cells with three or more ways). A
//               candidate with a smaller pocket is dropped, so checking an
//               exit from behind never pays off at a glance
// candidates    mazes generated per sheet; the hardest one is kept
// clues         items to collect on the way
// clueMode      'route': the items lie on the true route, as a help
//               'detour': each item lies at the end of its own side passage,
//               off the route, so collecting it means going in and out again
// detourDepth   how far off the route a detour item lies, at least (cells)
// decoyItems    look-alike items at other deep dead ends, never in a passage
//               that holds a real item

export type LevelKey = 'easy' | 'medium' | 'hard' | 'very-hard' | 'expert' | 'master';

export interface Level {
  key: LevelKey;
  cols: number;
  rows: number;
  goal?: 'edge' | 'inside';
  home?: number;
  exits?: number | number[];
  newest: number;
  twist: number;
  braid: number;
  pocket?: { cells: number; forks: number };
  candidates: number;
  clues: number;
  clueMode: 'route' | 'detour';
  detourDepth?: number;
  decoyItems: number;
}

export const LEVELS: Level[] = [
  {
    key: 'easy',
    cols: 16, rows: 11, exits: 3,
    newest: 0.85, twist: 0.45, braid: 0,
    pocket: { cells: 10, forks: 1 },
    candidates: 16, clues: 3, clueMode: 'route', decoyItems: 1
  },
  {
    key: 'medium',
    cols: 24, rows: 16, exits: [2, 3, 4],
    newest: 0.75, twist: 0.55, braid: 0.1,
    pocket: { cells: 20, forks: 1 },
    candidates: 24, clues: 3, clueMode: 'detour', detourDepth: 4, decoyItems: 2
  },
  {
    key: 'hard',
    cols: 34, rows: 23, exits: [2, 3, 4],
    newest: 0.85, twist: 0.6, braid: 0.15,
    pocket: { cells: 30, forks: 2 },
    candidates: 30, clues: 4, clueMode: 'detour', detourDepth: 6, decoyItems: 3
  },
  {
    key: 'very-hard', goal: 'inside', home: 4,
    cols: 48, rows: 32,
    newest: 1.0, twist: 0.6, braid: 0.17,
    candidates: 64, clues: 4, clueMode: 'detour', detourDepth: 8, decoyItems: 4
  },
  {
    key: 'expert', goal: 'inside', home: 4,
    cols: 58, rows: 33,
    newest: 1.0, twist: 0.6, braid: 0.15,
    candidates: 96, clues: 4, clueMode: 'detour', detourDepth: 10, decoyItems: 4
  },
  {
    // The largest grid that keeps 4.0 mm cells on A4 (61 x 4.0 mm across).
    key: 'master', goal: 'inside', home: 4,
    cols: 61, rows: 38,
    newest: 1.0, twist: 0.7, braid: 0.15,
    candidates: 128, clues: 4, clueMode: 'detour', detourDepth: 10, decoyItems: 4
  }
];

export function levelByKey(key: string): Level {
  return LEVELS.find((l) => l.key === key) || LEVELS[2];
}
