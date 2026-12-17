import { verifyCloudflareAccessJwt } from '../../lib/ruta55/cfAccess';
import type { Ruta55D1Database } from './intake';

interface StatsEnv {
  RUTA55_CF_ACCESS_ENABLED?: string;
  CF_ACCESS_TEAM_DOMAIN?: string;
  CF_ACCESS_AUD?: string;
  RUTA55_STATS_ENABLED?: string;
  RUTA55_DB?: Ruta55D1Database;
}

const ALLOWED_METRIC_TYPES = new Set([
  'visit',
  'program_view',
  'category_search',
  'zero_result_category',
  'jurisdiction',
  'pdf_download',
  'program_save',
  'official_click',
  'advisor_start',
  'advisor_complete',
  'language',
  'campaign',
]);

function jsonReply(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, private',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

function sanitizeMetricKey(raw: unknown): string {
  const cleaned = String(raw ?? '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 48);
  return cleaned || 'unknown';
}

function computeDateWindow(url: URL): {
  period: 'day' | 'week' | 'month';
  from: string;
  to: string;
} {
  const p = url.searchParams.get('period');
  const period = p === 'day' || p === 'month' ? p : 'week';
  const isoDateRe = /^\d{4}-\d{2}-\d{2}$/;
  const today = new Date().toISOString().slice(0, 10);
  const paramTo = url.searchParams.get('to') || '';
  const paramFrom = url.searchParams.get('from') || '';

  const to = isoDateRe.test(paramTo) ? paramTo : today;
  if (isoDateRe.test(paramFrom)) {
    return { period, from: paramFrom, to };
  }

  const d = new Date(`${to}T00:00:00Z`);
  const daysBack = period === 'day' ? 0 : period === 'week' ? 6 : 29;
  d.setUTCDate(d.getUTCDate() - daysBack);
  return { period, from: d.toISOString().slice(0, 10), to };
}

export async function handleRuta55StatsRequest(
  request: Request,
  env: StatsEnv
): Promise<Response> {
  const statsEnabled = env.RUTA55_STATS_ENABLED?.trim().toLowerCase() === 'true';

  if (request.method === 'POST') {
    if (!statsEnabled) {
      return jsonReply({
        ok: true,
        recorded: false,
        collectionActive: false,
        privacyMinimized: true,
      });
    }
    if (!env.RUTA55_DB) {
      return jsonReply(
        { ok: false, recorded: false, error: 'Database RUTA55_DB is not configured.' },
        503
      );
    }

    let body: { metricType?: string; metricKey?: string; statDate?: string };
    try {
      body = (await request.json()) as {
        metricType?: string;
        metricKey?: string;
        statDate?: string;
      };
    } catch {
      return jsonReply({ ok: false, error: 'Invalid JSON payload' }, 400);
    }

    const metricType = String(body.metricType ?? '').trim();
    if (!ALLOWED_METRIC_TYPES.has(metricType)) {
      return jsonReply({ ok: false, error: 'Unsupported metricType' }, 400);
    }

    const metricKey = sanitizeMetricKey(body.metricKey);
    const statDate =
      body.statDate && /^\d{4}-\d{2}-\d{2}$/.test(body.statDate)
        ? body.statDate
        : new Date().toISOString().slice(0, 10);

    const writeRes = await env.RUTA55_DB.prepare(
      `INSERT INTO ruta55_stats_daily (stat_date, metric_type, metric_key, count)
       VALUES (?, ?, ?, 1)
       ON CONFLICT(stat_date, metric_type, metric_key)
       DO UPDATE SET count = count + 1, updated_at = datetime('now')`
    )
      .bind(statDate, metricType, metricKey)
      .run();

    if (writeRes.success === false) {
      return jsonReply({ ok: false, recorded: false, error: 'Stats write failed' }, 500);
    }
    return jsonReply({ ok: true, recorded: true, statDate, metricType, metricKey }, 201);
  }

  if (request.method !== 'GET') {
    return jsonReply({ error: 'Method not allowed' }, 405);
  }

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
      return jsonReply({ error: 'Forbidden' }, 403);
    }
  }

  const { period, from, to } = computeDateWindow(url);
  const topProgramsViewed: Record<string, number> = {};
  const topCategoriesSearched: Record<string, number> = {};
  const zeroResultCategories: Record<string, number> = {};
  const selectedJurisdictions: Record<string, number> = {};
  const programsSaved: Record<string, number> = {};
  const officialAgencyClicks: Record<string, number> = {};
  const campaignSources: Record<string, number> = {};
  const languageSplit: Record<string, number> = { es: 0, en: 0 };
  const dailyMap = new Map<
    string,
    { date: string; visits: number; pdfDownloads: number; saves: number; officialClicks: number }
  >();

  let visits = 0;
  let pdfDownloads = 0;
  let advisorStarted = 0;
  let advisorCompleted = 0;
  let confirmedSubscriptions = 0;
  let pendingRequests = 0;
  let previousPeriodVisits = 0;

  if (env.RUTA55_DB) {
    const queryRes = await env.RUTA55_DB.prepare(
      `SELECT stat_date, metric_type, metric_key, count FROM ruta55_stats_daily WHERE stat_date >= ? AND stat_date <= ? ORDER BY stat_date ASC`
    )
      .bind(from, to)
      .all<{
        stat_date: string;
        metric_type: string;
        metric_key: string;
        count: number;
      }>();

    for (const row of queryRes.results ?? []) {
      const c = Number(row.count) || 0;
      const dayEntry = dailyMap.get(row.stat_date) ?? {
        date: row.stat_date,
        visits: 0,
        pdfDownloads: 0,
        saves: 0,
        officialClicks: 0,
      };

      switch (row.metric_type) {
        case 'visit':
          visits += c;
          dayEntry.visits += c;
          break;
        case 'pdf_download':
          pdfDownloads += c;
          dayEntry.pdfDownloads += c;
          break;
        case 'program_view':
          topProgramsViewed[row.metric_key] = (topProgramsViewed[row.metric_key] ?? 0) + c;
          break;
        case 'category_search':
          topCategoriesSearched[row.metric_key] =
            (topCategoriesSearched[row.metric_key] ?? 0) + c;
          break;
        case 'zero_result_category':
          zeroResultCategories[row.metric_key] =
            (zeroResultCategories[row.metric_key] ?? 0) + c;
          break;
        case 'jurisdiction':
          selectedJurisdictions[row.metric_key] =
            (selectedJurisdictions[row.metric_key] ?? 0) + c;
          break;
        case 'program_save':
          programsSaved[row.metric_key] = (programsSaved[row.metric_key] ?? 0) + c;
          dayEntry.saves += c;
          break;
        case 'official_click':
          officialAgencyClicks[row.metric_key] =
            (officialAgencyClicks[row.metric_key] ?? 0) + c;
          dayEntry.officialClicks += c;
          break;
        case 'advisor_start':
          advisorStarted += c;
          break;
        case 'advisor_complete':
          advisorCompleted += c;
          break;
        case 'language':
          languageSplit[row.metric_key] = (languageSplit[row.metric_key] ?? 0) + c;
          break;
        case 'campaign':
          campaignSources[row.metric_key] = (campaignSources[row.metric_key] ?? 0) + c;
          break;
      }

      dailyMap.set(row.stat_date, dayEntry);
    }

    try {
      const subRow = await env.RUTA55_DB.prepare(
        `SELECT COUNT(*) as total FROM ruta55_alert_subscribers WHERE status = 'active'`
      )
        .bind()
        .first<{ total?: number }>();
      confirmedSubscriptions = Number(subRow?.total) || 0;

      const missRow = await env.RUTA55_DB.prepare(
        `SELECT COUNT(*) as total FROM ruta55_missing_help_requests WHERE status = 'new'`
      )
        .bind()
        .first<{ total?: number }>();
      const repRow = await env.RUTA55_DB.prepare(
        `SELECT COUNT(*) as total FROM ruta55_incorrect_reports WHERE status = 'new'`
      )
        .bind()
        .first<{ total?: number }>();
      const msgRow = await env.RUTA55_DB.prepare(
        `SELECT COUNT(*) as total FROM ruta55_contact_messages WHERE status = 'new'`
      )
        .bind()
        .first<{ total?: number }>();
      pendingRequests =
        (Number(missRow?.total) || 0) +
        (Number(repRow?.total) || 0) +
        (Number(msgRow?.total) || 0);

      const fromMs = new Date(`${from}T00:00:00Z`).getTime();
      const toMs = new Date(`${to}T00:00:00Z`).getTime();
      const spanDays = Math.max(1, Math.round((toMs - fromMs) / 86400000) + 1);
      const prevTo = new Date(fromMs - 86400000).toISOString().slice(0, 10);
      const prevFrom = new Date(fromMs - spanDays * 86400000).toISOString().slice(0, 10);
      const prevRow = await env.RUTA55_DB.prepare(
        `SELECT SUM(count) as total FROM ruta55_stats_daily WHERE metric_type = 'visit' AND stat_date >= ? AND stat_date <= ?`
      )
        .bind(prevFrom, prevTo)
        .first<{ total?: number }>();
      previousPeriodVisits = Number(prevRow?.total) || 0;
    } catch {
      // Ignore if auxiliary tables are not present in minimal test DB mocks
    }
  }

  const growthPct =
    previousPeriodVisits > 0
      ? Math.round(((visits - previousPeriodVisits) / previousPeriodVisits) * 100)
      : null;

  return jsonReply({
    period,
    from,
    to,
    collectionActive: statsEnabled,
    databaseConnected: Boolean(env.RUTA55_DB),
    privacyMinimized: true,
    dailySeries: Array.from(dailyMap.values()),
    metrics: {
      visits,
      previousPeriodVisits,
      growthPct,
      confirmedSubscriptions,
      pendingRequests,
      topProgramsViewed,
      topCategoriesSearched,
      zeroResultCategories,
      selectedJurisdictions,
      programsSaved,
      pdfDownloads,
      officialAgencyClicks,
      advisorUsage: { started: advisorStarted, completed: advisorCompleted },
      languageSplit,
      campaignSources,
    },
  });
}

export const onRequest = async (context: {
  request: Request;
  env: StatsEnv;
}): Promise<Response> => {
  return handleRuta55StatsRequest(context.request, context.env);
};
