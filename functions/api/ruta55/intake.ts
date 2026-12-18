import {
  sendTransactionalEmail,
  type EmailConfigEnv,
} from '../../lib/ruta55/emailService';

export interface D1PreparedStatement {
  bind: (...args: unknown[]) => {
    run: () => Promise<{ success?: boolean; meta?: { changes?: number } }>;
    first: <T = Record<string, unknown>>() => Promise<T | null>;
    all: <T = Record<string, unknown>>() => Promise<{ results?: T[] }>;
  };
}

export interface Ruta55D1Database {
  prepare: (sql: string) => D1PreparedStatement;
}

interface IntakeEnv extends EmailConfigEnv {
  RUTA55_FORMS_ENABLED?: string;
  RUTA55_CF_ACCESS_ENABLED?: string;
  RUTA55_EMAIL_ENCRYPTION_KEY?: string;
  ADMIN_SESSION_SECRET?: string;
  RUTA55_DB?: Ruta55D1Database;
}

export type IntakeKind =
  | 'lead_capture'
  | 'alert_subscription'
  | 'missing_help'
  | 'report_incorrect'
  | 'general_contact';

export type LeadInterest =
  | 'guia_55_plus'
  | 'realtor_alerts'
  | 'newsletter'
  | 'general_alerts';

interface IntakePayload {
  kind: IntakeKind;
  name?: string;
  contact?: string;
  email?: string;
  phone?: string;
  channel?: 'email' | 'phone';
  interest?: LeadInterest;
  sourceForm?: string;
  sourcePath?: string;
  consentPurpose?: string;
  jurisdiction?: string;
  categories?: string[];
  programId?: string;
  topic?: string;
  message?: string;
  language?: 'es' | 'en';
  consentGranted?: boolean;
  honeypot?: string; // Spam trap: must remain empty
}

function normalizeAndValidateContact(body: IntakePayload): {
  normalized: string;
  masked: string;
  channel: 'email' | 'phone';
} | null {
  const raw = (body.contact || body.email || body.phone || '').trim();
  if (!raw) return null;

  if (raw.includes('@')) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw)) return null;
    const lower = raw.toLowerCase();
    const [local, domain] = lower.split('@');
    const maskedLocal =
      local.length <= 2 ? `${local[0] || '*'}*` : `${local.slice(0, 2)}***`;
    return {
      normalized: lower,
      masked: `${maskedLocal}@${domain}`,
      channel: 'email',
    };
  }

  const digits = raw.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) return null;
  const masked = `***-***-${digits.slice(-4)}`;
  return {
    normalized: digits,
    masked,
    channel: 'phone',
  };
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

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

async function encryptEmailAesGcm(plaintextEmail: string, rawKey: string): Promise<string> {
  const keyHash = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(rawKey)
  );
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyHash,
    { name: 'AES-GCM' },
    false,
    ['encrypt']
  );
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipherBuf = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    cryptoKey,
    new TextEncoder().encode(plaintextEmail.trim().toLowerCase())
  );
  return `v1:${toBase64(iv)}:${toBase64(new Uint8Array(cipherBuf))}`;
}

export async function handleRuta55IntakeRequest(
  request: Request,
  env: IntakeEnv
): Promise<Response> {
  const formsEnabled = env.RUTA55_FORMS_ENABLED?.trim().toLowerCase() === 'true';

  // Double opt-in confirmation endpoint: GET /api/ruta55/intake?confirm=<token>
  if (request.method === 'GET') {
    if (!formsEnabled) {
      return json({
        ok: true,
        confirmed: false,
        status: 'forms_disabled',
      });
    }
    if (!env.RUTA55_DB) {
      return json({ ok: false, error: 'Database RUTA55_DB is not configured.' }, 503);
    }
    const token = (new URL(request.url).searchParams.get('confirm') || '').trim();
    if (token.length < 16) {
      return json({ ok: false, error: 'Invalid confirmation token.' }, 400);
    }
    const tokenHash = await sha256Hex(token);
    const res = await env.RUTA55_DB.prepare(
      `UPDATE ruta55_alert_subscribers
       SET status = 'active', confirmation_token_hash = NULL, updated_at = datetime('now')
       WHERE confirmation_token_hash = ? AND status = 'pending_verification'`
    )
      .bind(tokenHash)
      .run();
    if (res.success === false) {
      return json({ ok: false, error: 'Confirmation update failed.' }, 500);
    }
    if ((res.meta?.changes ?? 0) < 1) {
      return json({ ok: false, confirmed: false, error: 'Token invalid or already used.' }, 404);
    }
    return json({ ok: true, confirmed: true, status: 'active' });
  }

  if (request.method === 'DELETE') {
    if (!formsEnabled) {
      return json({
        ok: true,
        stored: false,
        status: 'forms_disabled',
        message: 'Data collection is disabled pending privacy approval.',
      });
    }
    if (!env.RUTA55_DB) {
      return json(
        { ok: false, stored: false, error: 'Database RUTA55_DB is not configured.' },
        503
      );
    }
    const url = new URL(request.url);
    const email = (url.searchParams.get('email') || '').trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return json({ ok: false, error: 'Valid email required for removal.' }, 400);
    }
    const emailHash = await sha256Hex(email);
    const res = await env.RUTA55_DB.prepare(
      `UPDATE ruta55_alert_subscribers SET status = 'unsubscribed', email_encrypted = 'REDACTED', updated_at = datetime('now') WHERE email_hash = ?`
    )
      .bind(emailHash)
      .run();
    if (res.success === false) {
      return json({ ok: false, error: 'Failed to process removal request.' }, 500);
    }
    const emailResult = await sendTransactionalEmail(env, {
      to: email,
      fromKind: 'alerts',
      template: 'unsubscribe_confirmation',
      lang: 'es',
      params: {},
    });
    return json({
      ok: true,
      unsubscribed: true,
      changes: res.meta?.changes ?? 0,
      emailSent: emailResult.sent,
    });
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

  if (body.honeypot && body.honeypot.trim() !== '') {
    return json({ ok: true, accepted: false, stored: false, status: 'filtered' }, 200);
  }

  const validKinds: IntakeKind[] = [
    'lead_capture',
    'alert_subscription',
    'missing_help',
    'report_incorrect',
    'general_contact',
  ];
  if (!validKinds.includes(body.kind)) {
    return json({ ok: false, error: 'Invalid request kind' }, 400);
  }

  if (body.kind === 'lead_capture') {
    if (!body.consentGranted) {
      return json(
        { ok: false, error: 'Explicit consent is required.' },
        400
      );
    }
    const parsedContact = normalizeAndValidateContact(body);
    if (!parsedContact) {
      return json(
        { ok: false, error: 'Valid email or 10-digit phone number is required.' },
        400
      );
    }
    const validInterests: LeadInterest[] = [
      'guia_55_plus',
      'realtor_alerts',
      'newsletter',
      'general_alerts',
    ];
    if (!body.interest || !validInterests.includes(body.interest)) {
      return json({ ok: false, error: 'Valid interest is required.' }, 400);
    }
  } else if (body.kind === 'alert_subscription') {
    if (!body.consentGranted) {
      return json(
        { ok: false, error: 'Explicit consent is required for alert subscriptions.' },
        400
      );
    }
    if (!body.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim())) {
      return json({ ok: false, error: 'Valid email address is required.' }, 400);
    }
  } else {
    const content = (body.message || body.topic || '').trim();
    if (content.length < 4 || content.length > 1000) {
      return json(
        { ok: false, error: 'Please include a brief description (4 to 1000 chars).' },
        400
      );
    }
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

  // Never claim stored:true without a real RUTA55_DB write
  if (!env.RUTA55_DB) {
    return json(
      { ok: false, stored: false, error: 'Database RUTA55_DB is not configured.' },
      503
    );
  }

  const lang = body.language === 'en' ? 'en' : 'es';

  try {
    if (body.kind === 'lead_capture') {
      const parsedContact = normalizeAndValidateContact(body)!;
      const isPreviewEnv = env.RUTA55_CF_ACCESS_ENABLED?.trim().toLowerCase() === 'true';
      const encKey = (
        env.RUTA55_EMAIL_ENCRYPTION_KEY ||
        (isPreviewEnv ? env.ADMIN_SESSION_SECRET : '') ||
        ''
      ).trim();
      if (!encKey) {
        return json(
          { ok: false, stored: false, error: 'Encryption key not configured.' },
          503
        );
      }
      const contactHash = await sha256Hex(parsedContact.normalized);
      const encryptedContact = await encryptEmailAesGcm(parsedContact.normalized, encKey);
      const safeName = (body.name || '').trim().slice(0, 120);
      const candidateContactId = crypto.randomUUID();

      const contactWrite = await env.RUTA55_DB.prepare(
        `INSERT INTO ruta55_contacts (id, name, contact_hash, contact_encrypted, contact_masked, channel, language)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(contact_hash) DO UPDATE SET
           name = CASE WHEN excluded.name != '' THEN excluded.name ELSE ruta55_contacts.name END,
           language = excluded.language,
           updated_at = datetime('now')`
      )
        .bind(
          candidateContactId,
          safeName,
          contactHash,
          encryptedContact,
          parsedContact.masked,
          parsedContact.channel,
          lang
        )
        .run();

      if (contactWrite.success === false) {
        return json({ ok: false, stored: false, error: 'Contact upsert failed.' }, 500);
      }

      const contactRow = await env.RUTA55_DB.prepare(
        `SELECT id FROM ruta55_contacts WHERE contact_hash = ?`
      )
        .bind(contactHash)
        .first<{ id: string }>();

      if (!contactRow?.id) {
        return json({ ok: false, stored: false, error: 'Contact verification failed.' }, 500);
      }

      const interest = body.interest!;
      const existingInterest = await env.RUTA55_DB.prepare(
        `SELECT id, status FROM ruta55_contact_interests WHERE contact_id = ? AND interest = ?`
      )
        .bind(contactRow.id, interest)
        .first<{ id: string; status: string }>();

      if (existingInterest && existingInterest.status !== 'baja') {
        // Deduplicate silently in D1 without revealing DB membership or internal IDs publicly
        return json(
          {
            ok: true,
            accepted: true,
            status: 'registrada_pendiente_entrega',
            deliveryPending: true,
          },
          200
        );
      }

      const interestId = existingInterest?.id || crypto.randomUUID();
      const sourceForm = (body.sourceForm || interest).trim().slice(0, 64);
      const sourcePath = (body.sourcePath || '/').trim().slice(0, 120);
      const consentPurpose = (body.consentPurpose || interest).trim().slice(0, 160);

      const interestWrite = await env.RUTA55_DB.prepare(
        `INSERT INTO ruta55_contact_interests (id, contact_id, interest, source_form, source_path, language, status, consent_granted, consent_purpose, consent_timestamp)
         VALUES (?, ?, ?, ?, ?, ?, 'registrada_pendiente_entrega', 1, ?, datetime('now'))
         ON CONFLICT(contact_id, interest) DO UPDATE SET
           source_form = excluded.source_form,
           source_path = excluded.source_path,
           language = excluded.language,
           status = 'registrada_pendiente_entrega',
           consent_granted = 1,
           consent_purpose = excluded.consent_purpose,
           consent_timestamp = datetime('now'),
           updated_at = datetime('now')`
      )
        .bind(
          interestId,
          contactRow.id,
          interest,
          sourceForm,
          sourcePath,
          lang,
          consentPurpose
        )
        .run();

      if (interestWrite.success === false || (interestWrite.meta?.changes ?? 1) < 1) {
        return json({ ok: false, stored: false, error: 'Interest write failed.' }, 500);
      }

      const verified = await env.RUTA55_DB.prepare(
        `SELECT id, status, created_at FROM ruta55_contact_interests WHERE id = ?`
      )
        .bind(interestId)
        .first<{ id: string; status: string; created_at: string }>();

      if (!verified?.id) {
        return json({ ok: false, stored: false, error: 'Interest verification failed.' }, 500);
      }

      return json(
        {
          ok: true,
          accepted: true,
          status: verified.status,
          deliveryPending: true,
        },
        201
      );
    }

    if (body.kind === 'alert_subscription') {
      const encKey = env.RUTA55_EMAIL_ENCRYPTION_KEY?.trim();
      if (!encKey) {
        return json(
          { ok: false, stored: false, error: 'Encryption key not configured.' },
          503
        );
      }
      const emailHash = await sha256Hex(body.email!);
      const existing = await env.RUTA55_DB.prepare(
        `SELECT id, status FROM ruta55_alert_subscribers WHERE email_hash = ?`
      )
        .bind(emailHash)
        .first<{ id: string; status: string }>();
      if (existing && existing.status !== 'unsubscribed') {
        return json({
          ok: true,
          stored: false,
          duplicate: true,
          status: 'already_registered',
        });
      }

      const encryptedEmail = await encryptEmailAesGcm(body.email!, encKey);
      const confirmationToken = crypto.randomUUID();
      const confirmationHash = await sha256Hex(confirmationToken);

      const writeRes = await env.RUTA55_DB.prepare(
        `INSERT INTO ruta55_alert_subscribers (id, email_hash, email_encrypted, jurisdiction, categories_json, language, consent_granted, consent_timestamp, confirmation_token_hash, status)
         VALUES (?, ?, ?, ?, ?, ?, 1, datetime('now'), ?, 'pending_verification')
         ON CONFLICT(email_hash) DO UPDATE SET
           email_encrypted = excluded.email_encrypted,
           jurisdiction = excluded.jurisdiction,
           categories_json = excluded.categories_json,
           language = excluded.language,
           consent_granted = 1,
           consent_timestamp = datetime('now'),
           confirmation_token_hash = excluded.confirmation_token_hash,
           status = 'pending_verification',
           updated_at = datetime('now')`
      )
        .bind(
          crypto.randomUUID(),
          emailHash,
          encryptedEmail,
          (body.jurisdiction || 'ALL').slice(0, 12),
          JSON.stringify((body.categories || []).slice(0, 10)),
          lang,
          confirmationHash
        )
        .run();

      if (writeRes.success === false || (writeRes.meta?.changes ?? 1) < 1) {
        return json({ ok: false, stored: false, error: 'Database write failed.' }, 500);
      }
      const baseUrl = (env.PUBLIC_BASE_URL || new URL(request.url).origin).replace(/\/+$/, '');
      const emailResult = await sendTransactionalEmail(env, {
        to: body.email!,
        fromKind: 'alerts',
        template: 'subscription_confirmation',
        lang,
        params: {
          confirmUrl: `${baseUrl}/api/ruta55/intake?confirm=${encodeURIComponent(confirmationToken)}`,
          unsubscribeUrl: `${baseUrl}/api/ruta55/intake?email=${encodeURIComponent(body.email!)}`,
          jurisdiction: body.jurisdiction,
        },
      });
      return json(
        {
          ok: true,
          stored: true,
          status: 'pending_verification',
          emailSent: emailResult.sent,
        },
        201
      );
    }

    if (body.kind === 'missing_help') {
      const writeRes = await env.RUTA55_DB.prepare(
        `INSERT INTO ruta55_missing_help_requests (id, jurisdiction, category, topic, language) VALUES (?, ?, ?, ?, ?)`
      )
        .bind(
          crypto.randomUUID(),
          (body.jurisdiction || '').slice(0, 12),
          (body.categories?.[0] || '').slice(0, 64),
          (body.topic || body.message || '').trim().slice(0, 300),
          lang
        )
        .run();
      if (writeRes.success === false || (writeRes.meta?.changes ?? 1) < 1) {
        return json({ ok: false, stored: false, error: 'Database write failed.' }, 500);
      }
      return json({ ok: true, stored: true, status: 'recorded' }, 201);
    }

    if (body.kind === 'report_incorrect') {
      const writeRes = await env.RUTA55_DB.prepare(
        `INSERT INTO ruta55_incorrect_reports (id, program_id, jurisdiction, description, language) VALUES (?, ?, ?, ?, ?)`
      )
        .bind(
          crypto.randomUUID(),
          (body.programId || '').slice(0, 48),
          (body.jurisdiction || '').slice(0, 12),
          (body.message || '').trim().slice(0, 1000),
          lang
        )
        .run();
      if (writeRes.success === false || (writeRes.meta?.changes ?? 1) < 1) {
        return json({ ok: false, stored: false, error: 'Database write failed.' }, 500);
      }
      return json({ ok: true, stored: true, status: 'recorded' }, 201);
    }

    // general_contact
    let encryptedReply: string | null = null;
    if (body.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim())) {
      const encKey = env.RUTA55_EMAIL_ENCRYPTION_KEY?.trim();
      if (!encKey) {
        return json(
          { ok: false, stored: false, error: 'Encryption key not configured.' },
          503
        );
      }
      encryptedReply = await encryptEmailAesGcm(body.email, encKey);
    }
    const writeRes = await env.RUTA55_DB.prepare(
      `INSERT INTO ruta55_contact_messages (id, topic, message, reply_email_encrypted, consent_granted, language) VALUES (?, ?, ?, ?, ?, ?)`
    )
      .bind(
        crypto.randomUUID(),
        (body.topic || 'general').slice(0, 80),
        (body.message || '').trim().slice(0, 1000),
        encryptedReply,
        body.consentGranted ? 1 : 0,
        lang
      )
      .run();
    if (writeRes.success === false || (writeRes.meta?.changes ?? 1) < 1) {
      return json({ ok: false, stored: false, error: 'Database write failed.' }, 500);
    }
    if (body.email && body.consentGranted) {
      await sendTransactionalEmail(env, {
        to: body.email.trim(),
        fromKind: 'contact',
        template: 'contact_confirmation',
        lang,
        params: {},
      });
    }
    if (env.SUPPORT_EMAIL?.trim()) {
      await sendTransactionalEmail(env, {
        to: env.SUPPORT_EMAIL.trim(),
        fromKind: 'support',
        template: 'admin_request_notification',
        lang: 'es',
        params: {
          requestType: 'general_contact',
          requestTopic: body.topic || 'general',
        },
      });
    }
    return json({ ok: true, stored: true, status: 'recorded' }, 201);
  } catch {
    return json({ ok: false, stored: false, error: 'Database operation failed.' }, 500);
  }
}

export const onRequest = async (context: {
  request: Request;
  env: IntakeEnv;
}): Promise<Response> => {
  return handleRuta55IntakeRequest(context.request, context.env);
};
