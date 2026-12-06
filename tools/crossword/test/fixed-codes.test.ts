// Known codes keep their sheets: the same words, grid and clues as when the
// hashes were written. The frame around them (header, footer) may change
// size; that is drawing, not the crossword, and is not hashed here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { CODE } from '../src/code.ts';
import { generate } from '../src/engine.ts';
import { entriesFor } from './helpers.ts';

const KNOWN: Record<string, string> = {
  '02AKQP': '3a39b488cc0f0f2adab9afa4e450a097b5f40e943b1120bc95c7857468e3e437',
  G264MH: 'bcd99f06d6e3d37d706b52c2c8e7652cf5e7348589cae00553038155a1706b54'
};

for (const [code, hash] of Object.entries(KNOWN)) {
  test(`${code} gives the same words, grid and clues`, () => {
    const s = CODE.decode(code)!;
    const puzzle = generate(s.level, s.seed, entriesFor(s.wordLang));
    assert.equal(createHash('sha256').update(JSON.stringify(puzzle)).digest('hex'), hash);
  });
}
