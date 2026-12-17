export type EmailTemplateKind =
  | 'subscription_confirmation'
  | 'new_program_alert'
  | 'unsubscribe_confirmation'
  | 'contact_confirmation'
  | 'admin_request_notification';

export interface EmailConfigEnv {
  RESEND_API_KEY?: string;
  RUTA55_EMAIL_ENABLED?: string;
  PUBLIC_BASE_URL?: string;
  CONTACT_EMAIL?: string;
  SUPPORT_EMAIL?: string;
  PRIVACY_EMAIL?: string;
  ALERTS_EMAIL?: string;
}

export interface EmailSendResult {
  sent: boolean;
  provider: 'resend' | 'disabled';
  messageId?: string;
  error?: string;
  bounced?: boolean;
}

interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderBilingualEmailTemplate(
  kind: EmailTemplateKind,
  lang: 'es' | 'en',
  params: {
    baseUrl?: string;
    confirmUrl?: string;
    unsubscribeUrl?: string;
    jurisdiction?: string;
    programTitles?: string[];
    requestTopic?: string;
    requestType?: string;
  }
): RenderedEmail {
  const isEn = lang === 'en';
  const baseUrl = (params.baseUrl || '').replace(/\/+$/, '');
  const wrapHtml = (title: string, bodyHtml: string) => `<!doctype html>
<html lang="${lang}">
<body style="margin:0;padding:24px;background:#FAFBF8;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#0C2339;">
  <div style="max-width:600px;margin:0 auto;background:#FFFFFF;border:1px solid #d9e2ec;border-radius:16px;overflow:hidden;">
    <div style="background:#0C2339;padding:20px 24px;border-bottom:4px solid #F4AB24;">
      <strong style="color:#FAFBF8;font-size:20px;">${isEn ? 'Your Path 55+' : 'Tu Ruta 55+'}</strong>
      <span style="color:#F4AB24;font-size:13px;display:block;margin-top:4px;">Perquin de León</span>
    </div>
    <div style="padding:24px;line-height:1.6;font-size:16px;">
      <h1 style="margin:0 0 12px;font-size:20px;color:#0C2339;">${escapeHtml(title)}</h1>
      ${bodyHtml}
    </div>
    <div style="background:#E8F4F1;padding:16px 24px;font-size:12px;color:#486375;">
      ${
        isEn
          ? 'Independent informational resource. Not affiliated with any government agency. We never ask for SSN, bank accounts, or payments.'
          : 'Recurso informativo independiente. Sin afiliación gubernamental. Nunca solicitamos SSN, cuentas bancarias ni pagos.'
      }
      ${
        params.unsubscribeUrl
          ? `<br/><a href="${escapeHtml(params.unsubscribeUrl)}" style="color:#006A64;font-weight:700;">${
              isEn ? 'Unsubscribe / Delete my data' : 'Cancelar suscripción / Eliminar mis datos'
            }</a>`
          : ''
      }
    </div>
  </div>
</body>
</html>`;

  switch (kind) {
    case 'subscription_confirmation': {
      const title = isEn
        ? 'Confirm your benefits alert subscription'
        : 'Confirma tu suscripción a avisos de ayudas';
      const url = params.confirmUrl || baseUrl || '#';
      const html = wrapHtml(
        title,
        `<p>${
          isEn
            ? 'Thank you for requesting free updates on verified 55+ assistance programs. Please confirm your email address using the button below (double opt-in):'
            : 'Gracias por solicitar avisos gratuitos sobre programas de ayuda 55+. Confirma tu correo electrónico con el siguiente botón (doble confirmación):'
        }</p>
        <p style="margin:20px 0;"><a href="${escapeHtml(url)}" style="display:inline-block;background:#006A64;color:#FFFFFF;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:700;">${
          isEn ? 'Confirm email' : 'Confirmar mi correo'
        }</a></p>`
      );
      const text = `${title}\n${url}`;
      return { subject: title, html, text };
    }
    case 'new_program_alert': {
      const title = isEn
        ? `New verified programs available${params.jurisdiction ? ` (${params.jurisdiction})` : ''}`
        : `Nuevas ayudas verificadas disponibles${params.jurisdiction ? ` (${params.jurisdiction})` : ''}`;
      const listHtml = (params.programTitles || [])
        .map((t) => `<li>${escapeHtml(t)}</li>`)
        .join('');
      const html = wrapHtml(
        title,
        `<p>${
          isEn
            ? 'The following verified programs were recently added or updated:'
            : 'Se han incorporado o actualizado los siguientes programas verificados:'
        }</p><ul>${listHtml}</ul>`
      );
      const text = `${title}\n- ${(params.programTitles || []).join('\n- ')}`;
      return { subject: title, html, text };
    }
    case 'unsubscribe_confirmation': {
      const title = isEn
        ? 'You have been unsubscribed'
        : 'Tu suscripción ha sido cancelada';
      const html = wrapHtml(
        title,
        `<p>${
          isEn
            ? 'Your email has been unsubscribed and removed from active alerts.'
            : 'Tu correo ha sido dado de baja y eliminado de los avisos activos.'
        }</p>`
      );
      return { subject: title, html, text: title };
    }
    case 'contact_confirmation': {
      const title = isEn ? 'We received your message' : 'Recibimos tu mensaje';
      const html = wrapHtml(
        title,
        `<p>${
          isEn
            ? 'Thank you for contacting Your Path 55+. Remember we do not process government benefit applications on behalf of agencies.'
            : 'Gracias por escribir a Tu Ruta 55+. Recuerda que no tramitamos solicitudes en nombre de agencias gubernamentales.'
        }</p>`
      );
      return { subject: title, html, text: title };
    }
    case 'admin_request_notification': {
      const title = `[Tu Ruta 55+] Nueva solicitud: ${params.requestType || 'intake'}`;
      const html = wrapHtml(
        title,
        `<p>Tipo: <strong>${escapeHtml(params.requestType || '')}</strong></p>
         <p>Jurisdicción: ${escapeHtml(params.jurisdiction || 'N/A')}</p>
         <p>Tema: ${escapeHtml(params.requestTopic || '')}</p>`
      );
      const text = `${title} | ${params.jurisdiction || 'N/A'} | ${params.requestTopic || ''}`;
      return { subject: title, html, text };
    }
  }
}

export async function sendTransactionalEmail(
  env: EmailConfigEnv,
  opts: {
    to: string;
    fromKind?: 'alerts' | 'support' | 'contact';
    template: EmailTemplateKind;
    lang: 'es' | 'en';
    params: Parameters<typeof renderBilingualEmailTemplate>[2];
  }
): Promise<EmailSendResult> {
  const emailEnabled = env.RUTA55_EMAIL_ENABLED?.trim().toLowerCase() === 'true';
  const apiKey = env.RESEND_API_KEY?.trim();

  if (!emailEnabled || !apiKey) {
    return { sent: false, provider: 'disabled' };
  }

  const fromEmail =
    opts.fromKind === 'support'
      ? env.SUPPORT_EMAIL?.trim()
      : opts.fromKind === 'contact'
        ? env.CONTACT_EMAIL?.trim()
        : env.ALERTS_EMAIL?.trim();

  if (!fromEmail || !opts.to.includes('@')) {
    return {
      sent: false,
      provider: 'resend',
      error: 'Missing configured sender or invalid recipient email',
    };
  }

  const rendered = renderBilingualEmailTemplate(opts.template, opts.lang, {
    ...opts.params,
    baseUrl: env.PUBLIC_BASE_URL || opts.params.baseUrl,
  });

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [opts.to],
        subject: rendered.subject,
        html: rendered.html,
        text: rendered.text,
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      const bounced = res.status === 422 || /bounce|invalid/i.test(errText);
      return {
        sent: false,
        provider: 'resend',
        bounced,
        error: `Resend HTTP ${res.status}`,
      };
    }

    const data = (await res.json()) as { id?: string };
    return {
      sent: true,
      provider: 'resend',
      messageId: data.id,
    };
  } catch (err) {
    return {
      sent: false,
      provider: 'resend',
      error: err instanceof Error ? err.message : 'Network error sending email',
    };
  }
}
