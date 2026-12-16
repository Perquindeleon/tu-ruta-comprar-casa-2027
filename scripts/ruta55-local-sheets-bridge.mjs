/**
 * Local-only Read-Only Google Sheets Bridge for `wrangler pages dev`
 *
 * Uses the authenticated `gsheets readonly` CLI (never modifies the sheet)
 * and serves JSON on http://127.0.0.1:8789 for local Cloudflare Pages Functions.
 * NEVER deploy this script or expose it publicly.
 */
import http from 'node:http';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const SPREADSHEET_ID = '1pOsKeO_Axlc3oG7HrL1RqJkV8ddxhosS3Lk9SXwbe5c';
const PORT = 8789;
const ALLOWED_TABS = [
  'Programs',
  'Locations',
  'Eligibility',
  'Funding',
  'Homeowners',
  'Organizations',
  'Sources',
  'Coverage',
  'Immigration',
  'Program_Guides',
];

function rowsToObjects(values, tabName) {
  if (!Array.isArray(values) || values.length < 2) return [];
  const headers = values[0].map((h) => String(h ?? '').trim());
  const rows = [];

  for (let r = 1; r < values.length; r++) {
    const row = values[r];
    const obj = {};
    let hasContent = false;
    for (let c = 0; c < headers.length; c++) {
      const key = headers[c];
      if (!key) continue;
      if (tabName === 'Sources' && key === 'evidence') continue;
      const val =
        row[c] === undefined || row[c] === null ? '' : String(row[c]).trim();
      if (val !== '') hasContent = true;
      obj[key] = val;
    }
    if (hasContent) rows.push(obj);
  }
  return rows;
}

async function readTab(tabName) {
  const range =
    tabName === 'Program_Guides' ? `${tabName}!A1:N1000` : `${tabName}!A1:Z1000`;
  const { stdout } = await execFileAsync(
    'gsheets',
    ['readonly', 'read', SPREADSHEET_ID, range, '--json'],
    { maxBuffer: 10 * 1024 * 1024, shell: process.platform === 'win32' }
  );
  const values = JSON.parse(stdout);
  if (tabName === 'Immigration') {
    return rowsToObjects(values, tabName).map(() => ({ _redacted: true }));
  }
  return rowsToObjects(values, tabName);
}

const server = http.createServer(async (req, res) => {
  if (req.method !== 'GET') {
    res.writeHead(405, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Method Not Allowed' }));
    return;
  }

  try {
    const entries = await Promise.all(
      ALLOWED_TABS.map(async (tab) => [tab, await readTab(tab)])
    );
    const payload = Object.fromEntries(entries);
    payload.syncedAt = new Date().toISOString();

    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(payload));
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        error: err instanceof Error ? err.message : 'gsheets bridge error',
      })
    );
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Ruta55 local read-only sheets bridge listening on http://127.0.0.1:${PORT}`);
});
