import { errorResponse, type PortalEnv } from './env.ts';

export const ADMIN_COOKIE_NAME = 'perquin_admin_session';
export const ADMIN_SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

export interface AuthSecrets {
  adminPassword: string;
  sessionSecret: string;
}

interface AdminSessionPayload {
  sub: 'admin';
  iat: number;
  exp: number;
  nonce: string;
}

export function getAuthSecrets(env: Pick<PortalEnv, 'ADMIN_PASSWORD' | 'ADMIN_SESSION_SECRET'>): AuthSecrets | null {
  const adminPassword = typeof env.ADMIN_PASSWORD === 'string' ? env.ADMIN_PASSWORD.trim() : '';
  const sessionSecret = typeof env.ADMIN_SESSION_SECRET === 'string' ? env.ADMIN_SESSION_SECRET.trim() : '';
  if (!adminPassword || !sessionSecret) {
    return null;
  }
  return { adminPassword, sessionSecret };
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(value: string): Uint8Array | null {
  if (!value || !/^[A-Za-z0-9_-]+$/.test(value)) {
    return null;
  }
  try {
    const padded = value.replace(/-/g, '+').replace(/_/g, '/') +
      '='.repeat((4 - (value.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

export function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.byteLength !== b.byteLength) return false;
  let diff = 0;
  for (let i = 0; i < a.byteLength; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    textEncoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
}

async function signHmac(message: string, secret: string): Promise<Uint8Array> {
  const key = await importHmacKey(secret);
  const signature = await crypto.subtle.sign('HMAC', key, textEncoder.encode(message));
  return new Uint8Array(signature);
}

export async function verifyAdminPassword(
  providedPassword: string,
  expectedPassword: string,
  sessionSecret: string
): Promise<boolean> {
  const [providedDigest, expectedDigest] = await Promise.all([
    signHmac(providedPassword, sessionSecret),
    signHmac(expectedPassword, sessionSecret),
  ]);
  return constantTimeEqual(providedDigest, expectedDigest);
}

export async function createAdminSessionToken(
  sessionSecret: string,
  nowSeconds = Math.floor(Date.now() / 1000)
): Promise<string> {
  const nonceBytes = new Uint8Array(16);
  crypto.getRandomValues(nonceBytes);
  const payload: AdminSessionPayload = {
    sub: 'admin',
    iat: nowSeconds,
    exp: nowSeconds + ADMIN_SESSION_TTL_SECONDS,
    nonce: toBase64Url(nonceBytes),
  };
  const payloadB64Url = toBase64Url(textEncoder.encode(JSON.stringify(payload)));
  const signature = await signHmac(payloadB64Url, sessionSecret);
  const sigB64Url = toBase64Url(signature);
  return `${payloadB64Url}.${sigB64Url}`;
}

export async function verifyAdminSessionToken(
  token: string,
  sessionSecret: string,
  nowSeconds = Math.floor(Date.now() / 1000)
): Promise<boolean> {
  if (!token || typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) return false;

  const [payloadB64Url, sigB64Url] = parts;
  const providedSig = fromBase64Url(sigB64Url);
  if (!providedSig) return false;

  const expectedSig = await signHmac(payloadB64Url, sessionSecret);
  if (!constantTimeEqual(providedSig, expectedSig)) return false;

  const payloadBytes = fromBase64Url(payloadB64Url);
  if (!payloadBytes) return false;

  try {
    const parsed = JSON.parse(textDecoder.decode(payloadBytes)) as Partial<AdminSessionPayload>;
    if (
      parsed.sub !== 'admin' ||
      typeof parsed.iat !== 'number' ||
      typeof parsed.exp !== 'number' ||
      !Number.isFinite(parsed.exp)
    ) {
      return false;
    }
    return nowSeconds < parsed.exp;
  } catch {
    return false;
  }
}

export function parseCookie(cookieHeader: string | null, cookieName: string): string | null {
  if (!cookieHeader) return null;
  const pairs = cookieHeader.split(';');
  for (const rawPair of pairs) {
    const eqIndex = rawPair.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = rawPair.slice(0, eqIndex).trim();
    if (key !== cookieName) continue;
    const rawValue = rawPair.slice(eqIndex + 1).trim();
    try {
      return decodeURIComponent(rawValue);
    } catch {
      return null;
    }
  }
  return null;
}

export function isHttpsRequest(request: Request): boolean {
  try {
    return new URL(request.url).protocol === 'https:';
  } catch {
    return false;
  }
}

export function buildSessionCookieHeader(
  request: Request,
  token: string,
  maxAgeSeconds = ADMIN_SESSION_TTL_SECONDS
): string {
  const secureFlag = isHttpsRequest(request) ? '; Secure' : '';
  return `${ADMIN_COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAgeSeconds}${secureFlag}`;
}

export function buildClearSessionCookieHeader(request: Request): string {
  const secureFlag = isHttpsRequest(request) ? '; Secure' : '';
  return `${ADMIN_COOKIE_NAME}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secureFlag}`;
}

export async function isAdminAuthenticated(
  request: Request,
  env: PortalEnv
): Promise<{ configured: boolean; authenticated: boolean }> {
  const secrets = getAuthSecrets(env);
  if (!secrets) {
    return { configured: false, authenticated: false };
  }
  const cookieToken = parseCookie(request.headers.get('Cookie'), ADMIN_COOKIE_NAME);
  if (!cookieToken) {
    return { configured: true, authenticated: false };
  }
  const authenticated = await verifyAdminSessionToken(cookieToken, secrets.sessionSecret);
  return { configured: true, authenticated };
}

export async function requireAdminAuth(
  request: Request,
  env: PortalEnv
): Promise<{ ok: true } | { ok: false; response: Response }> {
  if (!['GET','HEAD','OPTIONS'].includes(request.method) && !isAllowedAdminOrigin(request)) {
    return {ok:false,response:errorResponse(403,'Origen no permitido.')};
  }
  const status = await isAdminAuthenticated(request, env);
  if (!status.configured) {
    return {
      ok: false,
      response: errorResponse(
        503,
        'Autenticación de administrador no configurada en el servidor.'
      ),
    };
  }
  if (!status.authenticated) {
    return {
      ok: false,
      response: errorResponse(401, 'Sesión de administrador requerida o expirada.'),
    };
  }
  return { ok: true };
}

export function isAllowedAdminOrigin(request:Request):boolean {
  if(request.headers.get('Sec-Fetch-Site')==='cross-site')return false;
  const origin=request.headers.get('Origin');
  if(origin===null)return true; // Non-browser API clients still require a valid session.
  return origin===new URL(request.url).origin;
}
