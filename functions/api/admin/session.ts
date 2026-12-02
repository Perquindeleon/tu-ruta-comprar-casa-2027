import { isAdminAuthenticated } from '../../lib/auth.ts';
import {
  jsonResponse,
  methodNotAllowedResponse,
  type PortalEnv,
} from '../../lib/env.ts';

export const onRequestGet: PagesFunction<PortalEnv> = async (context) => {
  const status = await isAdminAuthenticated(context.request, context.env);
  if (!status.configured) {
    return jsonResponse(
      {
        authenticated: false,
        configured: false,
        error: 'Autenticación de administrador no configurada en el servidor.',
      },
      503
    );
  }

  return jsonResponse({ authenticated: status.authenticated, configured: true }, 200);
};

export const onRequest: PagesFunction<PortalEnv> = async () => {
  return methodNotAllowedResponse(['GET']);
};
