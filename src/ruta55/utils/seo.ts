import { RUTA55_CONFIG } from '../data/config';
import { ProgramRecord, Ruta55Language, Ruta55View } from '../types';

function upsertMetaTag(
  attribute: 'name' | 'property',
  key: string,
  content: string
): void {
  if (typeof document === 'undefined') return;
  let el = document.querySelector(`meta[${attribute}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attribute, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLinkTag(rel: string, href: string, hreflang?: string): void {
  if (typeof document === 'undefined') return;
  const selector = hreflang
    ? `link[rel="${rel}"][hreflang="${hreflang}"]`
    : `link[rel="${rel}"]:not([hreflang])`;
  let el = document.querySelector(selector);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    if (hreflang) el.setAttribute('hreflang', hreflang);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function upsertJsonLd(data: Record<string, unknown>): void {
  if (typeof document === 'undefined') return;
  const id = 'ruta55-jsonld';
  let el = document.getElementById(id) as HTMLScriptElement | null;
  if (!el) {
    el = document.createElement('script');
    el.id = id;
    el.type = 'application/ld+json';
    document.head.appendChild(el);
  }
  el.textContent = JSON.stringify(data);
}

export interface SeoParams {
  lang: Ruta55Language;
  view: Ruta55View;
  program?: ProgramRecord | null;
  isPreviewMode?: boolean;
}

export function applyRuta55Seo({
  lang,
  view,
  program,
  isPreviewMode = false,
}: SeoParams): void {
  if (typeof document === 'undefined') return;

  const isEn = lang === 'en';
  document.documentElement.lang = isEn ? 'en' : 'es';

  let title = isEn
    ? 'Your Path 55+ | Assistance & Benefits Directory — Perquin de León'
    : 'Tu Ruta 55+ | Directorio de Ayudas y Beneficios — Perquin de León';
  let description = isEn
    ? 'Discover free assistance programs for food, housing, healthcare, energy bills, and retirement for adults 55+ across the U.S. and Puerto Rico.'
    : 'Descubre programas gratuitos de ayuda para alimentos, vivienda, salud, electricidad y retiro para personas de 55 años o más en EE. UU. y Puerto Rico.';

  if (view === 'search') {
    title = isEn
      ? 'Search 55+ Benefits | Your Path 55+ — Perquin de León'
      : 'Buscar Ayudas 55+ | Tu Ruta 55+ — Perquin de León';
  } else if (view === 'favorites') {
    title = isEn
      ? 'Saved Programs | Your Path 55+ — Perquin de León'
      : 'Programas Guardados | Tu Ruta 55+ — Perquin de León';
  } else if (view === 'how-it-works') {
    title = isEn
      ? 'How It Works | Your Path 55+ — Perquin de León'
      : 'Cómo Funciona | Tu Ruta 55+ — Perquin de León';
  } else if (view === 'detail' && program) {
    title = `${program.nameOfficial} | ${isEn ? RUTA55_CONFIG.brandNameEn : RUTA55_CONFIG.brandNameEs}`;
    description = (isEn ? program.summaryEn || program.summaryEs : program.summaryEs) || description;
  }

  document.title = title;

  const pathname = typeof window !== 'undefined' ? window.location.pathname : '/tu-ruta-55';
  const currentUrl = `${RUTA55_CONFIG.publicOrigin}${pathname}`;

  upsertMetaTag('name', 'description', description);
  upsertMetaTag('property', 'og:type', 'website');
  upsertMetaTag('property', 'og:title', title);
  upsertMetaTag('property', 'og:description', description);
  upsertMetaTag('property', 'og:url', currentUrl);
  upsertMetaTag('property', 'og:image', `${RUTA55_CONFIG.publicOrigin}/ruta55-hero-1280.webp`);
  upsertMetaTag('name', 'twitter:card', 'summary_large_image');
  upsertMetaTag('name', 'twitter:title', title);
  upsertMetaTag('name', 'twitter:description', description);
  upsertMetaTag('name', 'twitter:image', `${RUTA55_CONFIG.publicOrigin}/ruta55-hero-1280.webp`);

  upsertLinkTag('canonical', currentUrl);
  upsertLinkTag('alternate', currentUrl, 'es');
  upsertLinkTag('alternate', currentUrl, 'en');
  upsertLinkTag('alternate', currentUrl, 'x-default');

  upsertJsonLd({
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: isEn ? RUTA55_CONFIG.brandNameEn : RUTA55_CONFIG.brandNameEs,
    url: `${RUTA55_CONFIG.publicOrigin}/tu-ruta-55`,
    inLanguage: ['es', 'en'],
    publisher: {
      '@type': 'Person',
      name: RUTA55_CONFIG.authorBrand,
    },
  });

  // Keep preview/drafts or local dev out of search engine indexes unless ?sim_prod=1 is active
  const searchParams =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const isSimProd = searchParams?.get('sim_prod') === '1';
  const isLocalHost =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1');

  if (!isSimProd && (isPreviewMode || program?.isDraft || isLocalHost)) {
    upsertMetaTag('name', 'robots', 'noindex, nofollow');
  } else {
    upsertMetaTag('name', 'robots', 'index, follow');
  }
}
