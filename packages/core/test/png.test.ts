import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inflateSync, deflateSync } from 'node:zlib';
import { pngWithDpi } from '../src/png.ts';

// A 1 x 1 PNG built by hand: signature, IHDR, IDAT, IEND.
function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'latin1');
  data.copy(out, 8);
  out.writeUInt32BE(crc(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}
function crc(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (const b of buf) { c ^= b; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; }
  return (c ^ 0xffffffff) >>> 0;
}
const ihdr = Buffer.from([0, 0, 0, 1, 0, 0, 0, 1, 8, 2, 0, 0, 0]);
const tiny = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk('IHDR', ihdr), chunk('IDAT', deflateSync(Buffer.from([0, 255, 255, 255]))), chunk('IEND', Buffer.alloc(0))
]);

interface Chunk { type: string; data: Buffer; crcOk: boolean }
function chunks(png: Buffer): Chunk[] {
  const out: Chunk[] = [];
  for (let at = 8; at < png.length;) {
    const len = png.readUInt32BE(at);
    const type = png.toString('latin1', at + 4, at + 8);
    out.push({ type, data: png.subarray(at + 8, at + 8 + len), crcOk: png.readUInt32BE(at + 8 + len) === crc(png.subarray(at + 4, at + 8 + len)) });
    at += 12 + len;
  }
  return out;
}

test('a PNG gets a 300 dpi pHYs chunk right after IHDR, with a valid CRC', () => {
  const out = Buffer.from(pngWithDpi(new Uint8Array(tiny), 300));
  const list = chunks(out);
  assert.deepEqual(list.map((c) => c.type), ['IHDR', 'pHYs', 'IDAT', 'IEND']);
  assert.ok(list.every((c) => c.crcOk));
  const p = list[1]!.data;
  assert.equal(p.readUInt32BE(0), 11811); // 300 dpi in pixels per metre
  assert.equal(p.readUInt32BE(4), 11811);
  assert.equal(p[8], 1);
  assert.deepEqual(inflateSync(list[2]!.data), Buffer.from([0, 255, 255, 255]), 'the image itself is untouched');
});

test('an existing pHYs is replaced, not doubled', () => {
  const once = pngWithDpi(new Uint8Array(tiny), 72);
  const twice = Buffer.from(pngWithDpi(once, 300));
  const list = chunks(twice);
  assert.equal(list.filter((c) => c.type === 'pHYs').length, 1);
  assert.equal(list[1]!.data.readUInt32BE(0), 11811);
});
