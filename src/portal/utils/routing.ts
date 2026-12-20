export type AppRoute =
  | 'formulario'
  | 'privacidad'
  | 'panel'
  | 'propuesta'
  | 'plan50'
  | 'ruta55'
  | 'story'
  | 'buyer'
  | 'not_found';

export function normalizePathname(pathname: string): string {
  const cleaned = pathname.trim().toLowerCase();
  if (!cleaned) return '/';
  const withLeadingSlash = cleaned.startsWith('/') ? cleaned : `/${cleaned}`;
  const withoutTrailing = withLeadingSlash.replace(/\/+$/, '');
  return withoutTrailing === '' ? '/' : withoutTrailing;
}

/**
 * Extracts the proposal token from `/propuesta/<token>` while preserving
 * exact token casing (Base64URL tokens are case-sensitive in SQLite/D1).
 */
export function extractProposalToken(pathname: string): string | null {
  const trimmed = pathname.trim();
  if (!trimmed) return null;
  const withLeadingSlash = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  const withoutTrailing = withLeadingSlash.replace(/\/+$/, '');
  const match = /^\/propuesta\/([^/]+)$/i.exec(withoutTrailing);
  if (!match) return null;
  const rawToken = match[1];
  try {
    const decoded = decodeURIComponent(rawToken).trim();
    return decoded.length > 0 ? decoded : null;
  } catch {
    const fallback = rawToken.trim();
    return fallback.length > 0 ? fallback : null;
  }
}

export function resolveAppRoute(pathname: string): AppRoute {
  const normalized = normalizePathname(pathname);
  if (normalized === '/mi-historia') return 'story';
  if (normalized === '/formulario') return 'formulario';
  if (normalized === '/privacidad') return 'privacidad';
  if (normalized === '/panel') return 'panel';
  if (normalized === '/propuesta') return 'propuesta';
  if (normalized === '/plan-financiero-50' || normalized === '/plan-financiero') {
    return 'plan50';
  }
  if (
    normalized === '/tu-ruta-55' ||
    normalized.startsWith('/tu-ruta-55/') ||
    normalized === '/55' ||
    normalized.startsWith('/55/')
  ) {
    return 'ruta55';
  }
  if (
    normalized === '/' ||
    normalized === '/comprar-casa' ||
    normalized.startsWith('/comprar-casa/') ||
    normalized === '/incentivos-florida' ||
    normalized.startsWith('/incentivos-florida/')
  ) {
    return 'buyer';
  }
  if (extractProposalToken(pathname) !== null) return 'propuesta';
  if (/^\/propuesta\/[^/]+$/i.test(normalized)) return 'propuesta';
  return 'not_found';
}
