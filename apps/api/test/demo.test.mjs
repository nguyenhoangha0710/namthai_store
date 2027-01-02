import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createApp } from '../dist/bootstrap.js';
import { demoConfig, serveWeb } from '../dist/demo.js';

const base = {
  NT_DATABASE_URL: 'postgres://localhost/demo',
  NT_JWT_SECRET: randomBytes(32).toString('base64'),
  RENDER: 'true',
  RENDER_EXTERNAL_URL: 'https://nt-demo.example',
  PORT: '10000',
};

test('demo binds Render port and preserves an explicit custom origin', () => {
  assert.deepEqual(demoConfig(base), {
    origin: base.RENDER_EXTERNAL_URL,
    host: '0.0.0.0',
    port: 10000,
  });
  assert.equal(
    demoConfig({ ...base, NT_WEB_ORIGIN: 'https://shop.example' }).origin,
    'https://shop.example',
  );
  assert.equal(
    demoConfig({ ...base, RENDER: undefined, NT_WEB_ORIGIN: 'http://localhost:3210' }).host,
    '127.0.0.1',
  );
});

test('demo refuses incomplete or unsafe settings before touching PostgreSQL', () => {
  for (const key of ['NT_DATABASE_URL', 'NT_JWT_SECRET', 'RENDER_EXTERNAL_URL']) {
    assert.throws(() => demoConfig({ ...base, [key]: undefined }));
  }
  assert.throws(() => demoConfig({ ...base, NT_JWT_SECRET: 'short' }));
  assert.throws(() => demoConfig({ ...base, NT_WEB_ORIGIN: 'http://shop.example' }));
  assert.throws(() => demoConfig({ ...base, NT_WEB_ORIGIN: 'http://localhost:3210' }));
  assert.throws(() => demoConfig({ ...base, PORT: 'abc' }));
});

test('React deep links, static assets and Nest routes share one origin', async (t) => {
  const directory = mkdtempSync(join(tmpdir(), 'nt-web-'));
  const app = await createApp();
  t.after(async () => {
    await app.close();
    rmSync(directory, { recursive: true, force: true });
  });
  assert.throws(() => serveWeb(app, directory));
  writeFileSync(join(directory, 'index.html'), '<main>NT Store</main>');
  writeFileSync(join(directory, 'app.js'), 'export default 1');
  serveWeb(app, directory);
  await app.listen(0, '127.0.0.1');
  const origin = await app.getUrl();
  const get = (path) => globalThis.fetch(origin + path);
  for (const path of [
    '/',
    '/san-pham?q=giay',
    '/san-pham/10',
    '/gio-hang',
    '/phieu-cua-toi/5',
    '/dang-nhap',
    '/dang-ky',
    '/quan-tri/san-pham/1',
  ]) {
    const response = await get(path);
    assert.equal(response.status, 200, path);
    assert.equal(await response.text(), '<main>NT Store</main>', path);
  }
  assert.equal(await (await get('/app.js')).text(), 'export default 1');
  assert.deepEqual(await (await get('/health')).json(), { status: 'ok' });
  for (const path of ['/api/v1/unknown', '/assets/not-here.js', '/.env', '/images/missing.jpg']) {
    const response = await get(path);
    assert.equal(response.status, 404, path);
    assert.doesNotMatch(response.headers.get('content-type') ?? '', /text\/html/);
  }
  const write = await globalThis.fetch(origin + '/api/v1/sessions', {
    method: 'POST',
    headers: { Origin: 'https://other.example' },
  });
  assert.equal(write.status, 403);
});
