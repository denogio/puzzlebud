// Seeded randomness shared by every PuzzleBud generator.
// The same seed always gives the same puzzle, so a printed sheet can be
// rebuilt from the short code printed in its corner (for a facit, a reprint,
// or a link on the website).

export type Rng = {
  next: () => number;
  int(n: number): number;
  chance(p: number): boolean;
  pick<T>(arr: readonly T[]): T;
  shuffle<T>(arr: T[]): T[];
  fork(): Rng;
};

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createRng(seed: number): Rng {
  const next = mulberry32(seed);
  const rng: Rng = {
    next,
    int(n) { return Math.floor(next() * n); },
    chance(p) { return next() < p; },
    pick(arr) { return arr[Math.floor(next() * arr.length)]!; },
    shuffle(arr) {
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        const t = arr[i]!; arr[i] = arr[j]!; arr[j] = t;
      }
      return arr;
    },
    // A fresh, independent stream derived from this one.
    fork() { return createRng(Math.floor(next() * 4294967296)); }
  };
  return rng;
}

// Crockford base32: no I, L, O or U, so a code read aloud or typed from
// paper survives. Six characters hold 30 bits.
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
export const SEED_BITS = 30;
const SEED_MAX = 2 ** SEED_BITS;

export function seedToCode(seed: number): string {
  let n = (seed >>> 0) % SEED_MAX;
  let out = '';
  for (let i = 0; i < 6; i++) {
    out = ALPHABET[n % 32] + out;
    n = Math.floor(n / 32);
  }
  return out;
}

export function codeToSeed(code: unknown): number | null {
  if (typeof code !== 'string') return null;
  const clean = code.toUpperCase().replace(/[\s-]/g, '')
    .replace(/O/g, '0').replace(/[IL]/g, '1').replace(/U/g, 'V');
  if (!/^[0-9A-Z]{1,6}$/.test(clean)) return null;
  let n = 0;
  for (const ch of clean) {
    const v = ALPHABET.indexOf(ch);
    if (v < 0) return null;
    n = n * 32 + v;
  }
  return n;
}

export function randomSeed(): number {
  const c = globalThis.crypto;
  if (c && c.getRandomValues) {
    const buf = new Uint32Array(1);
    c.getRandomValues(buf);
    return buf[0]! % SEED_MAX;
  }
  return Math.floor(Math.random() * SEED_MAX);
}
