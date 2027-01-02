// One command for a new machine: creates the local database, remembers how to reach it in
// apps/api/.env, creates the first admin and fills an empty catalog with demo goods.
// It asks for every password here. Only the database one is stored, in a file Git ignores.
import { spawn, spawnSync } from 'node:child_process';
import console from 'node:console';
import { randomBytes } from 'node:crypto';
import { existsSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import process from 'node:process';
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import { setTimeout as wait } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

/* global fetch, URL */

const API_DIR = dirname(dirname(fileURLToPath(import.meta.url)));
const ENV_FILE = join(API_DIR, '.env');
const SEED = join(API_DIR, '../web/scripts/seed-demo.mjs');
const DATABASE = 'nt_store';
const WEB_ORIGIN = 'http://localhost:5173';
// Not 3000, so an API that is already open can stay open.
const SEED_PORT = '3199';
const MIN_PASSWORD = 15;
const require = createRequire(import.meta.url);

let hidden = false;
const screen = new Writable({
  write(chunk, _encoding, done) {
    if (!hidden) process.stdout.write(chunk);
    done();
  },
});
const terminal = createInterface({ input: process.stdin, output: screen, terminal: true });
terminal.on('SIGINT', () => process.exit(130));

async function ask(label, fallback = '') {
  const answer = await terminal.question(`${label}${fallback && ` [${fallback}]`}: `);
  return answer.trim() || fallback;
}

async function askSecret(label) {
  process.stdout.write(`${label} (gõ vào sẽ không hiện ra): `);
  hidden = true;
  const answer = await terminal.question('');
  hidden = false;
  process.stdout.write('\n');
  return answer;
}

async function connect(url) {
  const client = new pg.Client({ connectionString: url, connectionTimeoutMillis: 5000 });
  client.on('error', () => undefined);
  await client.connect();
  return client;
}

function explain(error) {
  const code = error.code ?? error.errors?.[0]?.code;
  if (code === '28P01') return 'Sai user hoặc mật khẩu PostgreSQL. Nhập lại.';
  if (code === 'ECONNREFUSED') {
    return 'Không thấy PostgreSQL ở cổng này. Mở dịch vụ PostgreSQL hoặc nhập đúng cổng.';
  }
  return `Chưa kết nối được: ${error.message}`;
}

async function savedUrl() {
  if (!existsSync(ENV_FILE)) return undefined;
  process.loadEnvFile(ENV_FILE);
  const url = process.env.NT_DATABASE_URL;
  if (!url) return undefined;
  try {
    await (await connect(url)).end();
    return url;
  } catch {
    return undefined;
  }
}

async function askDatabase() {
  for (;;) {
    const user = await ask('User PostgreSQL', 'postgres');
    const password = await askSecret('Mật khẩu PostgreSQL');
    const port = await ask('Cổng PostgreSQL', '5432');
    const url = new URL('postgres://127.0.0.1');
    url.username = encodeURIComponent(user);
    url.password = encodeURIComponent(password);
    url.port = port;
    url.pathname = '/postgres';
    try {
      const client = await connect(url.href);
      const found = await client.query('SELECT FROM pg_database WHERE datname = $1', [DATABASE]);
      if (found.rowCount === 0) await client.query(`CREATE DATABASE ${DATABASE}`);
      await client.end();
      url.pathname = `/${DATABASE}`;
      // The file quotes values with an apostrophe, so none may be left inside.
      return url.href.replaceAll("'", '%27');
    } catch (error) {
      console.log(explain(error));
    }
  }
}

function remember(url) {
  const secret = process.env.NT_JWT_SECRET ?? randomBytes(32).toString('base64');
  const values = { NT_DATABASE_URL: url, NT_WEB_ORIGIN: WEB_ORIGIN, NT_JWT_SECRET: secret };
  const lines = Object.entries(values).map(([name, value]) => `${name}='${value}'`);
  writeFileSync(ENV_FILE, `${lines.join('\n')}\n`, { mode: 0o600 });
  Object.assign(process.env, values);
}

function run(title, ...args) {
  console.log(`${title}…`);
  const { status, stdout, stderr } = spawnSync(process.execPath, args, {
    cwd: API_DIR,
    encoding: 'utf8',
  });
  if (status !== 0) throw new Error(`${title} bị lỗi:\n${stdout}${stderr}`);
}

async function hasAdmin(url) {
  const client = await connect(url);
  const { rowCount } = await client.query("SELECT FROM accounts WHERE role = 'ADMIN' LIMIT 1");
  await client.end();
  return rowCount > 0;
}

async function askAdmin(exists) {
  console.log(
    exists
      ? 'Database đã có admin. Nhập lại tài khoản admin đó để nạp hàng mẫu.'
      : `Tự đặt tài khoản admin cho web. Mật khẩu từ ${MIN_PASSWORD} ký tự.`,
  );
  process.env.NT_ADMIN_EMAIL = await ask('Email admin');
  let password = '';
  while (password.length < MIN_PASSWORD) {
    password = await askSecret(`Mật khẩu admin, từ ${MIN_PASSWORD} ký tự`);
  }
  process.env.NT_ADMIN_PASSWORD = password;
}

/** Uses a private API on another port, only while the goods are added. */
async function addDemoGoods() {
  const api = spawn(process.execPath, ['dist/main.js'], {
    cwd: API_DIR,
    env: { ...process.env, PORT: SEED_PORT },
    stdio: 'ignore',
  });
  try {
    const origin = `http://127.0.0.1:${SEED_PORT}`;
    for (let tries = 0; ; tries += 1) {
      const ready = await fetch(`${origin}/health`).catch(() => undefined);
      if (ready?.ok) break;
      if (tries === 60 || api.exitCode !== null) throw new Error('API không mở được.');
      await wait(250);
    }
    console.log('Nạp hàng mẫu…');
    const { status } = spawnSync(process.execPath, [SEED], {
      env: { ...process.env, NT_API_URL: `${origin}/api/v1` },
      stdio: ['ignore', 'inherit', 'inherit'],
    });
    if (status !== 0) {
      throw new Error('Chưa nạp được hàng mẫu. Nếu báo 401 thì email hoặc mật khẩu admin sai.');
    }
  } finally {
    api.kill();
  }
}

try {
  remember((await savedUrl()) ?? (await askDatabase()));
  console.log(`Đã kết nối database ${DATABASE}.`);
  run('Build API', require.resolve('typescript/bin/tsc'), '-p', 'tsconfig.json');
  run(
    'Tạo bảng',
    require.resolve('typeorm/cli'),
    'migration:run',
    '-d',
    'dist/database/data-source.js',
  );
  const exists = await hasAdmin(process.env.NT_DATABASE_URL);
  await askAdmin(exists);
  if (!exists) run('Tạo admin', 'dist/bootstrap-admin.js');
  await addDemoGoods();
  console.log('\nXong. Mở API bằng: npm run start:api');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  terminal.close();
}
