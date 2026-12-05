// The sheet code: the level in 2 bits, the seed in the other 28.
import { sheetCode } from '../../../../src/code.ts';
import { LEVELS } from './levels.ts';
import type { Level } from './levels.ts';

export interface CountingSheet { level: Level; seed: number }

export const CODE = sheetCode<CountingSheet>({ tool: 'counting', fields: [{ key: 'level', values: LEVELS, bits: 2 }], seedBits: 28 });
