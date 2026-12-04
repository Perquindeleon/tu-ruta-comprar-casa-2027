import { requireAdminAuth } from '../../../lib/auth.ts';
import { createD1Executor, createPortalRepository } from '../../../lib/db.ts';
import {
  errorResponse,
  jsonResponse,
  methodNotAllowedResponse,
  type PortalEnv,
} from '../../../lib/env.ts';

export const onRequestGet: PagesFunction<PortalEnv> = async (context) => {
  const auth = await requireAdminAuth(context.request, context.env);
  if (!auth.ok) return auth.response;

  const projectId =
    typeof context.params.id === 'string' ? context.params.id.trim() : '';
  if (!projectId) {
    return errorResponse(400, 'Identificador de proyecto inválido.');
  }

  try {
    const repo = createPortalRepository(createD1Executor(context.env.DB));
    const detail = await repo.getProjectDetail(projectId);
    if (!detail) {
      return errorResponse(404, 'Proyecto no encontrado.');
    }
    return jsonResponse(detail, 200);
  } catch {
    return errorResponse(500, 'No se pudo cargar el detalle del proyecto.');
  }
};

export const onRequest: PagesFunction<PortalEnv> = async () => {
  return methodNotAllowedResponse(['GET']);
};
