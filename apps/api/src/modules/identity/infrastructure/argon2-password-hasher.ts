import { argon2, randomBytes, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import type { PasswordHasher } from '../application/ports/password-hasher';

type Cost = { readonly memory: number; readonly passes: number; readonly parallelism: number };

const COST: Cost = { memory: 19_456, passes: 2, parallelism: 1 };
const SALT_BYTES = 16;
const HASH_BYTES = 32;
const PHC = /^\$argon2id\$v=19\$m=(\d+),t=(\d+),p=(\d+)\$([A-Za-z0-9+/]{22})\$([A-Za-z0-9+/]{43})$/;

const argon2Async = promisify(argon2);

export class Argon2PasswordHasher implements PasswordHasher {
  readonly decoyHash = encode(COST, Buffer.alloc(SALT_BYTES), Buffer.alloc(HASH_BYTES));

  async hash(password: string): Promise<string> {
    const salt = randomBytes(SALT_BYTES);
    return encode(COST, salt, await deriveKey(password, salt, COST));
  }

  async verify(password: string, hash: string): Promise<boolean> {
    const [, memory, passes, parallelism, salt, key] = PHC.exec(hash) ?? [];
    if (!salt || !key) return false;
    const cost = {
      memory: Number(memory),
      passes: Number(passes),
      parallelism: Number(parallelism),
    };
    const derived = await deriveKey(password, Buffer.from(salt, 'base64'), cost);
    return timingSafeEqual(derived, Buffer.from(key, 'base64'));
  }
}

function deriveKey(password: string, salt: Buffer, cost: Cost): Promise<Buffer> {
  return argon2Async('argon2id', {
    message: password,
    nonce: salt,
    ...cost,
    tagLength: HASH_BYTES,
  });
}

// The PHC string keeps the cost settings next to each hash, so they can change later.
function encode({ memory, passes, parallelism }: Cost, salt: Buffer, key: Buffer): string {
  const settings = `m=${memory},t=${passes},p=${parallelism}`;
  return `$argon2id$v=19$${settings}$${unpadded(salt)}$${unpadded(key)}`;
}

function unpadded(bytes: Buffer): string {
  return bytes.toString('base64').replace(/=+$/, '');
}
