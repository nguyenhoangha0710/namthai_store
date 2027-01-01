import { spawnSync } from 'node:child_process';
import console from 'node:console';
import { globSync } from 'node:fs';
import process from 'node:process';

// A branch name is untrusted input. Accept a single slug, never a path or glob.
const branch = process.env.GITHUB_REF_NAME ?? '';
const feature = process.argv[2] ?? /^(?:feat|feature)\/(.+)$/.exec(branch)?.[1];

if (!feature || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(feature)) {
  throw new Error(
    'Expected a feature slug, for example feat/identity-register on GitHub or identity-register locally.',
  );
}

const pattern = `test/unit/${feature}/**/*.test.mjs`;
const files = globSync(pattern).sort();
if (!files.length) {
  throw new Error(`No unit tests for ${feature}. Expected apps/api/${pattern}`);
}

console.log(`Running ${feature} unit tests:`, files);
const result = spawnSync(process.execPath, ['--test', ...files], { stdio: 'inherit' });
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
