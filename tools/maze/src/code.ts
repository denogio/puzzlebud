// The maze's sheet code, built on the shared codes in packages/core. Six
// characters, 30 bits, read from the top:
//
//   3 bits   level, 0 Easy to 5 Master
//   4 bits   story, the animal's place in ANIMAL_KEYS (new stories go last)
//   1 bit    items to collect on the sheet
//  22 bits   the maze seed
//
// Whether a print shows the facit is not in the code: a worksheet and its
// facit carry the same code, so the adult can print one from the other.
// Neither is the language: it stands beside the code on the sheet and in the
// link, and the same code draws the same maze in every language.

import { LEVELS } from './levels.ts';
import { ANIMAL_KEYS } from './themes.ts';
import { sheetCode } from '../../../packages/core/src/code.ts';
import type { Level } from './levels.ts';
import type { AnimalKey } from './themes.ts';

/** Everything a maze sheet is made from. */
export interface MazeSheet {
  level: Level;
  animalKey: AnimalKey;
  clues: boolean;
  seed: number;
}

export const CODE = sheetCode<MazeSheet>({
  tool: 'maze',
  fields: [
    { key: 'level', values: LEVELS, bits: 3 },
    { key: 'animalKey', values: ANIMAL_KEYS, bits: 4 },
    { key: 'clues', flag: true }
  ],
  seedBits: 22
});

export const MAZE_SEEDS = CODE.seeds;

// { level, animalKey, clues, seed } -> '8P7DS0'
export function encodeSheet(sheet: MazeSheet): string {
  try { return CODE.encode(sheet); } catch { throw new Error('encodeSheet: no such sheet'); }
}

// Returns { level, animalKey, clues, seed }, or null for a code that names no sheet.
export function decodeSheet(code: string): MazeSheet | null {
  return CODE.decode(code);
}
