import type { RawSheetPayload } from './normalizer';

const DEFAULT_SPREADSHEET_ID = '1pOsKeO_Axlc3oG7HrL1RqJkV8ddxhosS3Lk9SXwbe5c';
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
] as const;

function base64UrlEncode(data: Uint8Array | string): string {
  const bytes =
    typeof data === 'string' ? new TextEncoder().encode(data) : data;
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function pemToArrayBuffer(pem: string): ArrayBuffer {
  const clean = pem
    .replace(/\\n/g, '\n')
    .replace(/-----BEGIN PRIVATE KEY-----/g, '')
    .replace(/-----END PRIVATE KEY-----/g, '')
    .replace(/\s+/g, '');
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

async function getServiceAccountAccessToken(
  email: string,
  privateKeyPem: string
): Promise<string> {
  const nowSec = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = base64UrlEncode(
    JSON.stringify({
      iss: email,
      scope: 'https://www.googleapis.com/auth/spreadsheets.readonly',
      aud: 'https://oauth2.googleapis.com/token',
      exp: nowSec + 3600,
      iat: nowSec,
    })
  );

  const signingInput = `${header}.${claim}`;
  const cryptoKey = await crypto.subtle.importKey(
    'pkcs8',
    pemToArrayBuffer(privateKeyPem),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const signatureBuffer = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    cryptoKey,
    new TextEncoder().encode(signingInput)
  );
  const jwt = `${signingInput}.${base64UrlEncode(new Uint8Array(signatureBuffer))}`;

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: jwt,
    }),
  });

  if (!tokenRes.ok) {
    throw new Error(`Google OAuth token error: HTTP ${tokenRes.status}`);
  }
  const tokenJson = (await tokenRes.json()) as { access_token?: string };
  if (!tokenJson.access_token) {
    throw new Error('Missing access_token from Google OAuth');
  }
  return tokenJson.access_token;
}

function sheetValuesToObjects(
  values: unknown[][],
  tabName: string
): Record<string, unknown>[] {
  if (!Array.isArray(values) || values.length < 2) return [];
  const headers = values[0].map((h) => String(h ?? '').trim());
  const rows: Record<string, unknown>[] = [];

  for (let r = 1; r < values.length; r++) {
    const row = values[r];
    const obj: Record<string, unknown> = {};
    let hasContent = false;

    for (let c = 0; c < headers.length; c++) {
      const key = headers[c];
      if (!key) continue;
      if (tabName === 'Sources' && key === 'evidence') continue;
      const val = row[c] === undefined || row[c] === null ? '' : String(row[c]).trim();
      if (val !== '') hasContent = true;
      obj[key] = val;
    }
    if (hasContent) rows.push(obj);
  }
  return rows;
}

async function fetchWithRetry(
  url: string,
  init: RequestInit,
  maxAttempts = 3
): Promise<Response> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const res = await fetch(url, init);
      if (res.ok || (res.status !== 429 && res.status < 500)) {
        return res;
      }
      lastError = new Error(`Google Sheets API v4 HTTP ${res.status}`);
    } catch (err) {
      lastError = err;
    }
    if (attempt < maxAttempts) {
      await new Promise((r) => setTimeout(r, 250 * attempt));
    }
  }
  throw lastError instanceof Error ? lastError : new Error('Google Sheets request failed');
}

export async function fetchFromGoogleSheetsApiV4(opts: {
  serviceAccountEmail: string;
  privateKeyPem: string;
  spreadsheetId?: string;
}): Promise<RawSheetPayload> {
  const spreadsheetId = opts.spreadsheetId?.trim() || DEFAULT_SPREADSHEET_ID;
  const accessToken = await getServiceAccountAccessToken(
    opts.serviceAccountEmail,
    opts.privateKeyPem
  );

  const url = new URL(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values:batchGet`
  );
  for (const tab of ALLOWED_TABS) {
    // Unbounded column ranges prevent truncation past row 1,000 while keeping Program_Guides Q:R data contract excluded
    const range = tab === 'Program_Guides' ? `${tab}!A:N` : `${tab}!A:Z`;
    url.searchParams.append('ranges', range);
  }

  const res = await fetchWithRetry(url.toString(), {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/json',
    },
  });

  if (!res.ok) {
    throw new Error(`Google Sheets API v4 HTTP ${res.status}`);
  }

  const data = (await res.json()) as {
    valueRanges?: Array<{ range?: string; values?: unknown[][] }>;
  };

  const payload: RawSheetPayload = {
    syncedAt: new Date().toISOString(),
  };

  const ranges = data.valueRanges ?? [];
  for (let i = 0; i < ALLOWED_TABS.length; i++) {
    const tabName = ALLOWED_TABS[i];
    const values = ranges[i]?.values ?? [];
    if (tabName === 'Immigration') {
      // Only keep count for diagnostics; never expose raw immigration rows
      payload.Immigration = sheetValuesToObjects(values, tabName).map(() => ({
        _redacted: true,
      }));
    } else {
      payload[tabName] = sheetValuesToObjects(values, tabName);
    }
  }

  return payload;
}
