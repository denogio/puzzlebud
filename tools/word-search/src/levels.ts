// The word search levels. Each one is a recipe for engine.generate(). The key
// is a neutral English id (file names, tests); what a level is called is in
// locales/*.json under "level.<key>". Levels have names only, no ages.
//
// cols, rows    grid size. The printed cell shrinks as the grid grows; the
//               largest grid still has letters at least 5 mm high on A4
//               (see test/sheet.test.ts)
// dirs          the ways a word may run, read from its first letter:
//               E (left to right), S (down), SE and NE (slanting, still left
//               to right), and the backward ones W, N, NW, SW
// reading       which sentence tells the child the directions (sheet.dirs.*)
// words         how many words the sheet asks for
// minLen,
// maxLen        word lengths taken from the theme's list
// overlap       how often a word is laid across another one, sharing a letter
//               (0 never, 1 whenever it can). Crossing words hide each other
// decoys        partial words: the first letters of a real word, laid
//               somewhere else in one of the level's directions. Each one is a
//               false start that reads right for a while
// mimic         share of the filler letters drawn from the sheet's own words
//               instead of the whole alphabet, so the filler looks like the
//               words and first letters turn up everywhere
// candidates    sheets made per code; the one with the most search work is kept

export type LevelKey = 'easy' | 'medium' | 'hard' | 'very-hard' | 'expert';
export type DirKey = 'E' | 'S' | 'SE' | 'NE' | 'W' | 'N' | 'NW' | 'SW';
export type Reading = 'straight' | 'slanting' | 'all';

export interface Level {
  key: LevelKey;
  cols: number;
  rows: number;
  dirs: DirKey[];
  reading: Reading;
  words: number;
  minLen: number;
  maxLen: number;
  overlap: number;
  decoys: number;
  mimic: number;
  candidates: number;
}

const STRAIGHT: DirKey[] = ['E', 'S'];
const SLANTING: DirKey[] = ['E', 'S', 'SE', 'NE'];
const ALL: DirKey[] = ['E', 'S', 'SE', 'NE', 'W', 'N', 'NW', 'SW'];

export const LEVELS: Level[] = [
  { key: 'easy', cols: 8, rows: 8, dirs: STRAIGHT, reading: 'straight', words: 6, minLen: 3, maxLen: 5, overlap: 0, decoys: 0, mimic: 0, candidates: 4 },
  { key: 'medium', cols: 10, rows: 10, dirs: STRAIGHT, reading: 'straight', words: 8, minLen: 3, maxLen: 7, overlap: 0.2, decoys: 3, mimic: 0.3, candidates: 8 },
  { key: 'hard', cols: 12, rows: 12, dirs: SLANTING, reading: 'slanting', words: 10, minLen: 3, maxLen: 9, overlap: 0.4, decoys: 6, mimic: 0.5, candidates: 12 },
  { key: 'very-hard', cols: 14, rows: 14, dirs: ALL, reading: 'all', words: 12, minLen: 3, maxLen: 11, overlap: 0.5, decoys: 10, mimic: 0.7, candidates: 10 },
  { key: 'expert', cols: 16, rows: 16, dirs: ALL, reading: 'all', words: 17, minLen: 4, maxLen: 12, overlap: 0.7, decoys: 16, mimic: 0.85, candidates: 24 }
];

export function levelByKey(key: string): Level | undefined {
  return LEVELS.find((l) => l.key === key);
}
