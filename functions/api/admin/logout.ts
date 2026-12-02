import { buildClearSessionCookieHeader } from '../../lib/auth.ts';
import {
  jsonResponse,
  methodNotAllowedResponse,
  type PortalEnv,
} from '../../lib/env.ts';

export const onRequestPost: PagesFunction<PortalEnv> = async (context) => {
  const clearHeader = buildClearSessionCookieHeader(context.request);
  return jsonResponse(
    { authenticated: false },
    200,
    { 'Set-Cookie': clearHeader }
  );
};

export const onRequest: PagesFunction<PortalEnv> = async () => {
  return methodNotAllowedResponse(['POST']);
};
