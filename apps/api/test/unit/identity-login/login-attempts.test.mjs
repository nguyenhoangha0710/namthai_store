import assert from 'node:assert/strict';
import { test } from 'node:test';
import { InvalidCredentialsError } from '../../../dist/modules/identity/application/log-in.js';
import { LoginAttempts } from '../../../dist/modules/identity/presentation/login-attempts.js';

const WINDOW = 15 * 60_000;
const limited = (error) => error.getStatus?.() === 429;
const wrong = async () => {
  throw new InvalidCredentialsError();
};
const right = async () => 'in';

function setup() {
  let time = 0;
  const attempts = new LoginAttempts(() => time);
  const fail = (ip, email) =>
    assert.rejects(attempts.run(ip, email, wrong), InvalidCredentialsError);
  return { attempts, fail, setTime: (value) => (time = value) };
}

test('IDN-Q6: five failures block the email until the first one is 15 minutes old', async () => {
  const { attempts, fail, setTime } = setup();
  for (let i = 0; i < 5; i += 1) await fail(`ip-${i}`, 'a');
  setTime(WINDOW - 1);
  await assert.rejects(attempts.run('ip-9', 'a', right), limited);
  assert.equal(await attempts.run('ip-9', 'b', right), 'in');
  setTime(WINDOW);
  assert.equal(await attempts.run('ip-9', 'a', right), 'in');
});

test('IDN-Q6: thirty failures block the address for every email', async () => {
  const { attempts, fail } = setup();
  for (let i = 0; i < 30; i += 1) await fail('ip', `email-${i}`);
  await assert.rejects(attempts.run('ip', 'fresh', right), limited);
  assert.equal(await attempts.run('other', 'fresh', right), 'in');
});

test('IDN-Q9: success and outages are not counted, and success clears no failure', async () => {
  const { attempts, fail } = setup();
  const outage = async () => {
    throw new Error('down');
  };
  for (let i = 0; i < 4; i += 1) await fail('ip', 'a');
  for (let i = 0; i < 10; i += 1) {
    assert.equal(await attempts.run('ip', 'a', right), 'in');
    await assert.rejects(attempts.run('ip', 'a', outage), /down/);
  }
  await fail('ip', 'a');
  await assert.rejects(attempts.run('ip', 'a', right), limited);
});

test('IDN-Q9: simultaneous guesses cannot exceed the limit', async () => {
  const { attempts } = setup();
  let checked = 0;
  const guess = async () => {
    checked += 1;
    await Promise.resolve();
    return wrong();
  };
  await Promise.allSettled(Array.from({ length: 20 }, () => attempts.run('ip', 'a', guess)));
  assert.equal(checked, 5);
});
