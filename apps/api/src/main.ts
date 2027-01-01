import { createApp, parsePort } from './bootstrap';

async function main() {
  const port = parsePort(process.env.PORT);
  const app = await createApp();
  app.enableShutdownHooks();
  await app.listen(port, '127.0.0.1');
  console.log(`NT Store API: ${await app.getUrl()}/health`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
