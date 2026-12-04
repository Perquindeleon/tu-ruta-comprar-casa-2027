import {
  buildSessionCookieHeader,
  createAdminSessionToken,
  getAuthSecrets,
  verifyAdminPassword,
  isAllowedAdminOrigin,
} from '../../lib/auth.ts';
import {admitAdminLogin} from '../../lib/loginLimits.ts';
import {
  errorResponse,
  jsonResponse,
  methodNotAllowedResponse,
  type PortalEnv,
  readJsonBody,
} from '../../lib/env.ts';

export const onRequestPost: PagesFunction<PortalEnv> = async (context) => {
  const secrets = getAuthSecrets(context.env);
  if (!secrets) {
    return errorResponse(
      503,
      'Autenticación de administrador no configurada en el servidor.'
    );
  }

  if (!isAllowedAdminOrigin(context.request)) return errorResponse(403, 'Origen no permitido.');
  try {
    const admission=await admitAdminLogin(context.env.DB,context.request,secrets.sessionSecret);
    if(!admission.allowed)return errorResponse(429,'Demasiados intentos. Espera antes de volver a intentarlo.',undefined,
      {'Retry-After':String(admission.retryAfter)});
  } catch {
    return errorResponse(503,'Inicio de sesión temporalmente no disponible.',undefined,{'Retry-After':'60'});
  }

  const bodyResult = await readJsonBody(context.request);
  if (!bodyResult.ok) return bodyResult.response;

  const raw = bodyResult.data as { password?: unknown } | null;
  const providedPassword =
    raw && typeof raw.password === 'string' ? raw.password : '';
  if (!providedPassword) {
    return errorResponse(400, 'Ingresa la contraseña de administrador.');
  }

  const matches = await verifyAdminPassword(
    providedPassword,
    secrets.adminPassword,
    secrets.sessionSecret
  );
  if (!matches) {
    return errorResponse(401, 'Contraseña incorrecta.');
  }

  const token = await createAdminSessionToken(secrets.sessionSecret);
  const cookieHeader = buildSessionCookieHeader(context.request, token);

  return jsonResponse(
    { authenticated: true },
    200,
    { 'Set-Cookie': cookieHeader }
  );
};

export const onRequest: PagesFunction<PortalEnv> = async () => {
  return methodNotAllowedResponse(['POST']);
};
