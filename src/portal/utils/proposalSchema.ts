import type {
  FeedbackDecision,
  ProjectRecord,
  ProjectStatus,
  ProposalPageOutlineItem,
  ProposalReelItem,
  ProposalScheduleMilestone,
  ProposalStructuredContent,
} from '../types';

export const MAX_PDF_SIZE_BYTES = 5 * 1024 * 1024;
const MAX_SAFE_BASE64_LENGTH = 7_000_000;

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  received: 'Recibido',
  under_review: 'En revisión',
  changes_requested: 'Cambios solicitados',
  approved: 'Aprobado',
  in_production: 'En producción',
};

export const FEEDBACK_DECISION_LABELS: Record<FeedbackDecision, string> = {
  changes_requested: 'Cambios solicitados',
  approved: 'Aprobado',
};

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

/**
 * Exact client-side 1:1 parity with `functions/lib/validation.ts:validateProposalStructuredContent`.
 */
export function validateProposalContentClient(raw: unknown):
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
    if (!facts) {
      fieldErrors['sections.facts'] =
        'sections.facts debe ser una lista no vacía.';
    }

    const pending = readStringArray(raw.sections.pending, { allowEmpty: true });
    if (!pending) {
      fieldErrors['sections.pending'] =
        'sections.pending debe ser un arreglo de textos.';
    }

    const sampleScript = readTrimmedString(raw.sections.sampleScript, 1, 6000);
    if (!sampleScript) {
      fieldErrors['sections.sampleScript'] = 'Falta sections.sampleScript.';
    }

    const sampleCaption = readTrimmedString(
      raw.sections.sampleCaption,
      1,
      3000
    );
    if (!sampleCaption) {
      fieldErrors['sections.sampleCaption'] = 'Falta sections.sampleCaption.';
    }

    let pageOutline: ProposalPageOutlineItem[] | null = null;
    if (
      !Array.isArray(raw.sections.pageOutline) ||
      raw.sections.pageOutline.length === 0
    ) {
      fieldErrors['sections.pageOutline'] =
        'sections.pageOutline debe tener al menos una sección.';
    } else {
      const items: ProposalPageOutlineItem[] = [];
      for (const item of raw.sections.pageOutline) {
        if (!isPlainObject(item)) {
          fieldErrors['sections.pageOutline'] =
            'Elemento inválido en sections.pageOutline.';
          break;
        }
        const section = readTrimmedString(item.section, 1, 300);
        const purpose = readTrimmedString(item.purpose, 1, 1000);
        const notes =
          item.notes !== undefined && item.notes !== null && item.notes !== ''
            ? readTrimmedString(item.notes, 1, 1000)
            : undefined;
        if (
          !section ||
          !purpose ||
          (item.notes !== undefined &&
            item.notes !== null &&
            item.notes !== '' &&
            !notes)
        ) {
          fieldErrors['sections.pageOutline'] =
            'Cada ítem de pageOutline requiere section y purpose.';
          break;
        }
        items.push(notes ? { section, purpose, notes } : { section, purpose });
      }
      if (!fieldErrors['sections.pageOutline']) {
        pageOutline = items;
      }
    }

    if (facts && pending && pageOutline && sampleScript && sampleCaption) {
      sectionsValue = {
        facts,
        pending,
        pageOutline,
        sampleScript,
        sampleCaption,
      };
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
    const startCondition = readTrimmedString(
      raw.schedule.startCondition,
      1,
      1000
    );
    if (!startCondition) {
      fieldErrors['schedule.startCondition'] =
        'Falta schedule.startCondition.';
    }
    let milestones: ProposalScheduleMilestone[] | null = null;
    if (
      !Array.isArray(raw.schedule.milestones) ||
      raw.schedule.milestones.length === 0
    ) {
      fieldErrors['schedule.milestones'] =
        'schedule.milestones debe tener al menos un hito.';
    } else {
      const items: ProposalScheduleMilestone[] = [];
      for (const item of raw.schedule.milestones) {
        if (!isPlainObject(item)) {
          fieldErrors['schedule.milestones'] =
            'Elemento inválido en schedule.milestones.';
          break;
        }
        const mName = readTrimmedString(item.name, 1, 300);
        const timing = readTrimmedString(item.timing, 1, 300);
        if (!mName || !timing) {
          fieldErrors['schedule.milestones'] =
            'Cada hito requiere name y timing.';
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
    if (!externalCosts) {
      fieldErrors['fees.externalCosts'] = 'Falta fees.externalCosts.';
    }
    if (!paymentTerms) {
      fieldErrors['fees.paymentTerms'] = 'Falta fees.paymentTerms.';
    }
    if (!note) fieldErrors['fees.note'] = 'Falta fees.note.';
    if (pilotPrice && currency && externalCosts && paymentTerms && note) {
      fees = { pilotPrice, currency, externalCosts, paymentTerms, note };
    }
  }

  const exclusions = readStringArray(raw.exclusions, { allowEmpty: false });
  if (!exclusions) {
    fieldErrors.exclusions = 'exclusions debe ser una lista no vacía.';
  }

  let responsibilities: ProposalStructuredContent['responsibilities'] | null =
    null;
  if (!isPlainObject(raw.responsibilities)) {
    fieldErrors.responsibilities = 'Falta el objeto responsibilities.';
  } else {
    const client = readStringArray(raw.responsibilities.client, {
      allowEmpty: false,
    });
    const perquin = readStringArray(raw.responsibilities.perquin, {
      allowEmpty: false,
    });
    if (!client) {
      fieldErrors['responsibilities.client'] = 'Falta responsibilities.client.';
    }
    if (!perquin) {
      fieldErrors['responsibilities.perquin'] =
        'Falta responsibilities.perquin.';
    }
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

export function parseAndValidateProposalJson(rawText: string):
  | { valid: true; value: ProposalStructuredContent }
  | { valid: false; error: string; fieldErrors: Record<string, string> } {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return {
      valid: false,
      error: 'Pega el JSON estructurado de la propuesta antes de continuar.',
      fieldErrors: { json: 'El campo JSON está vacío.' },
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch (err) {
    const detail = err instanceof Error ? err.message : 'Sintaxis inválida';
    return {
      valid: false,
      error: `El texto no es un JSON válido: ${detail}`,
      fieldErrors: { json: 'JSON malformado. Revisa comillas, llaves y comas.' },
    };
  }

  return validateProposalContentClient(parsed);
}

export const validateProposalJsonText = parseAndValidateProposalJson;

export function extractHexColor(colorValue: string): string | null {
  const match = /#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/.exec(colorValue);
  if (!match) return null;
  const rawHex = match[1];
  if (rawHex.length === 3) {
    const expanded = rawHex
      .split('')
      .map((ch) => `${ch}${ch}`)
      .join('');
    return `#${expanded.toUpperCase()}`;
  }
  return `#${rawHex.toUpperCase()}`;
}

export function hexToRgb(hex: string): [number, number, number] | null {
  const normalized = extractHexColor(hex);
  if (!normalized) return null;
  const raw = normalized.slice(1);
  const r = Number.parseInt(raw.slice(0, 2), 16);
  const g = Number.parseInt(raw.slice(2, 4), 16);
  const b = Number.parseInt(raw.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null;
  return [r, g, b];
}

export function uint8ArrayToBase64(bytes: Uint8Array): string {
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

export function validatePdfBytes(
  bytes: Uint8Array,
  filename = 'propuesta.pdf',
  maxSizeBytes = MAX_PDF_SIZE_BYTES
):
  | { valid: true; base64: string; sizeBytes: number; filename: string }
  | { valid: false; error: string } {
  if (bytes.byteLength < 4) {
    return {
      valid: false,
      error: 'El archivo seleccionado está vacío o no es un PDF válido.',
    };
  }

  if (bytes.byteLength > maxSizeBytes) {
    return {
      valid: false,
      error: 'El archivo PDF excede el límite máximo permitido de 5 MB.',
    };
  }

  // %PDF binary signature: 0x25 0x50 0x44 0x46
  if (
    bytes[0] !== 0x25 ||
    bytes[1] !== 0x50 ||
    bytes[2] !== 0x44 ||
    bytes[3] !== 0x46
  ) {
    return {
      valid: false,
      error: 'El archivo no tiene un encabezado binario %PDF válido.',
    };
  }

  const base64 = uint8ArrayToBase64(bytes);
  if (!base64.startsWith('JVBERi') || base64.length > MAX_SAFE_BASE64_LENGTH) {
    return {
      valid: false,
      error: 'No se pudo validar la codificación PDF (máximo 5 MB).',
    };
  }

  return {
    valid: true,
    base64,
    sizeBytes: bytes.byteLength,
    filename,
  };
}

export async function readPdfFileAsBase64(file: File): Promise<
  | { valid: true; base64: string; sizeBytes: number; filename: string }
  | { valid: false; error: string }
> {
  if (file.size === 0) {
    return {
      valid: false,
      error: 'El archivo PDF está vacío.',
    };
  }
  if (file.size > MAX_PDF_SIZE_BYTES) {
    return {
      valid: false,
      error: 'El archivo PDF excede el límite máximo permitido de 5 MB.',
    };
  }

  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  return validatePdfBytes(bytes, file.name || 'propuesta.pdf');
}

export function formatBytesLabel(sizeBytes: number | null | undefined): string {
  if (!sizeBytes || sizeBytes <= 0) return '0 KB';
  if (sizeBytes < 1024) return `${sizeBytes} B`;
  if (sizeBytes < 1024 * 1024) return `${(sizeBytes / 1024).toFixed(1)} KB`;
  return `${(sizeBytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatPortalDate(isoDate: string | undefined): string {
  if (!isoDate) return 'Fecha por confirmar';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString('es-DO', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function buildSection6ApprovalTemplate(
  marca: string,
  version: number,
  dateLabel?: string
): string {
  const effectiveDate =
    dateLabel ??
    new Date().toLocaleDateString('es-DO', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  return `Apruebo la propuesta ${marca}, versión v${version}, de fecha ${effectiveDate}, con los entregables, costos, gastos externos y calendario indicados. Autorizo iniciar la producción. Los materiales finales se revisarán antes de publicarlos.`;
}

export function buildSampleProposalContent(
  project?: ProjectRecord
): ProposalStructuredContent {
  const brand =
    project?.answers.marca && project.answers.marca !== 'por definir'
      ? project.answers.marca
      : project?.name || 'Marca Inmobiliaria Piloto';
  const offer =
    project?.answers.ofertaPrioritaria &&
    project.answers.ofertaPrioritaria !== 'por definir'
      ? project.answers.ofertaPrioritaria
      : 'Página de presentación, asesoría y propiedades autorizadas';
  const audience =
    project?.answers.publico && project.answers.publico !== 'por definir'
      ? project.answers.publico
      : 'Compradores calificados interesados en asesoría clara antes de reservar';
  const zone =
    project?.answers.zona && project.answers.zona !== 'por definir'
      ? project.answers.zona
      : 'Santo Domingo';
  const action =
    project?.answers.accionPrincipal &&
    project.answers.accionPrincipal !== 'por definir'
      ? project.answers.accionPrincipal
      : 'Contactar por WhatsApp para calificación inicial';
  const tone =
    project?.answers.tono && project.answers.tono !== 'por definir'
      ? project.answers.tono
      : 'Claro, profesional, cercano y sin exageraciones';

  return {
    title: `Propuesta Piloto Web y Contenido — ${brand}`,
    summary: `Piloto de 30 días desde el lanzamiento para ${brand} en ${zone}, enfocado en ${action.toLowerCase()} mediante una miniweb de una página y cuatro reels verticales en español.`,
    audience: `${audience} (con rango de referencia: ${project?.answers.presupuestoComprador || 'por definir'}).`,
    positioning: `Asesoría inmobiliaria transparente y verificable para ${brand}, con tono ${tone.toLowerCase()}.`,
    headline: `Asesoría clara en ${zone} para avanzar con seguridad hacia tu próxima propiedad`,
    colors: [
      '#102C46 — Azul marino principal',
      '#2B7A55 — Verde esmeralda de acento',
      '#F8FAFC — Fondo claro neutro',
    ],
    sections: {
      facts: [
        `Marca confirmada: ${brand}`,
        `Oferta prioritaria declarada: ${offer}`,
        `Zona prioritaria: ${zone}`,
        `Atención de contactos: ${project?.answers.atencionContactos || 'por definir'}`,
      ],
      pending: [
        'Confirmar precios, moneda y disponibilidad autorizada de propiedades antes de publicar.',
        'Validar carpeta final de fotografías, logo y testimonios con permiso de uso.',
      ],
      pageOutline: [
        {
          section: '1. Portada',
          purpose: 'Quién eres, a quién ayudas y botón directo a WhatsApp.',
          notes: 'Titular claro sin promesas exageradas.',
        },
        {
          section: '2. Presentación',
          purpose: 'Biografía breve y credenciales verificadas.',
          notes: project?.answers.pruebaConfianza || 'Respaldo por confirmar.',
        },
        {
          section: '3. Oferta',
          purpose:
            'Servicio de asesoría o propiedades autorizadas con precio, moneda y disponibilidad confirmada.',
        },
        {
          section: '4. Confianza',
          purpose:
            'Experiencia, testimonios autorizados o explicación paso a paso del proceso.',
        },
        {
          section: '5. Preguntas frecuentes',
          purpose: 'Resolver objeciones reales del comprador antes del primer contacto.',
        },
        {
          section: '6. Contacto',
          purpose: 'Botón principal a WhatsApp, horario de atención y aviso de privacidad.',
        },
      ],
      sampleScript: `Gancho (0-3s): Si estás evaluando comprar en ${zone} este año, no separes sin confirmar estos tres puntos.\n\nDesarrollo (4-38s): Primero, verifica qué incluye exactamente el precio y en qué moneda se firma. Segundo, revisa el calendario de entrega y condiciones de financiamiento con cifras reales, no aproximadas. Tercero, confirma quién te acompaña desde la visita hasta la firma para evitar sorpresas de último minuto.\n\nCierre (39-48s): Si quieres revisar una opción con números claros, escríbeme por WhatsApp usando el enlace de mi página y coordinamos una llamada breve.`,
      sampleCaption: `Antes de dar un paso en ${zone}, revisa precio, moneda, calendario y respaldo documental. Si quieres orientarte con claridad según tu presupuesto, escríbenos por WhatsApp desde el enlace en nuestra biografía.`,
    },
    reels: [
      {
        title: 'Reel 1 — Presentación y especialidad',
        hook: `Así trabajamos en ${zone} para que compres con números claros desde el día uno.`,
        description: `Presentación de ${brand}, diferenciador real y llamado directo a ${action}. Material: foto/voz o grabación breve.`,
      },
      {
        title: 'Reel 2 — Duda frecuente del comprador',
        hook: '¿Qué debes revisar antes de separar una propiedad en planos o lista?',
        description:
          'Respuesta práctica a una pregunta real del comprador con pasos verificables y llamado a WhatsApp.',
      },
      {
        title: 'Reel 3 — Oferta o proceso paso a paso',
        hook: `Cómo evaluamos opciones en ${zone} según tu presupuesto real.`,
        description: `Explicación del servicio u oferta autorizada (${offer}) sin inventario ficticio. Material: ficha confirmada o guion visual.`,
      },
      {
        title: 'Reel 4 — Objeción y confianza',
        hook: 'Por qué evitar promesas de rentabilidad sin respaldo protege tu inversión.',
        description:
          'Manejo transparente de objeciones con evidencia verificada y llamado único a WhatsApp.',
      },
    ],
    scope: [
      'Una miniweb de una página (6 secciones) enfocada en un llamado principal a WhatsApp.',
      'Cuatro reels verticales en español (40–55 segundos) con subtítulos legibles y sus 4 captions.',
      'Medición orgánica e informe de cierre del piloto de 30 días desde el lanzamiento.',
    ],
    schedule: {
      startCondition:
        'El calendario inicia al recibir la aprobación escrita de la versión vigente y los materiales mínimos autorizados.',
      milestones: [
        { name: 'Vista previa de miniweb y 4 guiones', timing: 'Días 1–5' },
        { name: 'Revisión consolidada y ajustes', timing: 'Días 6–9' },
        { name: 'Entrega final y aprobación para publicar', timing: 'Días 10–12' },
        { name: 'Lanzamiento y seguimiento de 30 días', timing: 'Días 13–42' },
      ],
    },
    fees: {
      pilotPrice: 'USD 450',
      currency: 'USD',
      externalCosts:
        'Dominio, alojamiento pago, suscripciones y pauta publicitaria se cotizan y aprueban por separado.',
      paymentTerms:
        '50% al aprobar esta propuesta para iniciar producción y 50% al entregar los materiales finales listos para publicar.',
      note: 'Tarifa formal propuesta por Perquin para el alcance del piloto; es independiente del presupuesto referencial indicado en el cuestionario.',
    },
    exclusions: [
      'Gestión diaria de cuentas o pauta publicitaria pagada en Meta/Google Ads.',
      'Rodaje presencial, fotografía arquitectónica o compra de bancos pagos.',
      'Propiedades adicionales, múltiples ofertas o cambios de objetivo fuera del alcance aprobado.',
    ],
    responsibilities: {
      client: [
        'Entregar fotos, logo y testimonios autorizados antes de iniciar producción.',
        'Confirmar precios, moneda, disponibilidad y afirmaciones comerciales antes de publicar.',
        'Atender los contactos recibidos por WhatsApp en el horario acordado y registrar citas.',
      ],
      perquin: [
        'Diseñar y preparar la vista previa de la miniweb y las 4 piezas verticales con sus captions.',
        'Consolidar la ronda de revisión incluida y entregar el informe de resultados del piloto.',
        'Solicitar aprobación explícita antes de publicar cualquier material final.',
      ],
    },
    revisions:
      'Incluye una ronda de cambios consolidada sobre esta propuesta y una ronda consolidada sobre los materiales producidos antes de publicar. Las correcciones de errores de Perquin no consumen rondas.',
  };
}

export function formatSampleProposalJson(project?: ProjectRecord): string {
  return JSON.stringify(buildSampleProposalContent(project), null, 2);
}
