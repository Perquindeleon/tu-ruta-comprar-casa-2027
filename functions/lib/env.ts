export interface PortalEnv {
  DB: D1Database;
  ADMIN_PASSWORD?: string;
  ADMIN_SESSION_SECRET?: string;
  RESEND_API_KEY?: string;
  EMAIL_FROM?: string;
}

const BASE_SECURITY_HEADERS: Record<string, string> = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
};

export function jsonResponse(
  data: unknown,
  status = 200,
  extraHeaders?: Record<string, string>
): Response {
  const headers = new Headers(BASE_SECURITY_HEADERS);
  if (extraHeaders) {
    for (const [key, value] of Object.entries(extraHeaders)) {
      headers.set(key, value);
    }
  }
  return new Response(JSON.stringify(data), { status, headers });
}

export function errorResponse(
  status: number,
  error: string,
  fieldErrors?: Record<string, string>,
  extraHeaders?: Record<string, string>
): Response {
  return jsonResponse(
    fieldErrors ? { error, fieldErrors } : { error },
    status,
    extraHeaders
  );
}

export function methodNotAllowedResponse(allowedMethods: readonly string[]): Response {
  return errorResponse(
    405,
    'Método HTTP no permitido para este endpoint.',
    undefined,
    { Allow: allowedMethods.join(', ') }
  );
}

export async function readJsonBody(request: Request): Promise<
  | { ok: true; data: unknown }
  | { ok: false; response: Response }
> {
  try {
    const data: unknown = await request.json();
    return { ok: true, data };
  } catch {
    return {
      ok: false,
      response: errorResponse(400, 'El cuerpo de la solicitud debe ser JSON válido.'),
    };
  }
}
