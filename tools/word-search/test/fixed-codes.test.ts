// A known code keeps its sheet: the same words and the same grid as when the
// hash was written. The frame around it (header, footer) may change size;
// that is drawing, not the word search, and is not hashed here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { CODE } from '../src/code.ts';
import { generate } from '../src/engine.ts';
import { sourceFor } from './helpers.ts';

const KNOWN: Record<string, string> = {
  '903RJ0': '21a952545412b7ba4101505d0fe9cbc3fc93c03cd3391e7ae448285559c83a35'
};

for (const [code, hash] of Object.entries(KNOWN)) {
  test(`${code} gives the same words and grid`, () => {
    const s = CODE.decode(code)!;
    const puzzle = generate(s.level, s.seed, sourceFor(s.theme, s.wordLang));
    assert.equal(createHash('sha256').update(JSON.stringify(puzzle)).digest('hex'), hash);
  });
}
