import { resolve } from 'node:path';
import { createApp } from './bootstrap';
import { Database } from './database/database';
import { demoConfig, serveWeb } from './demo';

async function start() {
  const { host, port, origin } = demoConfig(process.env);
  process.env.NT_WEB_ORIGIN = origin;
  const app = await createApp();
  try {
    serveWeb(app, resolve(__dirname, '../../web/dist'));
    const source = await app.get(Database).connect();
    const applied = await source.runMigrations({ transaction: 'all' });
    console.log(`PostgreSQL connected. Applied ${applied.length} migrations.`);
    app.enableShutdownHooks();
    await app.listen(port, host);
    console.log(`NT Store demo: ${origin}`);
  } catch (error) {
    await app.close();
    throw error;
  }
}

start().catch((error: unknown) => {
  // Avoid printing connection strings or a failed SQL statement in a hosted log.
  const code = (error as NodeJS.ErrnoException)?.code;
  const message =
    error instanceof Error &&
    /^(Set NT_|NT_JWT_SECRET |NT_WEB_ORIGIN |A public demo )/.test(error.message)
      ? error.message
      : 'Check the web build, database connection, migrations and port.';
  console.error('Demo startup failed.', code ?? '', message);
  process.exitCode = 1;
});
