// The words that get a drawing for the picture levels (Easy and Medium):
// things a child knows by sight, easy to draw and to recognise at about
// 15 mm, the same thing in every language. The list is part of the sheet:
// the picture levels draw their words from it, so a word added or taken away
// changes the sheets of those levels. art/README.md lists the same words for
// the drawing task.

import { ART } from './art.ts';
import { parse } from './svg.ts';
import { LEVELS } from './levels.ts';
import type { Shape } from './svg.ts';
import type { Level } from './levels.ts';

export const PICTURED: readonly string[] = [
  'cat', 'dog', 'fish', 'sun', 'moon', 'house', 'car', 'bus', 'boat', 'ball',
  'tree', 'cup', 'hat', 'sock', 'key', 'bed', 'apple', 'duck', 'pig', 'owl',
  'star', 'book', 'chair', 'lamp', 'bird', 'mouse', 'frog', 'snail', 'cake', 'pear',
  'banana', 'spoon', 'cloud', 'flower', 'leaf', 'heart', 'bell', 'drum', 'kite', 'crab'
];

const cache = new Map<string, Shape[]>();

/** The drawing for a word, read once, or null when it is not drawn yet. */
export function pictureOf(id: string, art: Record<string, string> = ART): Shape[] | null {
  const src = art[id];
  if (!src) return null;
  if (art !== ART) return parse(src);
  if (!cache.has(id)) cache.set(id, parse(src));
  return cache.get(id)!;
}

/** Every word in PICTURED has its drawing. */
export function allDrawn(art: Record<string, string> = ART): boolean {
  return PICTURED.every((id) => !!art[id]);
}

/**
 * The levels the page offers: a picture level only once every drawing is
 * there, so a sheet never shows a placeholder. A link to a picture level
 * still opens; until the drawings exist it shows plain text clues.
 */
export function offeredLevels(art: Record<string, string> = ART): Level[] {
  return LEVELS.filter((l) => l.clues !== 'picture' || allDrawn(art));
}
