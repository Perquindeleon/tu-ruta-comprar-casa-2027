import { verifyCloudflareAccessJwt } from '../../lib/ruta55/cfAccess';
import type { Ruta55D1Database } from './intake';

interface ContactsEnv {
  RUTA55_CF_ACCESS_ENABLED?: string;
  CF_ACCESS_TEAM_DOMAIN?: string;
  CF_ACCESS_AUD?: string;
  RUTA55_DB?: Ruta55D1Database;
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, private',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

function csvEscape(val: unknown): string {
  const s = String(val ?? '');
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export const onRequestGet = async (context: {
  request: Request;
  env: ContactsEnv;
}): Promise<Response> => {
  const { request, env } = context;

  const accessEnabled = env.RUTA55_CF_ACCESS_ENABLED?.trim().toLowerCase() === 'true';
  if (!accessEnabled || !env.CF_ACCESS_TEAM_DOMAIN || !env.CF_ACCESS_AUD) {
    return json(
      { ok: false, error: 'Private contacts export requires Cloudflare Access.' },
      403
    );
  }

  const authorized = await verifyCloudflareAccessJwt(
    request,
    env.CF_ACCESS_TEAM_DOMAIN,
    env.CF_ACCESS_AUD
  );
  if (!authorized) {
    return json({ ok: false, error: 'Unauthorized' }, 401);
  }

  if (!env.RUTA55_DB) {
    return json({ ok: false, error: 'Database RUTA55_DB is not configured.' }, 503);
  }

  const url = new URL(request.url);
  const format = url.searchParams.get('format')?.toLowerCase() === 'csv' ? 'csv' : 'json';

  const rowsRes = await env.RUTA55_DB.prepare(
    `SELECT
       ci.id AS interest_id,
       c.id AS contact_id,
       c.name,
       c.contact_masked,
       c.channel,
       ci.interest,
       ci.source_form,
       ci.source_path,
       ci.language,
       ci.status,
       ci.consent_granted,
       ci.consent_purpose,
       ci.consent_timestamp,
       ci.created_at
     FROM ruta55_contact_interests ci
     JOIN ruta55_contacts c ON c.id = ci.contact_id
     ORDER BY ci.created_at DESC
     LIMIT 500`
  )
    .bind()
    .all<Record<string, unknown>>();

  const rows = rowsRes.results || [];

  if (format === 'csv') {
    const headers = [
      'interest_id',
      'contact_id',
      'name',
      'contact_masked',
      'channel',
      'interest',
      'source_form',
      'source_path',
      'language',
      'status',
      'consent_granted',
      'consent_purpose',
      'consent_timestamp',
      'created_at',
    ];
    const lines = [
      headers.join(','),
      ...rows.map((r) => headers.map((h) => csvEscape(r[h])).join(',')),
    ];
    return new Response(lines.join('\r\n'), {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="ruta55-contacts-preview.csv"',
        'Cache-Control': 'no-store, private',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  }

  return json({
    ok: true,
    total: rows.length,
    contacts: rows,
  });
};
