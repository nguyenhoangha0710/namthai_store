import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { test } from 'node:test';
import { MAX_PICTURE_BYTES, readPicture } from '../../../dist/modules/catalog/domain/picture.js';

const starting = (text, length = 40) => Buffer.concat([Buffer.from(text, 'latin1')], length);

test('CAT-Q19: the type comes from the first bytes', () => {
  for (const [start, type] of [
    ['\xff\xd8\xff\xe0', 'image/jpeg'],
    ['\x89PNG\r\n\x1a\n', 'image/png'],
    ['RIFF\0\0\0\0WEBP', 'image/webp'],
  ]) {
    assert.equal(readPicture(starting(start)).mediaType, type);
  }
});

test('CAT-Q19: refuses anything else, also when it is empty or too large', () => {
  const jpeg = '\xff\xd8\xff';
  assert.doesNotThrow(() => readPicture(starting(jpeg, MAX_PICTURE_BYTES)));
  for (const bytes of [
    Buffer.alloc(0),
    starting('<html><script>'),
    starting('<svg onload="x">'),
    starting('GIF89a'),
    starting('RIFF\0\0\0\0WAVE'),
    starting(jpeg, MAX_PICTURE_BYTES + 1),
  ]) {
    assert.throws(() => readPicture(bytes), { field: 'image' });
  }
});
