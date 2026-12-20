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
  if (/beneficio sujeto a reglas del operador\s*\/\s*operator rules apply/i.test(cleaned)) {
    return lang === 'en' ? 'Benefit subject to operator rules' : 'Beneficio sujeto a reglas del operador';
  }

  // Exact bilingual map for single-column benefitType and ageGuide values from Sheets
  const exactBilingualPairs: Array<[RegExp, string, string]> = [
    [/^Compra de alimentos con tarjeta EBT$/i, 'Compra de alimentos con tarjeta EBT', 'Food assistance via EBT card'],
    [/^Servicio$/i, 'Servicio', 'Service'],
    [/^Orientaci[oó]n$/i, 'Orientación', 'Counseling & guidance'],
    [/^Seguro$/i, 'Seguro', 'Insurance / earned benefit'],
    [/^Descuento$/i, 'Descuento', 'Discount'],
    [/^Pase de pago$/i, 'Pase de pago', 'Discounted pass'],
    [/^Seguro federal de salud,\s*no pago en efectivo$/i, 'Seguro federal de salud, no pago en efectivo', 'Federal health insurance (not cash)'],
    [/^Ayuda de factura o reparaci[oó]n \(modalidades separadas\)$/i, 'Ayuda de factura o reparación (modalidades separadas)', 'Bill or repair assistance (separate tracks)'],
    [/^Ayuda para factura atrasada,\s*no dep[oó]sito$/i, 'Ayuda para factura atrasada, no depósito', 'Past-due bill assistance (not deposit)'],
    [/^Reemplazo de techo en especie,\s*no cheque$/i, 'Reemplazo de techo en especie, no cheque', 'In-kind roof replacement (not cash)'],
    [/^Medicamento elegible sin costo,\s*no reembolso$/i, 'Medicamento elegible sin costo, no reembolso', 'Eligible medication at no cost (not reimbursement)'],
    [/^Sin edad m[ií]nima general$/i, 'Sin edad mínima general', 'No general minimum age'],
    [/^Seg[uú]n medicamento;\s*sin edad m[ií]nima general publicada$/i, 'Según medicamento; sin edad mínima general publicada', 'By medication; no general minimum age published'],
    [/^62\+\s*o ceguera\/discapacidad$/i, '62+ o ceguera/discapacidad', '62+ or blindness/disability'],
    [/^65\+;\s*viudez 50\+;\s*discapacidad 18\+$/i, '65+; viudez 50+; discapacidad 18+', '65+; surviving spouse 50+; disability 18+'],
    [/^65\+\s*durante el a[nñ]o o discapacidad elegible 16\+$/i, '65+ durante el año o discapacidad elegible 16+', '65+ during the year or qualifying disability 16+'],
    [/^65\+\s*o discapacidad total y permanente$/i, '65+ o discapacidad total y permanente', '65+ or total and permanent disability'],
    [/^65\+\s*o discapacidad\s*\/\s*disability$/i, '65+ o discapacidad', '65+ or disability'],
    [/^65\+\s*o 18[–-]64 con SSDI\s*\/\s*or 18[–-]64 with SSDI$/i, '65+ o 18–64 con SSDI', '65+ or 18–64 with SSDI'],
    [/^Seg[uú]n PAAD o SSI\s*\/\s*PAAD or SSI rules$/i, 'Según PAAD o SSI', 'Per PAAD or SSI rules'],
    [/^Sin m[ií]nimo general publicado\s*\/\s*no general minimum published$/i, 'Sin mínimo general publicado', 'No general minimum published'],
    [/^66\+\s*o viudez elegible\s*\/\s*66\+\s*or eligible surviving spouse$/i, '66+ o viudez elegible', '66+ or eligible surviving spouse'],
    [/^65\+\s*o discapacidad\/ceguera elegible\s*\/\s*65\+\s*or qualifying disability\/blindness$/i, '65+ o discapacidad/ceguera elegible', '65+ or qualifying disability/blindness'],
    [/^Sin m[ií]nimo publicado\s*\/\s*No published minimum$/i, 'Sin mínimo publicado', 'No published minimum'],
    [/^65\+\s*seg[uú]n a[nñ]o\s*\/\s*65\+\s*by applicable year$/i, '65+ según año', '65+ by applicable year'],
    [/^2025:\s*65\+\s*o c[oó]nyuge sobreviviente 58\+\s*\/\s*65\+\s*or surviving spouse 58\+$/i, '2025: 65+ o cónyuge sobreviviente 58+', '2025: 65+ or surviving spouse 58+'],
  ];
  for (const [pattern, esText, enText] of exactBilingualPairs) {
    if (pattern.test(cleaned)) {
      return lang === 'en' ? enText : esText;
    }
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
