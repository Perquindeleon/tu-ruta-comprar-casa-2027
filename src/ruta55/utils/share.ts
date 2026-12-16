import { Ruta55Language } from '../types';
import { buildProgramDetailPath } from './routing';

/**
 * Generates clean shareable URLs that NEVER contain personal, financial,
 * health, or immigration query parameters.
 */
export function buildCleanProgramShareUrl(programId: string): string {
  const path = buildProgramDetailPath(programId);
  if (typeof window === 'undefined') return path;
  return `${window.location.origin}${path}`;
}

export function buildWhatsAppShareUrl(
  programName: string,
  programId: string,
  lang: Ruta55Language
): string {
  const url = buildCleanProgramShareUrl(programId);
  const text =
    lang === 'en'
      ? `Check out this 55+ assistance program on Your Path 55+ (Perquin de León): ${programName} — ${url}`
      : `Mira esta ayuda en Tu Ruta 55+ (Perquin de León): ${programName} — ${url}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function buildFacebookShareUrl(programId: string): string {
  const url = buildCleanProgramShareUrl(programId);
  return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
}
