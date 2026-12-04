import { createD1Executor, createPortalRepository } from '../lib/db.ts';
import {
  errorResponse,
  jsonResponse,
  methodNotAllowedResponse,
  type PortalEnv,
  readJsonBody,
} from '../lib/env.ts';
import { validateIntakePayload } from '../lib/validation.ts';

export const onRequestPost: PagesFunction<PortalEnv> = async (context) => {
  const bodyResult = await readJsonBody(context.request);
  if (!bodyResult.ok) return bodyResult.response;

  const validated = validateIntakePayload(bodyResult.data);
  if (!validated.valid) {
    return errorResponse(400, validated.error, validated.fieldErrors);
  }

  try {
    const repo = createPortalRepository(createD1Executor(context.env.DB));
    const result = await repo.createOrDeduplicateProject(
      validated.value,
      validated.whatsappDigits
    );
    return jsonResponse(result, result.deduplicated ? 200 : 201);
  } catch {
    return errorResponse(
      500,
      'No se pudo registrar tu solicitud en este momento. Inténtalo nuevamente.'
    );
  }
};

export const onRequest: PagesFunction<PortalEnv> = async () => {
  return methodNotAllowedResponse(['POST']);
};
