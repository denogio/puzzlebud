// The six Smutvej levels. Each one is a recipe for engine.generate(). Levels
// have names only, no ages: a ten-year-old who loves mazes and an adult who
// does not are both welcome anywhere.
//
// cols, rows    grid size; the printed cell shrinks as the grid grows, so the
//               hardest level still has cells wide enough for a pencil line
//               (at least 3.8 mm on A4, see test/engine.test.js)
// exits         openings on the right edge; one is true, the rest are sealed.
//               A list means: candidates try each count, and the hardness
//               measure picks (every decoy eats room that could have carried
//               long false trails, so more exits is not automatically harder)
// newest        Growing Tree dial: 1 = depth-first (long winding corridors,
//               long false trails); lower = more, shorter branches, which the
//               eye dismisses at a glance
// twist         chance to turn instead of running straight
// braid         share of dead ends turned into loops, the short ones first
//               (removes the dead ends a glance rejects; it does not stop a
//               hand on the wall, the entrance and the exit are on the
//               outer wall)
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

export const LEVELS = [
  {
    key: 'let', name: 'Let',
    cols: 10, rows: 7, exits: 2,
    newest: 1.0, twist: 0.3, braid: 0,
    pocket: { cells: 4, forks: 0 },
    candidates: 12, clues: 2, clueMode: 'route', decoyItems: 0
  },
  {
    key: 'mellem', name: 'Mellem',
    cols: 16, rows: 11, exits: 3,
    newest: 0.85, twist: 0.45, braid: 0,
    pocket: { cells: 10, forks: 1 },
    candidates: 16, clues: 3, clueMode: 'route', decoyItems: 1
  },
  {
    key: 'svaer', name: 'Svær',
    cols: 24, rows: 16, exits: [2, 3, 4],
    newest: 0.75, twist: 0.55, braid: 0.1,
    pocket: { cells: 20, forks: 1 },
    candidates: 24, clues: 3, clueMode: 'detour', detourDepth: 4, decoyItems: 2
  },
  {
    key: 'meget-svaer', name: 'Meget svær',
    cols: 34, rows: 23, exits: [2, 3, 4],
    newest: 0.85, twist: 0.6, braid: 0.15,
    pocket: { cells: 30, forks: 2 },
    candidates: 30, clues: 4, clueMode: 'detour', detourDepth: 6, decoyItems: 3
  },
  {
    key: 'ekspert', name: 'Ekspert',
    cols: 48, rows: 32, exits: [2, 3, 4],
    newest: 0.85, twist: 0.6, braid: 0.2,
    pocket: { cells: 45, forks: 3 },
    candidates: 36, clues: 4, clueMode: 'detour', detourDepth: 8, decoyItems: 4
  },
  {
    key: 'mester', name: 'Mester',
    cols: 50, rows: 34, exits: [2, 3, 4],
    newest: 1.0, twist: 0.5, braid: 0.1,
    pocket: { cells: 60, forks: 4 },
    candidates: 64, clues: 4, clueMode: 'detour', detourDepth: 10, decoyItems: 4
  }
];

export function levelByKey(key) {
  return LEVELS.find((l) => l.key === key) || LEVELS[2];
}
