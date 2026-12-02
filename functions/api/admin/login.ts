import {
  buildSessionCookieHeader,
  createAdminSessionToken,
  getAuthSecrets,
  verifyAdminPassword,
} from '../../lib/auth.ts';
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
