import { createD1Executor, createPortalRepository } from '../../../lib/db.ts';
import {
  errorResponse,
  jsonResponse,
  methodNotAllowedResponse,
  type PortalEnv,
  readJsonBody,
} from '../../../lib/env.ts';
import { validateFeedbackPayload } from '../../../lib/validation.ts';

export const onRequestPost: PagesFunction<PortalEnv> = async (context) => {
  const token =
    typeof context.params.token === 'string' ? context.params.token.trim() : '';
  if (!token) {
    return errorResponse(400, 'Token de propuesta inválido.');
  }

  const bodyResult = await readJsonBody(context.request);
  if (!bodyResult.ok) return bodyResult.response;

  const validated = validateFeedbackPayload(bodyResult.data);
  if (!validated.valid) {
    return errorResponse(400, validated.error, validated.fieldErrors);
  }

  try {
    const repo = createPortalRepository(createD1Executor(context.env.DB));
    const result = await repo.submitFeedback(token, validated.value);

    if (result.kind === 'not_found') {
      return errorResponse(404, 'Propuesta no encontrada.');
    }
    if (result.kind === 'conflict') {
      return errorResponse(409, result.error);
    }

    return jsonResponse(
      { project: result.project, feedback: result.feedback },
      200
    );
  } catch {
    return errorResponse(500, 'No se pudo registrar tu respuesta.');
  }
};

export const onRequest: PagesFunction<PortalEnv> = async () => {
  return methodNotAllowedResponse(['POST']);
};
