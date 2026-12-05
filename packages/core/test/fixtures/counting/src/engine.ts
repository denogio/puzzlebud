// The engine: pure, no DOM, all randomness through createRng(seed).
import { createRng } from '../../../../src/rng.ts';

export function generate(level, seed) {
  const rng = createRng(seed);
  const boxes = [];
  for (let i = 0; i < level.boxes; i++) {
    const n = 1 + rng.int(level.most);
    const dots = [];
    for (let k = 0; k < n; k++) dots.push({ x: 0.1 + rng.next() * 0.8, y: 0.1 + rng.next() * 0.8 });
    boxes.push({ n, dots });
  }
  return { seed, boxes };
}
