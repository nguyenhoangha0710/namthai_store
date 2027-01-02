import 'reflect-metadata';
import { HttpAdapterHost, NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { ContractErrorFilter } from './http/contract-error.filter';
import {
  forbidBody,
  noStore,
  parseWebOrigin,
  requireBodyType,
  writeGuard,
} from './http/request-checks';
import { MAX_PICTURE_BYTES, PICTURE_TYPES } from './modules/catalog/domain/picture';

export async function createApp() {
  const webOrigin = parseWebOrigin(process.env.NT_WEB_ORIGIN);
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    abortOnError: false,
    bodyParser: false,
  });
  // First, so that refused requests are not cached either.
  app.use(['/api/v1/admin', '/api/v1/cart', '/api/v1/tickets'], noStore);
  // The order is part of the contract. Origin first, then body presence, media type and JSON syntax.
  app.use(writeGuard(webOrigin));
  app.use('/api/v1/sessions/refresh', forbidBody);
  app.use('/api/v1/sessions/current', forbidBody);
  app.use('/api/v1/tickets/:ticketId/cancellations', forbidBody);
  app.use('/api/v1/admin/tickets/:ticketId/confirmations', forbidBody);
  app.use(requireBodyType({ '/api/v1/admin/images': PICTURE_TYPES }));
  app.useBodyParser('json', { strict: false });
  app.useBodyParser('raw', { type: [...PICTURE_TYPES], limit: MAX_PICTURE_BYTES });
  app.useGlobalFilters(new ContractErrorFilter(app.get(HttpAdapterHost).httpAdapter));
  return app;
}

export function parsePort(value: string | undefined): number {
  if (value === undefined) return 3000;
  const port = Number(value);
  if (!/^[0-9]+$/.test(value) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535');
  }
  return port;
}
