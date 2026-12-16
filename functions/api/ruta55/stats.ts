import { verifyCloudflareAccessJwt } from '../../lib/ruta55/cfAccess';

interface StatsEnv {
  RUTA55_CF_ACCESS_ENABLED?: string;
  CF_ACCESS_TEAM_DOMAIN?: string;
  CF_ACCESS_AUD?: string;
}

export async function handleRuta55StatsRequest(
  request: Request,
  env: StatsEnv
): Promise<Response> {
  const url = new URL(request.url);
  const host = url.hostname.toLowerCase();
  const isLocal = host === 'localhost' || host === '127.0.0.1';

  if (!isLocal) {
    const enabled = env.RUTA55_CF_ACCESS_ENABLED === 'true';
    const teamDomain = env.CF_ACCESS_TEAM_DOMAIN?.trim() || '';
    const aud = env.CF_ACCESS_AUD?.trim() || '';
    const valid =
      enabled && teamDomain && aud
        ? await verifyCloudflareAccessJwt(request, teamDomain, aud)
        : false;
    if (!valid) {
      return new Response(JSON.stringify({ error: 'Forbidden' }), {
        status: 403,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store, private',
        },
      });
    }
  }

  const period = url.searchParams.get('period') || 'week';
  const validPeriod = period === 'day' || period === 'month' ? period : 'week';

  // Strictly aggregated, non-PII schema (no free-text queries, medical, financial, or immigration fields)
  return new Response(
    JSON.stringify({
      period: validPeriod,
      collectionActive: false,
      privacyMinimized: true,
      metrics: {
        visits: 0,
        estimatedUniqueVisitors: 0,
        topProgramsViewed: {},
        topCategoriesSearched: {},
        zeroResultSearches: 0,
        selectedJurisdictions: {},
        programsSaved: {},
        pdfDownloads: 0,
        officialAgencyClicks: {},
        advisorUsage: { started: 0, completed: 0 },
        languageSplit: { es: 0, en: 0 },
        campaignSources: {},
      },
    }),
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store, private',
      },
    }
  );
}

export const onRequestGet = async (context: {
  request: Request;
  env: StatsEnv;
}): Promise<Response> => {
  return handleRuta55StatsRequest(context.request, context.env);
};
