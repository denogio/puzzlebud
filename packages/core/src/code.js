// Sheet codes: six characters at the foot of a sheet that rebuild it exactly,
// the worksheet and its facit. A code is one 30-bit number in Crockford
// base32 (see rng.js). Each tool says what the bits mean, read from the top:
// its fields (the level first, then whatever else changes the sheet), and
// the seed in the bits that are left.
//
// The tool itself is not in the six characters: it is the page the code is
// typed into (/smutvej/), and it is named in file names and links through
// `label()`. That keeps codes short enough to read aloud.
//
//   const CODE = sheetCode({
//     tool: 'smutvej',
//     fields: [
//       { key: 'level', values: LEVELS, bits: 3 },
//       { key: 'animalKey', values: ANIMAL_KEYS, bits: 4 },
//       { key: 'clues', flag: true }
//     ],
//     seedBits: 22
//   });
//   CODE.encode({ level, animalKey, clues, seed }) -> '8P7DS0'
//   CODE.decode('8p7-ds0') -> { level, animalKey, clues, seed } or null

import { seedToCode, codeToSeed, SEED_BITS } from './rng.js';

export function sheetCode({ tool, fields, seedBits }) {
  if (typeof tool !== 'string' || !/^[a-z][a-z0-9-]*$/.test(tool)) throw new Error('sheetCode: tool must be a lowercase key');
  if (!fields.length || fields[0].key !== 'level') throw new Error('sheetCode: the first field is the level');
  const parts = fields.map((f) => {
    const bits = f.flag ? 1 : f.bits;
    if (!Number.isInteger(bits) || bits < 1) throw new Error(`sheetCode: ${f.key} needs bits`);
    if (!f.flag && (!Array.isArray(f.values) || f.values.length > 2 ** bits)) throw new Error(`sheetCode: ${f.key} has more values than ${bits} bits hold`);
    return { ...f, bits, size: 2 ** bits };
  });
  const used = parts.reduce((n, p) => n + p.bits, 0) + seedBits;
  if (!Number.isInteger(seedBits) || seedBits < 1 || used > SEED_BITS) throw new Error(`sheetCode: ${used} bits do not fit in a ${SEED_BITS}-bit code`);
  const seeds = 2 ** seedBits;

  function encode(sheet) {
    let n = 0;
    for (const p of parts) {
      const v = p.flag ? (sheet[p.key] ? 1 : 0) : p.values.indexOf(sheet[p.key]);
      if (v < 0) throw new Error(`${tool}: no such ${p.key}`);
      n = n * p.size + v;
    }
    const seed = sheet.seed;
    if (!Number.isInteger(seed) || seed < 0 || seed >= seeds) throw new Error(`${tool}: seed out of range`);
    return seedToCode(n * seeds + seed);
  }

  // Lowercase, spaces, a dash, O for 0 and I or L for 1 are forgiven.
  function decode(text) {
    if (typeof text !== 'string' || text.replace(/[\s-]/g, '').length !== 6) return null;
    const n = codeToSeed(text);
    if (n === null) return null;
    const out = {};
    let rest = Math.floor(n / seeds);
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      const v = rest % p.size;
      rest = Math.floor(rest / p.size);
      if (p.flag) out[p.key] = v === 1;
      else if (v >= p.values.length) return null;
      else out[p.key] = p.values[v];
    }
    if (rest !== 0) return null;
    const sheet = {};
    for (const p of parts) sheet[p.key] = out[p.key];
    sheet.seed = n % seeds;
    return sheet;
  }

  // 'smutvej-svaer-8P7DS0', for file names and titles.
  function label(sheet, suffix = '') {
    return `${tool}-${sheet.level.key}-${encode(sheet)}${suffix}`;
  }

  return { tool, seeds, encode, decode, label };
}
