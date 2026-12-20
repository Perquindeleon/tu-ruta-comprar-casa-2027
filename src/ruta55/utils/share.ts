import { RUTA55_CONFIG } from '../data/config';
import { Ruta55Language } from '../types';
import { buildProgramDetailPath, setRuta55Territory } from './routing';

/**
 * Generates clean shareable URLs that NEVER contain personal, financial,
 * health, or immigration query parameters.
 */
export function buildCleanProgramShareUrl(programId: string, territory = ''): string {
  const path = buildProgramDetailPath(programId);
  const params = new URLSearchParams();
  setRuta55Territory(params, territory);
  if (typeof window !== 'undefined') {
    const host = window.location.hostname.toLowerCase();
    if (host.endsWith('.tu-ruta-comprar-casa-2027.pages.dev')) {
      if (new URLSearchParams(window.location.search).get('preview') === '1') {
        params.set('preview', '1');
      }
      return buildShareUrl(window.location.origin, path, params);
    }
    if (host.includes('preview') || host === 'localhost' || host === '127.0.0.1') {
      return buildShareUrl(RUTA55_CONFIG.publicOrigin, path, params);
    }
    return buildShareUrl(window.location.origin, path, params);
  }
  return buildShareUrl(RUTA55_CONFIG.publicOrigin, path, params);
}

function buildShareUrl(origin: string, path: string, params: URLSearchParams): string {
  const query = params.toString();
  return `${origin}${path}${query ? `?${query}` : ''}`;
}

export function buildWhatsAppShareUrl(
  programName: string,
  programId: string,
  lang: Ruta55Language,
  territory = ''
): string {
  const url = buildCleanProgramShareUrl(programId, territory);
  const text =
    lang === 'en'
      ? `Check out this 55+ assistance program on Your Path 55+ (Perquin de León): ${programName} — ${url}`
      : `Mira esta ayuda en Tu Ruta 55+ (Perquin de León): ${programName} — ${url}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function buildFacebookShareUrl(programId: string, territory = ''): string {
  const url = buildCleanProgramShareUrl(programId, territory);
  return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
}
