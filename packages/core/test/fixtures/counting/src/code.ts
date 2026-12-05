// The sheet code: the level in 2 bits, the seed in the other 28.
import { sheetCode } from '../../../../src/code.ts';
import { LEVELS } from './levels.ts';

export const CODE = sheetCode({ tool: 'counting', fields: [{ key: 'level', values: LEVELS, bits: 2 }], seedBits: 28 });
