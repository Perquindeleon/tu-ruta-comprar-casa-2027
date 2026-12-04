import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const E2E_STATE_FILE = path.join(os.tmpdir(), 'casa2027-e2e-runtime.json');

interface RuntimeState {
  pid?: number;
  persistDir?: string;
}

function killProcessTree(pid: number): void {
  if (process.platform === 'win32') {
    try {
      execFileSync('taskkill', ['/PID', String(pid), '/T', '/F'], { stdio: 'ignore' });
    } catch {
      // Process may already have exited
    }
    return;
  }
  try {
    process.kill(-pid, 'SIGKILL');
  } catch {
    try {
      process.kill(pid, 'SIGKILL');
    } catch {
      // Process may already have exited
    }
  }
}

export default async function globalTeardown(): Promise<void> {
  if (!fs.existsSync(E2E_STATE_FILE)) {
    return;
  }

  let state: RuntimeState = {};
  try {
    state = JSON.parse(fs.readFileSync(E2E_STATE_FILE, 'utf8')) as RuntimeState;
  } catch {
    // Ignore parse errors
  }

  if (typeof state.pid === 'number' && state.pid > 0) {
    killProcessTree(state.pid);
    await new Promise((resolve) => setTimeout(resolve, 350));
  }

  if (state.persistDir && fs.existsSync(state.persistDir)) {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        fs.rmSync(state.persistDir, { recursive: true, force: true });
        break;
      } catch {
        await new Promise((resolve) => setTimeout(resolve, 250));
      }
    }
  }

  try {
    fs.rmSync(E2E_STATE_FILE, { force: true });
  } catch {
    // Ignore cleanup errors
  }
}
