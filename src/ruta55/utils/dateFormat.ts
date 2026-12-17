import type { Ruta55Language } from '../types';

export function formatLocalizedDate(
  rawDate: string | undefined | null,
  lang: Ruta55Language
): string {
  if (!rawDate || !rawDate.trim()) return '';
  const clean = rawDate.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(clean);
  if (!match) return clean;

  const year = Number.parseInt(match[1], 10);
  const month = Number.parseInt(match[2], 10) - 1;
  const day = Number.parseInt(match[3], 10);
  const date = new Date(Date.UTC(year, month, day));

  if (Number.isNaN(date.getTime())) return clean;

  return new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'es-ES', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}
