import { errorResponse, type PortalEnv } from '../lib/env.ts';

export const onRequest: PagesFunction<PortalEnv> = async () => {
  return errorResponse(404, 'Endpoint de API no encontrado.');
};
