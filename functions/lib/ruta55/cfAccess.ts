interface JwkKey {
  kid?: string;
  kty: string;
  n?: string;
  e?: string;
  alg?: string;
}

let cachedCerts: { url: string; expiresAt: number; keys: JwkKey[] } | null = null;

function base64UrlToUint8Array(b64url: string): Uint8Array {
  const b64 = b64url.replace(/-/g, '+').replace(/_/g, '/');
  const pad = b64.length % 4 === 0 ? '' : '='.repeat(4 - (b64.length % 4));
  const binary = atob(b64 + pad);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function extractCfAuthorizationCookie(cookieHeader: string | null): string {
  if (!cookieHeader) return '';
  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const [rawName, ...rest] = part.trim().split('=');
    if (rawName === 'CF_Authorization') {
      return rest.join('=').trim();
    }
  }
  return '';
}

async function getAccessPublicKeys(teamDomain: string): Promise<JwkKey[]> {
  const cleanDomain = teamDomain.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
  const certsUrl = `https://${cleanDomain}/cdn-cgi/access/certs`;
  const now = Date.now();
  if (cachedCerts && cachedCerts.url === certsUrl && now < cachedCerts.expiresAt) {
    return cachedCerts.keys;
  }

  const res = await fetch(certsUrl, { headers: { Accept: 'application/json' } });
  if (!res.ok) return [];
  const data = (await res.json()) as { keys?: JwkKey[] };
  const keys = Array.isArray(data.keys) ? data.keys : [];
  cachedCerts = { url: certsUrl, expiresAt: now + 10 * 60 * 1000, keys };
  return keys;
}

/**
 * Cryptographically verifies a Cloudflare Access JWT (`Cf-Access-Jwt-Assertion` or `CF_Authorization`).
 */
export async function verifyCloudflareAccessJwt(
  request: Request,
  teamDomain: string,
  expectedAud: string
): Promise<boolean> {
  const token =
    request.headers.get('Cf-Access-Jwt-Assertion')?.trim() ||
    extractCfAuthorizationCookie(request.headers.get('Cookie'));
  if (!token) return false;

  const segments = token.split('.');
  if (segments.length !== 3) return false;

  try {
    const header = JSON.parse(
      new TextDecoder().decode(base64UrlToUint8Array(segments[0]))
    ) as { kid?: string; alg?: string };
    const payload = JSON.parse(
      new TextDecoder().decode(base64UrlToUint8Array(segments[1]))
    ) as {
      aud?: string | string[];
      iss?: string;
      exp?: number;
      nbf?: number;
      email?: string;
    };

    if (header.alg !== 'RS256') return false;
    const nowSec = Math.floor(Date.now() / 1000);
    if (!payload.exp || payload.exp < nowSec) return false;
    if (typeof payload.nbf === 'number' && payload.nbf > nowSec + 60) return false;

    const cleanDomain = teamDomain.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
    if (!payload.iss || payload.iss.replace(/\/+$/, '') !== `https://${cleanDomain}`) {
      return false;
    }

    const audList = Array.isArray(payload.aud)
      ? payload.aud
      : payload.aud
        ? [payload.aud]
        : [];
    if (!audList.includes(expectedAud)) return false;

    const keys = await getAccessPublicKeys(teamDomain);
    const matchingKey = header.kid
      ? keys.find((k) => k.kid === header.kid)
      : keys[0];
    if (!matchingKey) return false;

    const cryptoKey = await crypto.subtle.importKey(
      'jwk',
      matchingKey as JsonWebKey,
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['verify']
    );

    const signingInput = new TextEncoder().encode(`${segments[0]}.${segments[1]}`);
    const sig = base64UrlToUint8Array(segments[2]);
    return await crypto.subtle.verify(
      'RSASSA-PKCS1-v1_5',
      cryptoKey,
      sig.buffer as ArrayBuffer,
      signingInput
    );
  } catch {
    return false;
  }
}
