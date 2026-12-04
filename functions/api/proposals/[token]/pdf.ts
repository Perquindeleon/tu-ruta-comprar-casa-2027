import { createD1Executor, createPortalRepository } from '../../../lib/db.ts';
import {
  errorResponse,
  methodNotAllowedResponse,
  type PortalEnv,
} from '../../../lib/env.ts';
import { base64ToUint8Array, sanitizePdfFilename } from '../../../lib/validation.ts';

export const onRequestGet: PagesFunction<PortalEnv> = async (context) => {
  const token =
    typeof context.params.token === 'string' ? context.params.token.trim() : '';
  if (!token) {
    return errorResponse(400, 'Token de propuesta inválido.');
  }

  try {
    const repo = createPortalRepository(createD1Executor(context.env.DB));
    const pdf = await repo.getProposalPdfByToken(token);
    if (!pdf) {
      return errorResponse(404, 'PDF de propuesta no encontrado.');
    }

    const bytes = base64ToUint8Array(pdf.dataBase64);
    if (!bytes) {
      return errorResponse(500, 'El archivo PDF almacenado está dañado.');
    }

    const safeName = sanitizePdfFilename(pdf.filename);
    const bodyBuffer = bytes.slice().buffer;

    return new Response(bodyBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `inline; filename="${safeName}"`,
        'Content-Length': String(bytes.byteLength),
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return errorResponse(500, 'No se pudo descargar el PDF de la propuesta.');
  }
};

export const onRequest: PagesFunction<PortalEnv> = async () => {
  return methodNotAllowedResponse(['GET']);
};
