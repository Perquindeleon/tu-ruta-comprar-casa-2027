export const siteOrigin = 'https://perquindeleon.com';

const pages: Record<string, [string, string, string, string]> = {
  '/': ['Perquin de León | Educación financiera gratuita', 'Perquin de León | Free financial education',
    'Explora herramientas gratuitas para buscar ayudas, comprar casa y organizar tus finanzas en español e inglés.',
    'Explore free tools to find benefits, buy a home and manage your finances in English and Spanish.'],
  '/mi-historia': ['Mi historia | Perquin de León', 'My story | Perquin de León',
    'Desde Monte Plata hasta Puerto Rico, conoce la historia familiar y las lecciones financieras de Perquin de León.',
    'From Monte Plata to Puerto Rico, discover Perquin de León’s family story and financial lessons.'],
  '/comprar-casa': ['Tu Ruta a Casa | Perquin de León', 'Tu Ruta a Casa | Perquin de León',
    'Estima el pago hipotecario, calcula los gastos de cierre y evalúa si estás listo para comprar una casa.',
    'Estimate your mortgage payment and closing costs and see if you are ready to buy a home.'],
  '/plan-financiero-50': ['Tu Ruta Financiera | Perquin de León', 'Tu Ruta Financiera | Perquin de León',
    'Evalúa tus ahorros, gastos y deudas para saber cuánto tiempo podrías vivir sin salario y preparar tu plan de acción.',
    'Assess savings, expenses and debt to see how long you could live without a paycheck and prepare an action plan.'],
  '/tu-ruta-55': ['Tu Ruta 55+ | Perquin de León', 'Your Path 55+ | Perquin de León',
    'Busca programas de ayuda para personas de 55 años o más y sus familias en Estados Unidos y Puerto Rico.',
    'Find assistance programs for people aged 55 and older and their families in the United States and Puerto Rico.'],
};
export function pageSeo(path: string, en = false) {
  const key = path.replace(/\/+$/, '') || '/';
  if (!Object.hasOwn(pages, key)) return;
  const info = pages[key];
  const title = info[en ? 1 : 0];
  const description = info[en ? 3 : 2];
  const url = siteOrigin + key;
  const image = siteOrigin + (key === '/tu-ruta-55' ? '/ruta55-hero-1280.webp' : '/perquin-portrait.webp');
  return { title, url, tags: {
    description, 'og:title': title, 'og:description': description, 'og:url': url, 'og:image': image,
    'twitter:title': title, 'twitter:description': description, 'twitter:image': image,
  } };
}
