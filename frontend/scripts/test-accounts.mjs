// Signs up, imports code and signs in again, with the parts connected as they are online.
// .github/workflows/checks.yml prepares everything that this needs.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, openSync } from 'node:fs';
import { chromium } from 'playwright-core';

const SITE = 'http://localhost:3000';
const email = `ada-${Date.now()}@example.com`;
const running = [];

function start(name, command, args, env = {}) {
  const log = openSync(`/tmp/${name}.log`, 'a');
  const program = spawn(command, args, { env: { ...process.env, ...env }, stdio: ['ignore', log, log] });
  running.push(program);
  return program;
}

async function answers(address) {
  for (let i = 0; i < 90; i++) {
    if (await fetch(address).then((r) => r.status < 500, () => false)) return;
    await new Promise((done) => setTimeout(done, 1000));
  }
  throw new Error(`${address} does not answer`);
}

// Each start has an empty disk, like a new function on Vercel
const startEngine = () =>
  start('engine', 'python', ['-m', 'uvicorn', '--app-dir', 'api', 'engine:app', '--port', '8000'], { TMPDIR: mkdtempSync('/tmp/engine-') });

const startBackend = () => start('backend', 'java', ['-jar', '../backend/target/devpilot-backend-1.0.0.jar'], { PORT: '8080' });

let engine = startEngine();
start('site', 'npx', ['next', 'start', '-p', '3000']);
await answers('http://localhost:8000/api/analysis/health');
await answers(SITE);

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));

const fill = async () => {
  await page.getByLabel(/Email or mobile number/).fill(email);
  await page.locator('input[type=password]').fill('correct-horse-9');
};

try {
  await page.goto(`${SITE}/signup`);
  await page.getByText('The sign-in service is waking up').waitFor();
  assert.ok(await page.getByRole('button', { name: 'Create account' }).isDisabled());
  let backend = startBackend();
  await page.getByText('The sign-in service is waking up').waitFor({ state: 'detached', timeout: 90_000 });
  console.log('ok  the website waits while the sign-in service wakes up');

  await page.getByLabel('Name', { exact: true }).fill('Ada Test');
  await fill();
  await page.getByRole('button', { name: 'Create account' }).click();
  await page.waitForURL('**/dashboard/projects');
  console.log('ok  sign up');

  const session = () => page.evaluate(() => localStorage.getItem('devpilot_token'));
  const imported = await fetch(`${SITE}/api/analysis/import-github`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await session()}` },
    body: JSON.stringify({ repository_url: 'https://github.com/sunnyvayineni/mini-redis-java' }),
  });
  assert.equal(imported.status, 200, await imported.clone().text());
  console.log('ok  import from GitHub');

  engine.kill();
  await new Promise((done) => engine.once('exit', done));
  engine = startEngine();
  await answers('http://localhost:8000/api/analysis/health');
  await page.reload();
  await page.getByText('https://github.com/sunnyvayineni/mini-redis-java').waitFor();
  const project = await fetch(`${SITE}/api/analysis/project/mini-redis-java`, { headers: { Authorization: `Bearer ${await session()}` } });
  assert.ok((await project.json()).total_components > 20);
  console.log('ok  the project is still there after a restart');

  await page.evaluate(() => localStorage.clear());
  await page.goto(`${SITE}/login`);
  await fill();
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL('**/dashboard');
  await page.goto(`${SITE}/dashboard/projects`);
  await page.getByText('https://github.com/sunnyvayineni/mini-redis-java').waitFor();
  console.log('ok  sign in again');

  const post = async (path, body, headers = {}) => (await fetch(`${SITE}/api/backend/auth/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  })).status;
  const signedIn = { Authorization: `Bearer ${await session()}` };
  const wrong = [
    ...await Promise.all([1, 2, 3].map(() => post('login', { identifier: email, password: 'wrong-guess-1' }))),
    await post('password', { currentPassword: 'wrong-guess-2', newPassword: 'another-horse-9' }, signedIn),
    await post('password', { currentPassword: 'wrong-guess-3', newPassword: 'another-horse-9' }, signedIn),
  ];
  assert.ok(wrong.every((status) => status >= 400 && status !== 429 && status < 500), String(wrong));
  backend.kill();
  await new Promise((done) => backend.once('exit', done));
  backend = startBackend();
  await answers('http://localhost:8080/api/auth/options');
  assert.equal(await post('login', { identifier: email, password: 'correct-horse-9' }), 429);
  console.log('ok  wrong passwords still count after a restart');

  assert.deepEqual(errors, []);
  console.log('All checks passed.');
} catch (error) {
  console.log('Page:', page.url(), errors, (await page.locator('body').innerText()).slice(0, 800));
  throw error;
} finally {
  await browser.close();
  running.forEach((program) => program.kill());
}
