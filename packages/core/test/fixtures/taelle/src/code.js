// The sheet code: the level in 2 bits, the seed in the other 28.
import { sheetCode } from '../../../../src/code.js';
import { LEVELS } from './levels.js';

export const CODE = sheetCode({ tool: 'taelle', fields: [{ key: 'level', values: LEVELS, bits: 2 }], seedBits: 28 });
