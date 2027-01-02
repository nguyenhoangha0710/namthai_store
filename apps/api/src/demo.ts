import type { NestExpressApplication } from '@nestjs/platform-express';
import { accessSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { join } from 'node:path';
import { parsePort } from './bootstrap';
import { parseWebOrigin } from './http/request-checks';
import { parseJwtSecret } from './modules/identity/infrastructure/jose-access-tokens';

export function demoConfig(env: NodeJS.ProcessEnv) {
  const origin = parseWebOrigin(env.NT_WEB_ORIGIN ?? env.RENDER_EXTERNAL_URL);
  if (!origin) throw new Error('Set NT_WEB_ORIGIN or RENDER_EXTERNAL_URL');
  const web = new URL(origin);
  const local = ['localhost', '127.0.0.1'].includes(web.hostname);
  if (web.protocol !== 'https:' && !(local && web.protocol === 'http:' && !env.RENDER)) {
    throw new Error('A public demo requires HTTPS');
  }
  if (!env.NT_DATABASE_URL) throw new Error('Set NT_DATABASE_URL');
  if (!parseJwtSecret(env.NT_JWT_SECRET)) throw new Error('Set NT_JWT_SECRET');
  return { origin, port: parsePort(env.PORT), host: env.RENDER ? '0.0.0.0' : '127.0.0.1' };
}

// Only known React route families get the SPA shell. Missing assets and API paths keep their 404.
const WEB_ROUTE = /^\/(?:$|(?:san-pham|dang-nhap|dang-ky|gio-hang|phieu-cua-toi|quan-tri)(?:\/|$))/;

export function serveWeb(app: NestExpressApplication, directory: string) {
  accessSync(join(directory, 'index.html'));
  app.use((req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const path = (req.url ?? '').split('?')[0] ?? '';
    if ((req.method === 'GET' || req.method === 'HEAD') && WEB_ROUTE.test(path)) {
      req.url = '/index.html';
    }
    if (req.url === '/index.html') res.setHeader('Cache-Control', 'no-cache');
    next();
  });
  app.useStaticAssets(directory, { index: false, redirect: false });
}
