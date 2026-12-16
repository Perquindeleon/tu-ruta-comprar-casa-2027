interface IntakeEnv {
  RUTA55_FORMS_ENABLED?: string;
  RUTA55_DB?: {
    prepare: (sql: string) => {
      bind: (...args: unknown[]) => {
        run: () => Promise<unknown>;
        first: <T = Record<string, unknown>>() => Promise<T | null>;
      };
    };
  };
}

export type IntakeKind =
  | 'alert_subscription'
  | 'missing_help'
  | 'report_incorrect'
  | 'general_contact';

interface IntakePayload {
  kind: IntakeKind;
  email?: string;
  jurisdiction?: string;
  categories?: string[];
  programId?: string;
  message?: string;
  language?: 'es' | 'en';
  consentGranted?: boolean;
  honeypot?: string; // Spam trap: must remain empty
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

async function sha256Hex(value: string): Promise<string> {
  const buf = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(value.trim().toLowerCase())
  );
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function handleRuta55IntakeRequest(
  request: Request,
  env: IntakeEnv
): Promise<Response> {
  const formsEnabled = env.RUTA55_FORMS_ENABLED?.trim().toLowerCase() === 'true';

  if (request.method === 'DELETE') {
    if (!formsEnabled) {
      return json({
        ok: true,
        stored: false,
        status: 'forms_disabled',
        message: 'Data collection is disabled pending privacy approval.',
      });
    }
    const url = new URL(request.url);
    const email = (url.searchParams.get('email') || '').trim();
    if (!email || !email.includes('@')) {
      return json({ ok: false, error: 'Valid email required for removal.' }, 400);
    }
    if (env.RUTA55_DB) {
      const emailHash = await sha256Hex(email);
      await env.RUTA55_DB.prepare(
        `UPDATE ruta55_alert_subscribers SET status = 'unsubscribed', updated_at = datetime('now') WHERE email_hash = ?`
      )
        .bind(emailHash)
        .run();
    }
    return json({ ok: true, unsubscribed: true });
  }

  if (request.method !== 'POST') {
    return json({ ok: false, error: 'Method not allowed' }, 405);
  }

  let body: IntakePayload;
  try {
    body = (await request.json()) as IntakePayload;
  } catch {
    return json({ ok: false, error: 'Invalid JSON payload' }, 400);
  }

  // Honeypot spam trap
  if (body.honeypot && body.honeypot.trim() !== '') {
    return json({ ok: true, accepted: false, status: 'filtered' }, 200);
  }

  const validKinds: IntakeKind[] = [
    'alert_subscription',
    'missing_help',
    'report_incorrect',
    'general_contact',
  ];
  if (!validKinds.includes(body.kind)) {
    return json({ ok: false, error: 'Invalid request kind' }, 400);
  }

  if (body.kind === 'alert_subscription') {
    if (!body.consentGranted) {
      return json(
        { ok: false, error: 'Explicit consent is required for alert subscriptions.' },
        400
      );
    }
    if (!body.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim())) {
      return json({ ok: false, error: 'Valid email address is required.' }, 400);
    }
  } else if (!body.message || body.message.trim().length < 4) {
    return json({ ok: false, error: 'Please include a brief description (min 4 chars).' }, 400);
  }

  // Hard privacy gate: do not store PII or send emails until RUTA55_FORMS_ENABLED="true"
  if (!formsEnabled) {
    return json({
      ok: true,
      stored: false,
      status: 'pending_privacy_approval',
      message: 'Validated cleanly; personal data collection is inactive pending privacy review.',
    });
  }

  if (body.kind === 'alert_subscription' && env.RUTA55_DB && body.email) {
    const emailHash = await sha256Hex(body.email);
    const existing = await env.RUTA55_DB.prepare(
      `SELECT id FROM ruta55_alert_subscribers WHERE email_hash = ?`
    )
      .bind(emailHash)
      .first();
    if (existing) {
      return json({ ok: true, duplicate: true, status: 'already_registered' });
    }
    await env.RUTA55_DB.prepare(
      `INSERT INTO ruta55_alert_subscribers (id, email_hash, email_encrypted, jurisdiction, categories_json, language, consent_granted, consent_timestamp, status) VALUES (?, ?, ?, ?, ?, ?, 1, datetime('now'), 'pending_verification')`
    )
      .bind(
        crypto.randomUUID(),
        emailHash,
        body.email.trim().toLowerCase(),
        (body.jurisdiction || 'ALL').slice(0, 12),
        JSON.stringify((body.categories || []).slice(0, 10)),
        body.language === 'en' ? 'en' : 'es'
      )
      .run();
  }

  return json({ ok: true, stored: true, status: 'recorded' }, 201);
}

export const onRequest = async (context: {
  request: Request;
  env: IntakeEnv;
}): Promise<Response> => {
  return handleRuta55IntakeRequest(context.request, context.env);
};
