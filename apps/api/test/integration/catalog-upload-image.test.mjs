import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { options, useTestSchema } from '../database.mjs';
import { startAdmin, startCustomer } from '../support.mjs';

const db = useTestSchema('catalog_upload_image');
const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.from('ảnh thử')]);
const stored = async () => (await db.query('SELECT hash FROM pictures')).length;

function uploader({ api, token }) {
  return async (body, { type = 'image/jpeg', path = '/admin/images', ...headers } = {}) => {
    const response = await globalThis.fetch(`${api.url}/api/v1${path}`, {
      method: 'POST',
      headers: {
        origin: 'https://nt-store.example',
        'x-nt-request': '1',
        'content-type': type,
        authorization: `Bearer ${token}`,
        ...headers,
      },
      body,
    });
    const text = await response.text();
    return [response.status, text && JSON.parse(text)];
  };
}

test(
  'CAT-Q19: an uploaded picture can be used by a product and seen by anyone',
  options,
  async (t) => {
    const admin = await startAdmin(t, db);
    const upload = uploader(admin);
    const imageRef = `/images/uploads/${createHash('sha256').update(JPEG).digest('hex')}`;
    // A wrong but allowed type does not decide how the picture is served.
    assert.deepEqual(await upload(JPEG, { type: 'image/png' }), [201, { imageRef }]);
    assert.deepEqual(await upload(JPEG), [201, { imageRef }]);
    assert.equal(await stored(), 1);

    const { images } = await admin.product({ images: [{ imageRef, skuId: null }] });
    assert.deepEqual(images, [{ imageRef, skuId: null }]);
    const seen = await globalThis.fetch(admin.api.url + imageRef);
    assert.equal(seen.status, 200);
    assert.equal(seen.headers.get('content-type'), 'image/jpeg');
    assert.equal(seen.headers.get('x-content-type-options'), 'nosniff');
    assert.match(seen.headers.get('cache-control'), /immutable/);
    assert.deepEqual(Buffer.from(await seen.arrayBuffer()), JPEG);
  },
);

test('an unknown picture is 404 and is not kept by browsers', options, async (t) => {
  const { api } = await startAdmin(t, db);
  for (const name of ['0'.repeat(64), 'x', '%27']) {
    const response = await globalThis.fetch(`${api.url}/images/uploads/${name}`);
    assert.equal(response.status, 404);
    assert.doesNotMatch(response.headers.get('cache-control') ?? '', /immutable/);
  }
});

test('refuses other content, other types and too many bytes', options, async (t) => {
  const upload = uploader(await startAdmin(t, db));
  const invalid = [422, { code: 'INVALID_INPUT', field: 'image' }];
  assert.deepEqual(await upload('<script>alert(1)</script>'), invalid);
  assert.deepEqual(await upload(undefined), invalid);
  assert.deepEqual(await upload('<svg/>', { type: 'image/svg+xml' }), [415, '']);
  assert.deepEqual(await upload('{}', { type: 'application/json' }), [415, '']);
  assert.deepEqual(await upload(JPEG, { path: '/admin/products' }), [415, '']);
  const large = Buffer.concat([JPEG], 1_048_577);
  assert.deepEqual(await upload(large), [400, { code: 'BAD_REQUEST' }]);
  assert.equal(await stored(), 0);
});

test('only an admin on the shop site can upload', options, async (t) => {
  const admin = await startAdmin(t, db);
  const { session } = await startCustomer(db, admin.api);
  const upload = uploader(admin);
  const as = (token) => upload(JPEG, { authorization: token });
  assert.deepEqual(await as(`Bearer ${session.access}`), [403, { code: 'ADMIN_REQUIRED' }]);
  assert.equal((await as(''))[0], 401);
  assert.deepEqual(await upload(JPEG, { origin: 'https://other.example' }), [
    403,
    { code: 'CSRF_REJECTED' },
  ]);
  assert.equal(await stored(), 0);
});
