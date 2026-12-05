// A one-page PDF around a single JPEG, written by hand: no library, works
// offline and in every browser. The image fills the page edge to edge.

export const A4_LANDSCAPE_PT = { w: 841.89, h: 595.28 };
export const A4_PORTRAIT_PT = { w: 595.28, h: 841.89 };

export interface PageSize { w: number; h: number }

export function jpegDataUrlToBytes(dataUrl: string): Uint8Array {
  const bin = atob(dataUrl.split(',')[1] ?? '');
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

// Returns the PDF file as an array of Uint8Array chunks (wrap in a Blob in
// the browser, Buffer.concat in Node).
export function pdfFromJpeg(jpeg: Uint8Array, imgW: number, imgH: number, page: PageSize = A4_LANDSCAPE_PT, title = ''): Uint8Array[] {
  const enc = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [];
  let length = 0;
  const str = (s: string) => { const b = enc.encode(s); chunks.push(b); length += b.length; };
  const bytes = (b: Uint8Array) => { chunks.push(b); length += b.length; };
  const obj = (n: number) => { offsets[n] = length; };
  const esc = (s: string) => s.replace(/[\\()]/g, '\\$&').replace(/[^\x20-\x7e]/g, '?');

  str('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  obj(1); str('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  obj(2); str('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');
  obj(3); str(`3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${page.w} ${page.h}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`);
  obj(4); str(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imgW} /Height ${imgH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`);
  bytes(jpeg);
  str('\nendstream\nendobj\n');
  const content = `q\n${page.w} 0 0 ${page.h} 0 0 cm\n/Im0 Do\nQ\n`;
  obj(5); str(`5 0 obj\n<< /Length ${content.length} >>\nstream\n${content}endstream\nendobj\n`);
  obj(6); str(`6 0 obj\n<< /Title (${esc(title)}) /Producer (PuzzleBud) >>\nendobj\n`);

  const xref = length;
  str('xref\n0 7\n0000000000 65535 f \n');
  for (let i = 1; i <= 6; i++) str(String(offsets[i]).padStart(10, '0') + ' 00000 n \n');
  str(`trailer\n<< /Size 7 /Root 1 0 R /Info 6 0 R >>\nstartxref\n${xref}\n%%EOF`);
  return chunks;
}
