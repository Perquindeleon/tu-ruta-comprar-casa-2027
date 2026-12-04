import type {
  FeedbackDecision,
  IntakeAnswers,
  IntakeFormPayload,
  ProposalPageOutlineItem,
  ProposalReelItem,
  ProposalScheduleMilestone,
  ProposalStructuredContent,
  SubmitFeedbackRequest,
} from '../../src/portal/types.ts';

export const MAX_PDF_SIZE_BYTES = 5 * 1024 * 1024;
export const MAX_INTAKE_ANSWER_LENGTH = 10_000;
const MAX_SAFE_BASE64_LENGTH = 7_000_000;

const EMAIL_REGEX =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

const INTAKE_ANSWER_KEYS: readonly (keyof IntakeAnswers)[] = [
  'marca',
  'ofertaPrioritaria',
  'publico',
  'zona',
  'presupuestoComprador',
  'pruebaConfianza',
  'tono',
  'materiales',
  'accionPrincipal',
  'atencionContactos',
  'presupuestoProyecto',
  'aprobador',
];

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readTrimmedString(
  value: unknown,
  minLength = 1,
  maxLength = 4000
): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (trimmed.length < minLength || trimmed.length > maxLength) return null;
  return trimmed;
}

function readStringArray(
  value: unknown,
  options: { allowEmpty: boolean; maxItemLength?: number }
): string[] | null {
  if (!Array.isArray(value)) return null;
  if (!options.allowEmpty && value.length === 0) return null;
  const maxLen = options.maxItemLength ?? 2000;
  const out: string[] = [];
  for (const item of value) {
    const trimmed = readTrimmedString(item, 1, maxLen);
    if (!trimmed) return null;
    out.push(trimmed);
  }
  return out;
}

export function isValidEmail(email: string): boolean {
  if (!email || typeof email !== 'string') return false;
  const trimmed = email.trim();
  if (trimmed.length > 254) return false;
  return EMAIL_REGEX.test(trimmed);
}

export function sanitizePdfFilename(
  rawFilename: string | undefined,
  fallback = 'propuesta.pdf'
): string {
  const asciiPrintable = Array.from(
    (rawFilename ?? '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[\u2013\u2014]/g, '-')
  )
    .map((ch) => {
      const code = ch.codePointAt(0) ?? 0;
      if (code <= 0x1f || code === 0x7f || '"\\/:*?<>|;'.includes(ch)) {
        return ' ';
      }
      if (code >= 0x20 && code <= 0x7e) {
        return ch;
      }
      return '';
    })
    .join('');

  const normalized = asciiPrintable
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');

  if (!normalized || normalized.toLowerCase() === '.pdf') {
    return fallback;
  }

  const hasPdfExt = normalized.toLowerCase().endsWith('.pdf');
  const rawStem = hasPdfExt ? normalized.slice(0, -4) : normalized;
  const cleanStem = rawStem.replace(/^-+|-+$/g, '');
  if (!cleanStem) {
    return fallback;
  }

  const limitedStem = cleanStem.slice(0, 116).replace(/-+$/g, '');
  return limitedStem ? `${limitedStem}.pdf` : fallback;
}

export function base64ToUint8Array(cleanBase64: string): Uint8Array | null {
  try {
    const binary = atob(cleanBase64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

export function validatePdfBase64(
  rawBase64: unknown,
  rawFilename?: unknown,
  maxSizeBytes = MAX_PDF_SIZE_BYTES
):
  | { valid: true; cleanBase64: string; bytes: Uint8Array; sizeBytes: number; filename: string }
  | { valid: false; error: string } {
  if (typeof rawBase64 !== 'string' || rawBase64.trim().length === 0) {
    return { valid: false, error: 'No se recibió el archivo PDF para adjuntar.' };
  }

  const stripped = rawBase64
    .trim()
    .replace(/^data:application\/pdf(?:;[^;,]+)*;base64,/i, '')
    .replace(/\s+/g, '');

  if (!stripped.startsWith('JVBERi')) {
    return {
      valid: false,
      error: 'El contenido adjunto no corresponde a un archivo PDF válido (%PDF).',
    };
  }

  if (stripped.length > MAX_SAFE_BASE64_LENGTH) {
    return {
      valid: false,
      error: 'El archivo PDF excede el límite máximo permitido de 5 MB.',
    };
  }

  const bytes = base64ToUint8Array(stripped);
  if (!bytes || bytes.byteLength < 4) {
    return {
      valid: false,
      error: 'El archivo PDF codificado en base64 no es válido.',
    };
  }

  // Verify %PDF header bytes: 0x25 0x50 0x44 0x46
  if (
    bytes[0] !== 0x25 ||
    bytes[1] !== 0x50 ||
    bytes[2] !== 0x44 ||
    bytes[3] !== 0x46
  ) {
    return {
      valid: false,
      error: 'El archivo adjunto no tiene un encabezado binario %PDF válido.',
    };
  }

  if (bytes.byteLength > maxSizeBytes) {
    return {
      valid: false,
      error: 'El archivo excede el límite máximo permitido de 5 MB.',
    };
  }

  const filename = sanitizePdfFilename(
    typeof rawFilename === 'string' ? rawFilename : undefined
  );

  return {
    valid: true,
    cleanBase64: stripped,
    bytes,
    sizeBytes: bytes.byteLength,
    filename,
  };
}

export function validateIntakePayload(raw: unknown):
  | { valid: true; value: IntakeFormPayload; whatsappDigits: string }
  | { valid: false; error: string; fieldErrors: Record<string, string> } {
  if (!isPlainObject(raw)) {
    return {
      valid: false,
      error: 'La solicitud enviada no tiene un formato válido.',
      fieldErrors: { body: 'Se esperaba un objeto JSON.' },
    };
  }

  const fieldErrors: Record<string, string> = {};

  let clientSubmissionId: string | undefined;
  if (raw.clientSubmissionId !== undefined && raw.clientSubmissionId !== null) {
    const parsedId = readTrimmedString(raw.clientSubmissionId, 1, 128);
    if (!parsedId) {
      fieldErrors.clientSubmissionId = 'El identificador de envío es inválido.';
    } else {
      clientSubmissionId = parsedId;
    }
  }

  const name = readTrimmedString(raw.name, 2, 120);
  if (!name) {
    fieldErrors.name = 'Ingresa tu nombre completo (mínimo 2 caracteres).';
  }

  const emailRaw = typeof raw.email === 'string' ? raw.email.trim() : '';
  if (!isValidEmail(emailRaw)) {
    fieldErrors.email = 'Ingresa una dirección de correo electrónico válida.';
  }

  const whatsapp = readTrimmedString(raw.whatsapp, 7, 40);
  const whatsappDigits = whatsapp ? whatsapp.replace(/\D/g, '') : '';
  if (!whatsapp || whatsappDigits.length < 7 || whatsappDigits.length > 15) {
    fieldErrors.whatsapp = 'Ingresa un número de WhatsApp válido (7 a 15 dígitos).';
  }

  const rawAnswers = raw.answers;
  if (!isPlainObject(rawAnswers)) {
    fieldErrors.answers = 'Faltan las respuestas del cuestionario.';
    return {
      valid: false,
      error: 'Por favor completa todos los campos obligatorios con formato válido.',
      fieldErrors,
    };
  }

  const answers: Partial<IntakeAnswers> = {};
  for (const key of INTAKE_ANSWER_KEYS) {
    const rawVal = rawAnswers[key];
    if (typeof rawVal !== 'string') {
      fieldErrors[`answers.${key}`] = 'Este campo es obligatorio.';
      continue;
    }
    const trimmed = rawVal.trim();
    if (trimmed.length < 1) {
      fieldErrors[`answers.${key}`] = 'Este campo es obligatorio.';
    } else if (trimmed.length > MAX_INTAKE_ANSWER_LENGTH) {
      fieldErrors[`answers.${key}`] =
        `Este campo no puede superar los ${MAX_INTAKE_ANSWER_LENGTH} caracteres.`;
    } else {
      answers[key] = trimmed;
    }
  }

  if (Object.keys(fieldErrors).length > 0 || !name || !whatsapp) {
    return {
      valid: false,
      error: 'Por favor completa todos los campos obligatorios con formato válido.',
      fieldErrors,
    };
  }

  return {
    valid: true,
    value: {
      ...(clientSubmissionId ? { clientSubmissionId } : {}),
      name,
      email: emailRaw.toLowerCase(),
      whatsapp,
      answers: answers as IntakeAnswers,
    },
    whatsappDigits,
  };
}

export function validateProposalStructuredContent(raw: unknown):
  | { valid: true; value: ProposalStructuredContent }
  | { valid: false; error: string; fieldErrors: Record<string, string> } {
  if (!isPlainObject(raw)) {
    return {
      valid: false,
      error: 'El contenido estructurado de la propuesta debe ser un objeto JSON.',
      fieldErrors: { content: 'Formato inválido.' },
    };
  }

  const fieldErrors: Record<string, string> = {};

  const title = readTrimmedString(raw.title, 1, 200);
  if (!title) fieldErrors.title = 'Falta title.';

  const summary = readTrimmedString(raw.summary, 1, 4000);
  if (!summary) fieldErrors.summary = 'Falta summary.';

  const audience = readTrimmedString(raw.audience, 1, 2000);
  if (!audience) fieldErrors.audience = 'Falta audience.';

  const positioning = readTrimmedString(raw.positioning, 1, 2000);
  if (!positioning) fieldErrors.positioning = 'Falta positioning.';

  const headline = readTrimmedString(raw.headline, 1, 500);
  if (!headline) fieldErrors.headline = 'Falta headline.';

  const revisions = readTrimmedString(raw.revisions, 1, 2000);
  if (!revisions) fieldErrors.revisions = 'Falta revisions.';

  let colors: [string, string, string] | null = null;
  if (!Array.isArray(raw.colors) || raw.colors.length !== 3) {
    fieldErrors.colors = 'colors debe contener exactamente 3 colores.';
  } else {
    const c0 = readTrimmedString(raw.colors[0], 1, 100);
    const c1 = readTrimmedString(raw.colors[1], 1, 100);
    const c2 = readTrimmedString(raw.colors[2], 1, 100);
    if (!c0 || !c1 || !c2) {
      fieldErrors.colors = 'Cada uno de los 3 colores debe ser un texto no vacío.';
    } else {
      colors = [c0, c1, c2];
    }
  }

  let sectionsValue: ProposalStructuredContent['sections'] | null = null;
  if (!isPlainObject(raw.sections)) {
    fieldErrors.sections = 'Falta el objeto sections.';
  } else {
    const facts = readStringArray(raw.sections.facts, { allowEmpty: false });
    if (!facts) fieldErrors['sections.facts'] = 'sections.facts debe ser una lista no vacía.';

    const pending = readStringArray(raw.sections.pending, { allowEmpty: true });
    if (!pending) fieldErrors['sections.pending'] = 'sections.pending debe ser un arreglo de textos.';

    const sampleScript = readTrimmedString(raw.sections.sampleScript, 1, 6000);
    if (!sampleScript) fieldErrors['sections.sampleScript'] = 'Falta sections.sampleScript.';

    const sampleCaption = readTrimmedString(raw.sections.sampleCaption, 1, 3000);
    if (!sampleCaption) fieldErrors['sections.sampleCaption'] = 'Falta sections.sampleCaption.';

    let pageOutline: ProposalPageOutlineItem[] | null = null;
    if (!Array.isArray(raw.sections.pageOutline) || raw.sections.pageOutline.length === 0) {
      fieldErrors['sections.pageOutline'] = 'sections.pageOutline debe tener al menos una sección.';
    } else {
      const items: ProposalPageOutlineItem[] = [];
      for (const item of raw.sections.pageOutline) {
        if (!isPlainObject(item)) {
          fieldErrors['sections.pageOutline'] = 'Elemento inválido en sections.pageOutline.';
          break;
        }
        const section = readTrimmedString(item.section, 1, 300);
        const purpose = readTrimmedString(item.purpose, 1, 1000);
        const notes =
          item.notes !== undefined && item.notes !== null && item.notes !== ''
            ? readTrimmedString(item.notes, 1, 1000)
            : undefined;
        if (!section || !purpose || (item.notes !== undefined && item.notes !== null && item.notes !== '' && !notes)) {
          fieldErrors['sections.pageOutline'] = 'Cada ítem de pageOutline requiere section y purpose.';
          break;
        }
        items.push(notes ? { section, purpose, notes } : { section, purpose });
      }
      if (!fieldErrors['sections.pageOutline']) {
        pageOutline = items;
      }
    }

    if (facts && pending && pageOutline && sampleScript && sampleCaption) {
      sectionsValue = { facts, pending, pageOutline, sampleScript, sampleCaption };
    }
  }

  let reels: ProposalReelItem[] | null = null;
  if (!Array.isArray(raw.reels) || raw.reels.length === 0) {
    fieldErrors.reels = 'reels debe tener al menos un elemento.';
  } else {
    const items: ProposalReelItem[] = [];
    for (const item of raw.reels) {
      if (!isPlainObject(item)) {
        fieldErrors.reels = 'Elemento inválido en reels.';
        break;
      }
      const reelTitle = readTrimmedString(item.title, 1, 300);
      const hook = readTrimmedString(item.hook, 1, 1000);
      const description = readTrimmedString(item.description, 1, 2000);
      if (!reelTitle || !hook || !description) {
        fieldErrors.reels = 'Cada reel requiere title, hook y description.';
        break;
      }
      items.push({ title: reelTitle, hook, description });
    }
    if (!fieldErrors.reels) reels = items;
  }

  const scope = readStringArray(raw.scope, { allowEmpty: false });
  if (!scope) fieldErrors.scope = 'scope debe ser una lista no vacía.';

  let schedule: ProposalStructuredContent['schedule'] | null = null;
  if (!isPlainObject(raw.schedule)) {
    fieldErrors.schedule = 'Falta el objeto schedule.';
  } else {
    const startCondition = readTrimmedString(raw.schedule.startCondition, 1, 1000);
    if (!startCondition) {
      fieldErrors['schedule.startCondition'] = 'Falta schedule.startCondition.';
    }
    let milestones: ProposalScheduleMilestone[] | null = null;
    if (!Array.isArray(raw.schedule.milestones) || raw.schedule.milestones.length === 0) {
      fieldErrors['schedule.milestones'] = 'schedule.milestones debe tener al menos un hito.';
    } else {
      const items: ProposalScheduleMilestone[] = [];
      for (const item of raw.schedule.milestones) {
        if (!isPlainObject(item)) {
          fieldErrors['schedule.milestones'] = 'Elemento inválido en schedule.milestones.';
          break;
        }
        const mName = readTrimmedString(item.name, 1, 300);
        const timing = readTrimmedString(item.timing, 1, 300);
        if (!mName || !timing) {
          fieldErrors['schedule.milestones'] = 'Cada hito requiere name y timing.';
          break;
        }
        items.push({ name: mName, timing });
      }
      if (!fieldErrors['schedule.milestones']) milestones = items;
    }
    if (startCondition && milestones) {
      schedule = { startCondition, milestones };
    }
  }

  let fees: ProposalStructuredContent['fees'] | null = null;
  if (!isPlainObject(raw.fees)) {
    fieldErrors.fees = 'Falta el objeto fees.';
  } else {
    const pilotPrice = readTrimmedString(raw.fees.pilotPrice, 1, 200);
    const currency = readTrimmedString(raw.fees.currency, 1, 50);
    const externalCosts = readTrimmedString(raw.fees.externalCosts, 1, 1000);
    const paymentTerms = readTrimmedString(raw.fees.paymentTerms, 1, 1000);
    const note = readTrimmedString(raw.fees.note, 1, 1500);
    if (!pilotPrice) fieldErrors['fees.pilotPrice'] = 'Falta fees.pilotPrice.';
    if (!currency) fieldErrors['fees.currency'] = 'Falta fees.currency.';
    if (!externalCosts) fieldErrors['fees.externalCosts'] = 'Falta fees.externalCosts.';
    if (!paymentTerms) fieldErrors['fees.paymentTerms'] = 'Falta fees.paymentTerms.';
    if (!note) fieldErrors['fees.note'] = 'Falta fees.note.';
    if (pilotPrice && currency && externalCosts && paymentTerms && note) {
      fees = { pilotPrice, currency, externalCosts, paymentTerms, note };
    }
  }

  const exclusions = readStringArray(raw.exclusions, { allowEmpty: false });
  if (!exclusions) fieldErrors.exclusions = 'exclusions debe ser una lista no vacía.';

  let responsibilities: ProposalStructuredContent['responsibilities'] | null = null;
  if (!isPlainObject(raw.responsibilities)) {
    fieldErrors.responsibilities = 'Falta el objeto responsibilities.';
  } else {
    const client = readStringArray(raw.responsibilities.client, { allowEmpty: false });
    const perquin = readStringArray(raw.responsibilities.perquin, { allowEmpty: false });
    if (!client) fieldErrors['responsibilities.client'] = 'Falta responsibilities.client.';
    if (!perquin) fieldErrors['responsibilities.perquin'] = 'Falta responsibilities.perquin.';
    if (client && perquin) {
      responsibilities = { client, perquin };
    }
  }

  if (
    Object.keys(fieldErrors).length > 0 ||
    !title ||
    !summary ||
    !audience ||
    !positioning ||
    !headline ||
    !colors ||
    !sectionsValue ||
    !reels ||
    !scope ||
    !schedule ||
    !fees ||
    !exclusions ||
    !responsibilities ||
    !revisions
  ) {
    return {
      valid: false,
      error: 'El JSON de la propuesta no cumple con la estructura requerida.',
      fieldErrors,
    };
  }

  return {
    valid: true,
    value: {
      title,
      summary,
      audience,
      positioning,
      headline,
      colors,
      sections: sectionsValue,
      reels,
      scope,
      schedule,
      fees,
      exclusions,
      responsibilities,
      revisions,
    },
  };
}

export function validateFeedbackPayload(raw: unknown):
  | { valid: true; value: SubmitFeedbackRequest }
  | { valid: false; error: string; fieldErrors: Record<string, string> } {
  if (!isPlainObject(raw)) {
    return {
      valid: false,
      error: 'Los datos de revisión deben enviarse en formato JSON.',
      fieldErrors: { body: 'Objeto inválido.' },
    };
  }

  const fieldErrors: Record<string, string> = {};
  const decision = raw.decision as FeedbackDecision;
  if (decision !== 'changes_requested' && decision !== 'approved') {
    fieldErrors.decision = 'La decisión debe ser "changes_requested" o "approved".';
  }

  const approverName = readTrimmedString(raw.approverName, 2, 120);
  if (!approverName) {
    fieldErrors.approverName = 'Ingresa el nombre de quien aprueba o solicita cambios.';
  }

  const rawComments = typeof raw.comments === 'string' ? raw.comments.trim() : '';
  if (decision === 'changes_requested' && rawComments.length === 0) {
    fieldErrors.comments = 'Describe los cambios solicitados antes de enviar.';
  } else if (rawComments.length > 4000) {
    fieldErrors.comments = 'Los comentarios exceden el límite de 4000 caracteres.';
  }

  if (Object.keys(fieldErrors).length > 0 || !approverName) {
    return {
      valid: false,
      error: 'Por favor completa los datos requeridos para registrar tu respuesta.',
      fieldErrors,
    };
  }

  return {
    valid: true,
    value: {
      decision,
      approverName,
      comments: rawComments,
    },
  };
}
