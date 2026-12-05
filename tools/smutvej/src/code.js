// The sheet code: six characters at the foot of the sheet that rebuild it
// exactly, the worksheet and its facit. It is one 30-bit number in Crockford
// base32 (see packages/core/src/rng.js), read from the top:
//
//   3 bits   level, 0 Let to 4 Ekspert
//   4 bits   story, the animal's place in ANIMAL_KEYS (new stories go last)
//   1 bit    items to collect on the sheet
//  22 bits   the maze seed
//
// Whether a print shows the facit is not in the code: a worksheet and its
// facit carry the same code, so the adult can print one from the other.

import { LEVELS } from './levels.js';
import { ANIMAL_KEYS } from './themes.js';
import { seedToCode, codeToSeed } from '../../../packages/core/src/rng.js';

export const MAZE_SEEDS = 2 ** 22;

export function encodeSheet({ level, animalKey, clues, seed }) {
  const l = LEVELS.indexOf(level);
  const a = ANIMAL_KEYS.indexOf(animalKey);
  if (l < 0 || a < 0 || a > 15 || !Number.isInteger(seed) || seed < 0 || seed >= MAZE_SEEDS) {
    throw new Error('encodeSheet: no such sheet');
  }
  return seedToCode(((l * 16 + a) * 2 + (clues ? 1 : 0)) * MAZE_SEEDS + seed);
}

// Returns { level, animalKey, clues, seed }, or null for a code that names no
// sheet. Lowercase, spaces, a dash, O for 0 and I or L for 1 are forgiven.
export function decodeSheet(code) {
  if (typeof code !== 'string' || code.replace(/[\s-]/g, '').length !== 6) return null;
  const n = codeToSeed(code);
  if (n === null) return null;
  const seed = n % MAZE_SEEDS;
  const rest = Math.floor(n / MAZE_SEEDS);
  const level = LEVELS[Math.floor(rest / 32)];
  const animalKey = ANIMAL_KEYS[Math.floor(rest / 2) % 16];
  if (!level || !animalKey) return null;
  return { level, animalKey, clues: rest % 2 === 1, seed };
}
