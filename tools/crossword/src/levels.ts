// The crossword levels. Each one is a recipe for engine.generate(). The key
// is a neutral English id (file names, tests); what a level is called is in
// locales/*.json under "level.<key>". Levels have names only, no ages.
//
// clues       what the child reads to find a word:
//               'picture'  a drawing (only words in PICTURED, see pictures.ts)
//               'text'     a short sentence; clueLevels says which ones
// clueLevels  the clue difficulties allowed (1 plain, 2 a little thought,
//             3 a small riddle), from the word lists (words.<id>.level)
// words       how many words the sheet has
// minLen,
// maxLen      word lengths taken from the list
// maxCols,
// maxRows     the largest grid the words may spread over. The printed cell
//             shrinks as the grid grows (test/sheet.test.ts holds the floor)
// given       share of the words whose first letter is printed in the grid
//             (0 none, 1 all), to start the child off
// candidates  sheets made per code; the one with the most solving work is
//             kept (see engine.solveWork)

export type LevelKey = 'easy' | 'medium' | 'hard' | 'very-hard' | 'expert';
export type ClueKind = 'picture' | 'text';

export interface Level {
  key: LevelKey;
  clues: ClueKind;
  clueLevels: number[];
  words: number;
  minLen: number;
  maxLen: number;
  maxCols: number;
  maxRows: number;
  given: number;
  candidates: number;
}

export const LEVELS: Level[] = [
  { key: 'easy', clues: 'picture', clueLevels: [1], words: 4, minLen: 3, maxLen: 4, maxCols: 8, maxRows: 7, given: 1, candidates: 16 },
  { key: 'medium', clues: 'picture', clueLevels: [1], words: 6, minLen: 3, maxLen: 5, maxCols: 10, maxRows: 9, given: 0.34, candidates: 16 },
  { key: 'hard', clues: 'text', clueLevels: [1], words: 7, minLen: 3, maxLen: 6, maxCols: 11, maxRows: 10, given: 0, candidates: 16 },
  { key: 'very-hard', clues: 'text', clueLevels: [1, 2], words: 9, minLen: 3, maxLen: 8, maxCols: 13, maxRows: 12, given: 0, candidates: 16 },
  { key: 'expert', clues: 'text', clueLevels: [2, 3], words: 11, minLen: 4, maxLen: 10, maxCols: 14, maxRows: 13, given: 0, candidates: 16 }
];

export function levelByKey(key: string): Level | undefined {
  return LEVELS.find((l) => l.key === key);
}
