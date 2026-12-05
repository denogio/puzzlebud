import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pdfFromJpeg } from '../src/pdf.js';

test('xref offsets point at their objects', () => {
  const fake = new Uint8Array([0xff, 0xd8, 1, 2, 3, 0xff, 0xd9]);
  const buf = Buffer.concat(pdfFromJpeg(fake, 10, 7, undefined, 'Smutvej (test)'));
  const text = buf.toString('latin1');
  assert.ok(text.startsWith('%PDF-1.4'));
  assert.ok(text.endsWith('%%EOF'));
  const xrefAt = Number(text.match(/startxref\n(\d+)/)[1]);
  assert.equal(text.slice(xrefAt, xrefAt + 4), 'xref');
  const rows = text.slice(xrefAt).split('\n').slice(3, 9);
  rows.forEach((row, i) => {
    const off = Number(row.slice(0, 10));
    assert.equal(text.slice(off, off + `${i + 1} 0 obj`.length), `${i + 1} 0 obj`);
  });
  assert.match(text, /\/Title \(Smutvej \\\(test\\\)\)/);
});
