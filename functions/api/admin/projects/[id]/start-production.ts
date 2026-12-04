import { requireAdminAuth } from '../../../../lib/auth.ts';
import { createD1Executor, createPortalRepository } from '../../../../lib/db.ts';
import {
  errorResponse,
  jsonResponse,
  methodNotAllowedResponse,
  type PortalEnv,
} from '../../../../lib/env.ts';

export const onRequestPost: PagesFunction<PortalEnv> = async (context) => {
  const auth = await requireAdminAuth(context.request, context.env);
  if (!auth.ok) return auth.response;

  const projectId =
    typeof context.params.id === 'string' ? context.params.id.trim() : '';
  if (!projectId) {
    return errorResponse(400, 'Identificador de proyecto inválido.');
  }

  try {
    const repo = createPortalRepository(createD1Executor(context.env.DB));
    const result = await repo.startProduction(projectId);

    if (result.kind === 'not_found') {
      return errorResponse(404, 'Proyecto no encontrado.');
    }
    if (result.kind === 'conflict') {
      return errorResponse(409, result.error);
    }

    return jsonResponse({ project: result.project }, 200);
  } catch {
    return errorResponse(500, 'No se pudo iniciar producción.');
  }
};

export const onRequest: PagesFunction<PortalEnv> = async () => {
  return methodNotAllowedResponse(['POST']);
};
