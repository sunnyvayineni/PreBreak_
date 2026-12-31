// Runs check_engine.py with the packages that the engine will have online.
import { spawnSync } from 'node:child_process';

// Without these, people could sign in but not see their projects
if (process.env.BACKEND_API_URL) {
  if (!process.env.DATABASE_URL) {
    console.error('BACKEND_API_URL is set, so DATABASE_URL is needed too. See "Accounts online" in the README.');
    process.exit(1);
  }
}

const run = spawnSync(
  'uv',
  ['run', '--no-project', '--python', '3.13', '--with-requirements', 'requirements.txt', 'scripts/check_engine.py'],
  { stdio: 'inherit' }
);
if (run.error?.code === 'ENOENT') {
  console.warn('uv is not installed here, so the demo was not checked.');
} else if (run.status !== 0) {
  process.exit(1);
}
