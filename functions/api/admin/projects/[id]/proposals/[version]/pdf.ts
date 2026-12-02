import { requireAdminAuth } from '../../../../../../lib/auth.ts';
import { createD1Executor, createPortalRepository } from '../../../../../../lib/db.ts';
import {
  errorResponse,
  jsonResponse,
  methodNotAllowedResponse,
  type PortalEnv,
  readJsonBody,
} from '../../../../../../lib/env.ts';
import { validatePdfBase64 } from '../../../../../../lib/validation.ts';

export const onRequestPost: PagesFunction<PortalEnv> = async (context) => {
  const auth = await requireAdminAuth(context.request, context.env);
  if (!auth.ok) return auth.response;

  const projectId =
    typeof context.params.id === 'string' ? context.params.id.trim() : '';
  const rawVersion =
    typeof context.params.version === 'string' ? context.params.version.trim() : '';

  if (!projectId || !/^[1-9]\d*$/.test(rawVersion)) {
    return errorResponse(400, 'Parámetros de proyecto o versión inválidos.');
  }

  const version = Number(rawVersion);
  if (!Number.isSafeInteger(version) || version < 1) {
    return errorResponse(400, 'Parámetros de proyecto o versión inválidos.');
  }

  const bodyResult = await readJsonBody(context.request);
  if (!bodyResult.ok) return bodyResult.response;

  const raw = bodyResult.data as {
    pdfBase64?: unknown;
    pdfFilename?: unknown;
  } | null;

  const pdfValidation = validatePdfBase64(
    raw?.pdfBase64,
    raw?.pdfFilename ?? `propuesta-v${version}.pdf`
  );
  if (!pdfValidation.valid) {
    return errorResponse(400, pdfValidation.error, {
      pdfBase64: pdfValidation.error,
    });
  }

  try {
    const repo = createPortalRepository(createD1Executor(context.env.DB));
    const result = await repo.attachProposalPdf(projectId, version, {
      cleanBase64: pdfValidation.cleanBase64,
      sizeBytes: pdfValidation.sizeBytes,
      filename: pdfValidation.filename,
    });

    if (result.kind === 'not_found') {
      return errorResponse(404, result.error);
    }
    if (result.kind === 'conflict') {
      return errorResponse(409, result.error);
    }

    return jsonResponse({ proposal: result.proposal }, 200);
  } catch {
    return errorResponse(500, 'No se pudo adjuntar el PDF a la propuesta.');
  }
};

export const onRequest: PagesFunction<PortalEnv> = async () => {
  return methodNotAllowedResponse(['POST']);
};
