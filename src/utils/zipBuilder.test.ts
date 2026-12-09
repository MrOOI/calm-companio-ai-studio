import test from 'node:test';
import assert from 'node:assert/strict';
import { buildZipBytes, crc32 } from './zipBuilder';

test('crc32 matches standard IEEE 802.3 vector for "123456789"', () => {
  const bytes = new TextEncoder().encode('123456789');
  assert.equal(crc32(bytes), 0xcbf43926);
});

test('buildZipBytes writes valid local headers, central directory, and EOCD', () => {
  const payload = new TextEncoder().encode('calm companion');
  const zip = buildZipBytes([{ name: 'readme.txt', data: payload }]);
  const view = new DataView(zip.buffer);

  // Local file header signature PK\x03\x04
  assert.equal(view.getUint32(0, true), 0x04034b50);
  // EOCD signature PK\x05\x05 at end - 22 bytes
  assert.equal(view.getUint32(zip.length - 22, true), 0x06054b50);
  // Entry count == 1
  assert.equal(view.getUint16(zip.length - 12, true), 1);
});
