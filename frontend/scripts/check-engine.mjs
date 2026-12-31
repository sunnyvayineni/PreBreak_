// Runs check_engine.py with the packages that the engine will have online.
import { spawnSync } from 'node:child_process';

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
