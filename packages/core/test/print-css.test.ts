// Print is pure black and white: the print rules in the shared CSS paint
// nothing in a paper colour (or any colour but white), so the margin and the
// page behind the sheet stay #fff on paper.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const css = await readFile(new URL('../ui/app.css', import.meta.url), 'utf8');

// The body of every `@media print { ... }` block, braces balanced.
function printBlocks(text: string): string[] {
  const blocks: string[] = [];
  const re = /@media\s+print\s*\{/g;
  for (let m; (m = re.exec(text)); ) {
    let depth = 1, i = re.lastIndex;
    while (depth && i < text.length) { if (text[i] === '{') depth++; else if (text[i] === '}') depth--; i++; }
    blocks.push(text.slice(re.lastIndex, i - 1));
  }
  return blocks;
}

test('the print CSS uses no paper colour and paints the page white', () => {
  const blocks = printBlocks(css);
  assert.ok(blocks.length > 0, 'app.css has a @media print block');
  const print = blocks.join('\n');
  assert.doesNotMatch(print, /--color-paper/, 'no paper colour in print');
  for (const [, value] of print.matchAll(/background(?:-color)?\s*:\s*([^;}]+)/g)) {
    assert.match(value!.trim(), /^(#fff|#ffffff|white)$/i, `print background is white, not ${value!.trim()}`);
  }
  assert.match(print, /html,\s*body\s*\{[^}]*background:\s*#fff/, 'the page behind the sheet is white');
});
