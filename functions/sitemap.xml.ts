import { handleRuta55ProgramsGet, type Ruta55Env } from './lib/ruta55/programsHandler';
import type { ProgramsApiResponse } from '../src/ruta55/types';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export async function handleSitemapXml(request: Request, env: Ruta55Env): Promise<Response> {
  const origin = new URL(request.url).origin;
  const staticPaths = [
    '/', '/mi-historia', '/comprar-casa', '/plan-financiero-50',
    '/tu-ruta-55',
    '/tu-ruta-55/buscar',
    '/tu-ruta-55/explorar',
    '/tu-ruta-55/como-funciona',
  ];

  // Force production resolution so drafts/preview items are NEVER indexed
  const prodReq = new Request(`${origin}/api/ruta55/programs?force_production=1`, {
    method: 'GET',
  });
  const apiRes = await handleRuta55ProgramsGet(prodReq, env);
  const data = (await apiRes.json()) as ProgramsApiResponse;

  const programPaths = (data.programs || [])
    .filter((p) => !p.isDraft && p.editorialStatus !== 'BORRADOR')
    .map((p) => `/tu-ruta-55/programa/${encodeURIComponent(p.programId)}`);

  const allUrls = [...staticPaths, ...programPaths];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${allUrls
  .map(
    (p) => `  <url>
    <loc>${escapeXml(`https://perquindeleon.com${p}`)}</loc>
    <changefreq>weekly</changefreq>
  </url>`
  )
  .join('\n')}
</urlset>`;

  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
    },
  });
}

export const onRequestGet = async (context: {
  request: Request;
  env: Ruta55Env;
}): Promise<Response> => {
  return handleSitemapXml(context.request, context.env);
};
