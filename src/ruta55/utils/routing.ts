import { RUTA55_CONFIG, US_JURISDICTIONS } from '../data/config';
import { Ruta55RouteMatch } from '../types';

export function normalizeRuta55Path(pathname: string): string {
  const cleaned = pathname.trim();
  if (!cleaned) return RUTA55_CONFIG.basePath;
  const withSlash = cleaned.startsWith('/') ? cleaned : `/${cleaned}`;
  const withoutTrailing = withSlash.replace(/\/+$/, '');
  return withoutTrailing || '/';
}

export function resolveRuta55Route(pathname: string): Ruta55RouteMatch {
  const normalized = normalizeRuta55Path(pathname);
  const lower = normalized.toLowerCase();

  if (lower === '/tu-ruta-55' || lower === '') {
    return { view: 'landing' };
  }
  if (lower === '/tu-ruta-55/buscar') {
    return { view: 'search' };
  }
  if (lower === '/tu-ruta-55/explorar') {
    return { view: 'explore' };
  }
  if (lower === '/tu-ruta-55/diagnostico') {
    return { view: 'diagnostic' };
  }
  if (lower === '/tu-ruta-55/resultados') {
    return { view: 'results' };
  }
  if (lower === '/tu-ruta-55/favoritos') {
    return { view: 'favorites' };
  }
  if (lower === '/tu-ruta-55/como-funciona') {
    return { view: 'how-it-works' };
  }
  if (lower === '/tu-ruta-55/admin') {
    return { view: 'admin' };
  }

  const detailMatch = /^\/tu-ruta-55\/programa\/([^/]+)$/i.exec(normalized);
  if (detailMatch && detailMatch[1]) {
    try {
      return {
        view: 'detail',
        programId: decodeURIComponent(detailMatch[1]).trim(),
      };
    } catch {
      return {
        view: 'detail',
        programId: detailMatch[1].trim(),
      };
    }
  }

  return { view: 'landing' };
}

export function buildProgramDetailPath(programId: string): string {
  return `${RUTA55_CONFIG.routes.programDetail}/${encodeURIComponent(programId)}`;
}

export function readRuta55Territory(search: string): string {
  const code = new URLSearchParams(search).get('territory')?.trim().toUpperCase();
  return US_JURISDICTIONS.find(jurisdiction => jurisdiction.code === code)?.code ?? '';
}

export function setRuta55Territory(params: URLSearchParams, territory: string): void {
  const code = territory.trim().toUpperCase();
  if (US_JURISDICTIONS.some(jurisdiction => jurisdiction.code === code)) {
    params.set('territory', code);
  } else {
    params.delete('territory');
  }
}
