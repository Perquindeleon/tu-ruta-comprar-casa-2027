import type { EditorialStatus, Ruta55Language } from '../types';

const INTERNAL_CODE_MAP: Record<string, { es: string; en: string }> = {
  POR_VERIFICAR: {
    es: 'Información pendiente de confirmación oficial',
    en: 'Information pending official confirmation',
  },
  'US-50+DC': {
    es: 'Los 50 estados y Washington D.C.',
    en: 'All 50 states and Washington, D.C.',
  },
  FED: {
    es: 'Cobertura federal (confirmar reglas locales)',
    en: 'Federal coverage (confirm local rules)',
  },
  NO_BASTA: {
    es: 'Este requisito por sí solo no determina elegibilidad',
    en: 'This factor alone does not determine eligibility',
  },
  REVISAR_CAMBIO: {
    es: 'Regla sujeta a cambios recientes; confirmar con la entidad',
    en: 'Rule subject to recent changes; confirm with the agency',
  },
  MARCO_FEDERAL: {
    es: 'Marco federal con administración estatal o local',
    en: 'Federal framework administered at state or local level',
  },
  'VÍA_PAN': {
    es: 'Ruta territorial propia en Puerto Rico (PAN)',
    en: 'Territorial program in Puerto Rico (PAN)',
  },
  VIA_PAN: {
    es: 'Ruta territorial propia en Puerto Rico (PAN)',
    en: 'Territorial program in Puerto Rico (PAN)',
  },
  PLAN_LOCAL: {
    es: 'Programa municipal o del condado',
    en: 'Municipal or county-level program',
  },
  REFERENCIA_LOCAL: {
    es: 'Orientación mediante oficina o agencia local',
    en: 'Guidance through a local office or agency',
  },
  EXCLUIDO: {
    es: 'No aplica en esta jurisdicción',
    en: 'Not available in this jurisdiction',
  },
  ANTECEDENTE_SSA: {
    es: 'Referencia de seguridad social administrada por la SSA',
    en: 'Social Security reference administered by SSA',
  },
  TODO_EL_AÑO: {
    es: 'Solicitudes abiertas todo el año',
    en: 'Applications open year-round',
  },
  TODO_EL_ANO: {
    es: 'Solicitudes abiertas todo el año',
    en: 'Applications open year-round',
  },
  CIERRE_PARCIAL: {
    es: 'Cierre parcial o lista de espera en algunas oficinas',
    en: 'Partial closure or waitlist in some local offices',
  },
  NO_APLICA: {
    es: 'No aplica en esta ruta',
    en: 'Does not apply on this path',
  },
  NO_APLICA_MSP_ESTÁNDAR: {
    es: 'MSP estándar no aplica en Puerto Rico (consultar Medicare Platino / SHIP)',
    en: 'Standard MSP does not apply in Puerto Rico (ask about Medicare Platino / SHIP)',
  },
  NO_APLICA_MSP_ESTANDAR: {
    es: 'MSP estándar no aplica en Puerto Rico (consultar Medicare Platino / SHIP)',
    en: 'Standard MSP does not apply in Puerto Rico (ask about Medicare Platino / SHIP)',
  },
  SOLICITUD_CONTINUA: {
    es: 'Solicitudes continuas durante el año',
    en: 'Applications accepted on an ongoing basis',
  },
  SOLICITUD_CONTINUA_FL: {
    es: 'Solicitudes continuas en Florida',
    en: 'Ongoing applications in Florida',
  },
  SEGÚN_PERÍODO: {
    es: 'Según período oficial de inscripción',
    en: 'According to official enrollment periods',
  },
  SEGUN_PERIODO: {
    es: 'Según período oficial de inscripción',
    en: 'According to official enrollment periods',
  },
  NO_APLICA_CUPOS_FL: {
    es: 'Sin límite de cupos locales en Florida',
    en: 'No local slot cap in Florida',
  },
};

const EMPTY_SENTINELS = new Set(['', 'null', 'undefined', 'nan', 'n/a', 'na']);

/**
 * Converts internal spreadsheet/system codes into warm, readable bilingual text.
 * Never exposes raw codes like POR_VERIFICAR, US-50+DC, NULL, undefined, or NaN.
 */
export function humanizeInternalText(
  raw: string | null | undefined,
  lang: Ruta55Language,
  fallbackEs = 'Consultar con la entidad responsable',
  fallbackEn = 'Confirm with the responsible agency'
): string {
  const trimmed = typeof raw === 'string' ? raw.trim() : '';
  if (EMPTY_SENTINELS.has(trimmed.toLowerCase())) {
    return lang === 'en' ? fallbackEn : fallbackEs;
  }

  const upperKey = trimmed.toUpperCase().replace(/\s+/g, '_');
  const direct = INTERNAL_CODE_MAP[upperKey];
  if (direct) {
    return lang === 'en' ? direct.en : direct.es;
  }

  // Strip internal operator/FIPS prefixes before returning
  let cleaned = trimmed
    .replace(/\b(?:RED_OPERADOR|ESTATAL_VIA_LOCAL|ESTATAL_CON_PROVEEDOR)\s*·\s*/gi, '')
    .replace(/\s*·?\s*\b(?:CONDADO|COUNTY)\s*·?\s*\d{5}\b/gi, '')
    .replace(/\s*·?\s*\bFIPS\s*:?\s*\d{5}\b/gi, '')
    .replace(/^\s*·\s*|\s*·\s*$/g, '')
    .replace(/\s*·\s*·\s*/g, ' · ')
    .trim();

  // Split concatenated bilingual strings like "Beneficio sujeto a reglas del programa / Program rules apply"
  if (/beneficio sujeto a reglas del programa\s*\/\s*program rules apply/i.test(cleaned)) {
    return lang === 'en' ? 'Program rules apply' : 'Beneficio sujeto a reglas del programa';
  }

  // Translate common Spanish-only sheet phrases when viewing in English
  if (lang === 'en') {
    cleaned = cleaned
      .replace(/Sin mínim[oa] de edad publicad[oa]/gi, 'No published minimum age')
      .replace(/Sin edad mínima publicada/gi, 'No published minimum age')
      .replace(/65\+\s*al 31 de diciembre del año fiscal/gi, '65+ as of Dec 31 of the tax year')
      .replace(/solo compañías participantes de la CPUC/gi, 'CPUC participating utilities only')
      .replace(/Solo direcciones atendidas por APS/gi, 'APS service addresses only');
  }

  // Replace embedded internal tokens if mixed inside a longer sentence
  for (const [code, labels] of Object.entries(INTERNAL_CODE_MAP)) {
    const tokenRegex = new RegExp(`\\b${code.replace(/[+]/g, '\\+')}\\b`, 'gi');
    if (tokenRegex.test(cleaned)) {
      cleaned = cleaned.replace(tokenRegex, lang === 'en' ? labels.en : labels.es);
    }
  }
  return cleaned;
}

/**
 * Returns a short, scannable frequency label (e.g. Mensual, Anual, Pago único, Según uso)
 * so the Frequency field never repeats long calculation paragraphs.
 */
export function humanizeFrequencyShort(
  raw: string | null | undefined,
  lang: Ruta55Language,
  fallbackEs = 'Según reglas del programa',
  fallbackEn = 'By program rules'
): string {
  const cleaned = humanizeInternalText(raw, lang, '', '');
  if (!cleaned) return lang === 'en' ? fallbackEn : fallbackEs;

  const lower = cleaned.toLowerCase();
  if (lower.includes('mensual') || lower.includes('monthly') || lower.includes('cada mes')) {
    return lang === 'en' ? 'Monthly' : 'Mensual';
  }
  if (lower.includes('anual') || lower.includes('annual') || lower.includes('cada año') || lower.includes('yearly')) {
    return lang === 'en' ? 'Annual' : 'Anual';
  }
  if (lower.includes('único') || lower.includes('unico') || lower.includes('one-time') || lower.includes('one time')) {
    return lang === 'en' ? 'One-time' : 'Pago único';
  }
  if (lower.includes('por viaje') || lower.includes('cada viaje') || lower.includes('según uso') || lower.includes('per trip') || lower.includes('usage')) {
    return lang === 'en' ? 'Based on usage' : 'Según uso';
  }
  if (lower.includes('período') || lower.includes('periodo') || lower.includes('enrollment') || lower.includes('ciclo')) {
    return lang === 'en' ? 'By enrollment period' : 'Según período';
  }
  if (lower.includes('continuo') || lower.includes('todo el año') || lower.includes('year-round') || lower.includes('ongoing')) {
    return lang === 'en' ? 'Ongoing' : 'Continuo';
  }
  if (cleaned.length > 36) {
    return lang === 'en' ? fallbackEn : fallbackEs;
  }
  return cleaned;
}

export function humanizeAgeGuide(
  rawAge: string | undefined | null,
  lang: Ruta55Language,
  fallbackEs = 'Según reglas del programa',
  fallbackEn = 'Based on program rules'
): string {
  const clean = (rawAge ?? '').trim();
  if (!clean) return lang === 'en' ? fallbackEn : fallbackEs;
  const upper = clean.toUpperCase();
  if (upper === 'MEDICARE' || upper.startsWith('MEDICARE /')) {
    return lang === 'en'
      ? 'Medicare beneficiaries (65+ or eligible)'
      : 'Personas con Medicare (65+ o elegibles)';
  }
  if (upper === 'HOGAR' || upper === 'HOUSEHOLD' || upper === 'POR HOGAR') {
    return lang === 'en'
      ? 'All ages (based on household rules)'
      : 'Todas las edades (según reglas del hogar)';
  }
  if (upper === 'TODAS' || upper === 'ALL' || upper === 'N/A' || upper === 'SIN MÍNIMO' || upper === 'SIN MINIMO') {
    return lang === 'en' ? 'No minimum age requirement' : 'Sin edad mínima general';
  }
  return humanizeInternalText(clean, lang, fallbackEs, fallbackEn);
}

export function humanizeEditorialStatus(
  status: EditorialStatus | string | undefined,
  lang: Ruta55Language
): { label: string; toneClass: string } {
  switch (status) {
    case 'APROBADO':
      return {
        label: lang === 'en' ? 'Approved' : 'Aprobado',
        toneClass: 'bg-emerald-100 text-emerald-900 border-emerald-300',
      };
    case 'APROBADO_CON_OBSERVACIONES':
      return {
        label: lang === 'en' ? 'Verified · check conditions' : 'Verificado · revisa condiciones',
        toneClass: 'bg-sky-100 text-sky-900 border-sky-300',
      };
    case 'EN_REVISION':
      return {
        label: lang === 'en' ? 'In review' : 'En revisión',
        toneClass: 'bg-amber-100 text-amber-900 border-amber-300',
      };
    case 'SUSPENDIDO':
      return {
        label: lang === 'en' ? 'Suspended' : 'Suspendido',
        toneClass: 'bg-rose-100 text-rose-900 border-rose-300',
      };
    case 'CERRADO':
      return {
        label: lang === 'en' ? 'Closed' : 'Cerrado',
        toneClass: 'bg-slate-200 text-slate-900 border-slate-300',
      };
    case 'BORRADOR':
    default:
      return {
        label: lang === 'en' ? 'DRAFT' : 'BORRADOR',
        toneClass: 'bg-[#F4AB24] text-[#0C2339] border-[#0C2339]/20',
      };
  }
}
