import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pdfFromJpeg } from '../src/pdf.ts';

test('xref offsets point at their objects', () => {
  const fake = new Uint8Array([0xff, 0xd8, 1, 2, 3, 0xff, 0xd9]);
  const buf = Buffer.concat(pdfFromJpeg(fake, 10, 7, undefined, 'Smutvej (test)'));
  const text = buf.toString('latin1');
  assert.ok(text.startsWith('%PDF-1.4'));
  assert.ok(text.endsWith('%%EOF'));
  const xrefAt = Number(text.match(/startxref\n(\d+)/)![1]);
  assert.equal(text.slice(xrefAt, xrefAt + 4), 'xref');
  const rows = text.slice(xrefAt).split('\n').slice(3, 9);
  rows.forEach((row, i) => {
    const off = Number(row.slice(0, 10));
    assert.equal(text.slice(off, off + `${i + 1} 0 obj`.length), `${i + 1} 0 obj`);
  });
  assert.match(text, /\/Title \(Smutvej \\\(test\\\)\)/);
});

// A4 is 297 x 210 mm; a PDF point is 1/72 inch.
const MM = 72 / 25.4;

test('the sheet PDF is one A4 landscape page with the 300 dpi image edge to edge', async () => {
  const { A4_LANDSCAPE_PT, A4_PORTRAIT_PT } = await import('../src/pdf.ts');
  const { PRINT_PX, A4_MM, PRINT_DPI } = await import('../src/sheet.ts');
  const fake = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
  const text = Buffer.concat(pdfFromJpeg(fake, PRINT_PX.w, PRINT_PX.h, A4_LANDSCAPE_PT, 'Ark')).toString('latin1');
  assert.match(text, /\/Type \/Pages \/Kids \[3 0 R\] \/Count 1/, 'one page');
  const box = text.match(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/)!.slice(1).map(Number);
  assert.ok(Math.abs(box[0] - A4_MM.w * MM) < 0.01, `width ${box[0]} pt is 297 mm`);
  assert.ok(Math.abs(box[1] - A4_MM.h * MM) < 0.01, `height ${box[1]} pt is 210 mm`);
  assert.match(text, new RegExp(`/Width ${PRINT_PX.w} /Height ${PRINT_PX.h}`));
  assert.ok(Math.abs(PRINT_PX.w - A4_MM.w / 25.4 * PRINT_DPI) < 1 && Math.abs(PRINT_PX.h - A4_MM.h / 25.4 * PRINT_DPI) < 1, '300 dpi');
  assert.match(text, new RegExp(`${box[0]} 0 0 ${box[1]} 0 0 cm\\n/Im0 Do`), 'the image fills the page');
  assert.deepEqual([A4_PORTRAIT_PT.w, A4_PORTRAIT_PT.h], [A4_LANDSCAPE_PT.h, A4_LANDSCAPE_PT.w]);
});
