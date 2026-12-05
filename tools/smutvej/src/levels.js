// The five Smutvej levels. Each one is a recipe for engine.generate().
//
// cols, rows    grid size; the printed cell shrinks as the grid grows, so the
//               hardest level still has cells wide enough for a pencil line
// exits         openings on the right edge; one is true, the rest are sealed
// newest        Growing Tree dial: 1 = depth-first (one long winding corridor
//               with few, long branches); lower = more, shorter branches and
//               more decisions per step
// twist         chance to turn instead of running straight
// braid         share of dead ends turned into loops (beats wall-following)
// candidates    mazes generated per sheet; the best-scoring one is kept
// clues         items to collect on the way
// clueMode      'route': the items lie on the true route, as a help
//               'detour': each item lies at the end of its own side passage,
//               off the route, so collecting it means going in and out again
// detourDepth   how far off the route a detour item lies, at least (cells)
// decoyItems    look-alike items at other deep dead ends, never in a passage
//               that holds a real item

export const LEVELS = [
  {
    key: 'let', name: 'Let', age: '4 til 5 år',
    cols: 10, rows: 7, exits: 2,
    newest: 1.0, twist: 0.3, braid: 0,
    candidates: 12, clues: 2, clueMode: 'route', decoyItems: 0
  },
  {
    key: 'mellem', name: 'Mellem', age: '5 til 6 år',
    cols: 16, rows: 11, exits: 3,
    newest: 0.85, twist: 0.45, braid: 0,
    candidates: 16, clues: 3, clueMode: 'route', decoyItems: 1
  },
  {
    key: 'svaer', name: 'Svær', age: '6 til 8 år',
    cols: 24, rows: 16, exits: 4,
    newest: 0.6, twist: 0.55, braid: 0,
    candidates: 24, clues: 3, clueMode: 'detour', detourDepth: 4, decoyItems: 2
  },
  {
    key: 'meget-svaer', name: 'Meget svær', age: '8 til 10 år',
    cols: 34, rows: 23, exits: 5,
    newest: 0.5, twist: 0.6, braid: 0,
    candidates: 32, clues: 4, clueMode: 'detour', detourDepth: 6, decoyItems: 3
  },
  {
    key: 'ekspert', name: 'Ekspert', age: '10 år og op',
    cols: 48, rows: 32, exits: 6,
    newest: 0.45, twist: 0.65, braid: 0.1,
    candidates: 40, clues: 4, clueMode: 'detour', detourDepth: 8, decoyItems: 4
  }
];

export function levelByKey(key) {
  return LEVELS.find((l) => l.key === key) || LEVELS[2];
}

// A sheet code carries the level as well as the maze: the top 3 of its 30
// bits are the level, the other 27 the seed. Six characters rebuild a sheet.
const LEVEL_SHIFT = 2 ** 27;

export function seedFor(level, random) {
  return LEVELS.indexOf(level) * LEVEL_SHIFT + (random % LEVEL_SHIFT);
}

export function levelForSeed(seed) {
  return LEVELS[Math.floor(seed / LEVEL_SHIFT)] || null;
}
