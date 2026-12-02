import { requireAdminAuth } from '../../lib/auth.ts';
import { createD1Executor, createPortalRepository } from '../../lib/db.ts';
import {
  errorResponse,
  jsonResponse,
  methodNotAllowedResponse,
  type PortalEnv,
} from '../../lib/env.ts';

export const onRequestGet: PagesFunction<PortalEnv> = async (context) => {
  const auth = await requireAdminAuth(context.request, context.env);
  if (!auth.ok) return auth.response;

  try {
    const repo = createPortalRepository(createD1Executor(context.env.DB));
    const projects = await repo.listProjects();
    return jsonResponse({ projects }, 200);
  } catch {
    return errorResponse(500, 'No se pudo cargar la lista de proyectos.');
  }
};

export const onRequest: PagesFunction<PortalEnv> = async () => {
  return methodNotAllowedResponse(['GET']);
};
