import { createD1Executor, createPortalRepository } from '../../lib/db.ts';
import {
  errorResponse,
  jsonResponse,
  methodNotAllowedResponse,
  type PortalEnv,
} from '../../lib/env.ts';

export const onRequestGet: PagesFunction<PortalEnv> = async (context) => {
  const token =
    typeof context.params.token === 'string' ? context.params.token.trim() : '';
  if (!token) {
    return errorResponse(400, 'Token de propuesta inválido.');
  }

  try {
    const repo = createPortalRepository(createD1Executor(context.env.DB));
    const data = await repo.getPublicProposalByToken(token);
    if (!data) {
      return errorResponse(404, 'Propuesta no encontrada.');
    }
    return jsonResponse(data, 200);
  } catch {
    return errorResponse(500, 'No se pudo cargar la propuesta.');
  }
};

export const onRequest: PagesFunction<PortalEnv> = async () => {
  return methodNotAllowedResponse(['GET']);
};
