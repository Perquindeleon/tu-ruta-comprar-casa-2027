import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..', '..');

export const E2E_PORT = 8789;
export const E2E_BASE_URL = `http://127.0.0.1:${E2E_PORT}`;
export const E2E_STATE_FILE = path.join(os.tmpdir(), 'casa2027-e2e-runtime.json');
export const E2E_ADMIN_PASSWORD = 'e2e-admin-pass-2027';
export const E2E_ADMIN_SESSION_SECRET = 'e2e-hmac-secret-at-least-32-chars-long';

async function waitForServerReady(
  url: string,
  childExitRef: { exited: boolean; code: number | null; logs: string },
  timeoutMs = 45_000,
): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (childExitRef.exited) {
      throw new Error(
        `wrangler pages dev exited prematurely (code=${childExitRef.code}). Logs:\n${childExitRef.logs}`,
      );
    }
    try {
      const response = await fetch(`${url}/api/admin/session`);
      if (response.status === 200) {
        return;
      }
    } catch {
      // Server still booting
    }
    await new Promise((resolve) => setTimeout(resolve, 400));
  }
  throw new Error(
    `Timed out waiting for ${url}/api/admin/session after ${timeoutMs}ms. Logs:\n${childExitRef.logs}`,
  );
}

export default async function globalSetup(): Promise<void> {
  const distIndex = path.join(REPO_ROOT, 'dist', 'index.html');
  if (!fs.existsSync(distIndex) || process.env.E2E_FORCE_BUILD === '1') {
    execFileSync('npm', ['run', 'build'], {
      cwd: REPO_ROOT,
      shell: process.platform === 'win32',
      stdio: 'inherit',
    });
  }

  const persistDir = fs.mkdtempSync(path.join(os.tmpdir(), 'casa2027-e2e-'));

  execFileSync(
    'npx',
    ['wrangler', 'd1', 'migrations', 'apply', 'DB', '--local', '--persist-to', persistDir, '-y'],
    {
      cwd: REPO_ROOT,
      shell: process.platform === 'win32',
      stdio: 'inherit',
    },
  );

  const child = spawn(
    'npx',
    [
      'wrangler',
      'pages',
      'dev',
      'dist',
      '--port',
      String(E2E_PORT),
      '--d1=DB=00000000-0000-0000-0000-000000000000',
      '--persist-to',
      persistDir,
      '-b',
      `ADMIN_PASSWORD=${E2E_ADMIN_PASSWORD}`,
      '-b',
      `ADMIN_SESSION_SECRET=${E2E_ADMIN_SESSION_SECRET}`,
      '--show-interactive-dev-session=false',
    ],
    {
      cwd: REPO_ROOT,
      shell: process.platform === 'win32',
      detached: process.platform !== 'win32',
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  );

  const childExitRef = { exited: false, code: null as number | null, logs: '' };
  child.stdout?.on('data', (chunk: Buffer) => {
    childExitRef.logs += chunk.toString();
    if (childExitRef.logs.length > 8000) {
      childExitRef.logs = childExitRef.logs.slice(-8000);
    }
  });
  child.stderr?.on('data', (chunk: Buffer) => {
    childExitRef.logs += chunk.toString();
    if (childExitRef.logs.length > 8000) {
      childExitRef.logs = childExitRef.logs.slice(-8000);
    }
  });
  child.on('exit', (code) => {
    childExitRef.exited = true;
    childExitRef.code = code;
  });

  fs.writeFileSync(
    E2E_STATE_FILE,
    JSON.stringify({ pid: child.pid, persistDir }, null, 2),
    'utf8',
  );

  await waitForServerReady(E2E_BASE_URL, childExitRef);
}
