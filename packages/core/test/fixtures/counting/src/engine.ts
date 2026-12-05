// The engine: pure, no DOM, all randomness through createRng(seed).
import { createRng } from '../../../../src/rng.ts';
import type { Level } from './levels.ts';

export interface Dot { x: number; y: number }
export interface Counting { seed: number; boxes: { n: number; dots: Dot[] }[] }

export function generate(level: Level, seed: number): Counting {
  const rng = createRng(seed);
  const boxes: Counting['boxes'] = [];
  for (let i = 0; i < level.boxes; i++) {
    const n = 1 + rng.int(level.most);
    const dots: Dot[] = [];
    for (let k = 0; k < n; k++) dots.push({ x: 0.1 + rng.next() * 0.8, y: 0.1 + rng.next() * 0.8 });
    boxes.push({ n, dots });
  }
  return { seed, boxes };
}
