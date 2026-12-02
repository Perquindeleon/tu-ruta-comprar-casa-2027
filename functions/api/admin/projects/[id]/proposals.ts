import { requireAdminAuth } from '../../../../lib/auth.ts';
import {
  createD1Executor,
  createPortalRepository,
  type PdfAttachmentInput,
} from '../../../../lib/db.ts';
import {
  errorResponse,
  jsonResponse,
  methodNotAllowedResponse,
  type PortalEnv,
  readJsonBody,
} from '../../../../lib/env.ts';
import {
  validatePdfBase64,
  validateProposalStructuredContent,
} from '../../../../lib/validation.ts';

export const onRequestPost: PagesFunction<PortalEnv> = async (context) => {
  const auth = await requireAdminAuth(context.request, context.env);
  if (!auth.ok) return auth.response;

  const projectId =
    typeof context.params.id === 'string' ? context.params.id.trim() : '';
  if (!projectId) {
    return errorResponse(400, 'Identificador de proyecto inválido.');
  }

  const bodyResult = await readJsonBody(context.request);
  if (!bodyResult.ok) return bodyResult.response;

  const raw = bodyResult.data as {
    content?: unknown;
    pdfBase64?: unknown;
    pdfFilename?: unknown;
  } | null;

  if (!raw || typeof raw !== 'object') {
    return errorResponse(400, 'Solicitud inválida.');
  }

  const contentValidation = validateProposalStructuredContent(raw.content);
  if (!contentValidation.valid) {
    return errorResponse(
      400,
      contentValidation.error,
      contentValidation.fieldErrors
    );
  }

  let pdfAttachment: PdfAttachmentInput | undefined;
  if (raw.pdfBase64 !== undefined && raw.pdfBase64 !== null && raw.pdfBase64 !== '') {
    const pdfValidation = validatePdfBase64(raw.pdfBase64, raw.pdfFilename);
    if (!pdfValidation.valid) {
      return errorResponse(400, pdfValidation.error, {
        pdfBase64: pdfValidation.error,
      });
    }
    pdfAttachment = {
      cleanBase64: pdfValidation.cleanBase64,
      sizeBytes: pdfValidation.sizeBytes,
      filename: pdfValidation.filename,
    };
  }

  try {
    const repo = createPortalRepository(createD1Executor(context.env.DB));
    const result = await repo.createProposal(
      projectId,
      contentValidation.value,
      pdfAttachment
    );

    if (result.kind === 'not_found') {
      return errorResponse(404, 'Proyecto no encontrado.');
    }
    if (result.kind === 'conflict') {
      return errorResponse(409, result.error);
    }

    return jsonResponse(
      { project: result.project, proposal: result.proposal },
      201
    );
  } catch {
    return errorResponse(500, 'No se pudo crear la propuesta.');
  }
};

export const onRequest: PagesFunction<PortalEnv> = async () => {
  return methodNotAllowedResponse(['POST']);
};
