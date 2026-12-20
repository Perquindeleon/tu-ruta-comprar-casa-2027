import { US_JURISDICTIONS } from '../data/config';
import { programMatchesJurisdiction } from './filterEngine';
import type { ProgramRecord, Ruta55Language } from '../types';

const FRIENDLY_TITLES: Record<string, { es: string; en: string }> = {
  SNAP: {
    es: 'SNAP — Ayuda para comprar alimentos',
    en: 'SNAP — Food assistance for households',
  },
  MEDICARE: {
    es: 'Medicare — Seguro federal de salud (Partes A y B)',
    en: 'Medicare — Federal health insurance (Parts A & B)',
  },
  MED: {
    es: 'Medicaid — Cobertura médica y cuidado prolongado',
    en: 'Medicaid — Health coverage and long-term care',
  },
  MSP: {
    es: 'MSP — Ahorro en primas y gastos de Medicare',
    en: 'MSP — Help paying Medicare premiums & costs',
  },
  LIS: {
    es: 'Extra Help (LIS) — Ahorro en medicamentos Parte D',
    en: 'Extra Help (LIS) — Part D prescription drug savings',
  },
  RD504: {
    es: 'USDA 504 — Préstamos y subvenciones para reparar tu hogar rural',
    en: 'USDA 504 — Rural home repair loans and grants',
  },
  HCV: {
    es: 'Sección 8 (HCV) — Subsidio para alquiler de vivienda',
    en: 'Section 8 (HCV) — Rental housing choice voucher',
  },
  LIHEAP: {
    es: 'LIHEAP — Ayuda para pagar electricidad y calefacción',
    en: 'LIHEAP — Help with electricity and heating bills',
  },
  WAP: {
    es: 'WAP — Mejoras para ahorrar energía en tu vivienda',
    en: 'WAP — Home weatherization and energy savings',
  },
  SCSEP: {
    es: 'SCSEP — Capacitación laboral remunerada para 55+',
    en: 'SCSEP — Paid job training for adults 55+',
  },
  NFCSP: {
    es: 'NFCSP — Apoyo para cuidadores familiares',
    en: 'NFCSP — Support for family caregivers',
  },
};

export function getFriendlyProgramTitle(
  program: ProgramRecord,
  lang: Ruta55Language,
  jurisdiction?: string
): string {
  const jCode = (jurisdiction ?? '').trim().toUpperCase();
  const pid = program.programId.toUpperCase();

  if (jCode === 'PR') {
    if (pid === 'SNAP') {
      return lang === 'en'
        ? 'NAP / PAN (ADSEF) — Nutrition Assistance Program in Puerto Rico'
        : 'PAN (ADSEF) — Programa de Asistencia Nutricional en Puerto Rico';
    }
    if (pid === 'MED') {
      return lang === 'en'
        ? 'Medicaid Puerto Rico (Plan Vital / ASES) — Health Coverage'
        : 'Medicaid Puerto Rico (Plan Vital / ASES) — Cobertura médica';
    }
  }

  const fromSheet =
    lang === 'en'
      ? program.friendlyTitleEn || program.friendlyTitleEs
      : program.friendlyTitleEs;
  if (fromSheet && fromSheet.trim() !== '') {
    return fromSheet.trim();
  }

  const mapped = FRIENDLY_TITLES[pid];
  if (mapped) {
    return lang === 'en' ? mapped.en : mapped.es;
  }

  return program.nameOfficial;
}

export interface JurisdictionAdaptedProgram {
  title: string;
  agency: string;
  guidance: string;
  routeUrl: string;
  contact: string;
  summary: string;
  firstStep: string;
}

export const SNAP_DIRECTORY = 'https://www.fns.usda.gov/snap/state-directory';

// The shared SNAP record was authored for Florida. Only location-specific
// records (never its base fields) can supply instructions outside Florida.
export function programForJurisdiction(raw: ProgramRecord, jurisdiction = ''): ProgramRecord {
  const code = jurisdiction.trim().toUpperCase();
  const exact = raw.locations.filter(l => l.jurisdiction.trim().toUpperCase() === code);
  const covered = programMatchesJurisdiction(raw, code);
  const locations = !code ? raw.locations : !covered ? [] : exact.length ? exact :
    raw.locations.filter(l => programMatchesJurisdiction({ ...raw, locations: [l] }, code));
  if (raw.programId.toUpperCase() !== 'SNAP') {
    return code && covered ? { ...raw, locations } : raw;
  }
  if ((code === 'FL' && exact.length) ||
      (!code && locations.length && locations.every(l => l.jurisdiction === 'FL'))) {
    const stripPanComparison = (copy?: string) => copy?.replace(
      /\s*Puerto Rico (?:usa PAN y su propia tabla|uses PAN and its own table)\.?/gi,
      ''
    ).trim();
    return {
      ...raw,
      locations,
      funding: raw.funding.map(funding => ({
        ...funding,
        amountEs: stripPanComparison(funding.amountEs),
        amountEn: stripPanComparison(funding.amountEn),
        valueFrequencyEs: stripPanComparison(funding.valueFrequencyEs) ?? '',
        valueFrequencyEn: stripPanComparison(funding.valueFrequencyEn) ?? '',
      })),
      sources: raw.sources.filter(s => !/adsef|\.pr\.gov/i.test(s.sourceUrl)),
    };
  }

  // A federal coverage row is not a verified state application route.
  const local = covered && code ? exact.find(l => l.routeUrl || l.guidanceEs || l.guidanceEn || l.contact) : undefined;
  const pan = code === 'PR' && covered && exact.length > 0;
  const state = US_JURISDICTIONS.find(j => j.code === code);
  const startUrl = local?.routeUrl || (pan ? 'https://serviciosenlinea.adsef.pr.gov/adsefdigital/Security/Login.aspx' : SNAP_DIRECTORY);
  const firstStepEs = pan ? 'Consulta los requisitos del PAN con ADSEF Digital o llama al 311.' :
    local?.guidanceEs || `Busca ${state?.labelEs || 'tu estado'} en el directorio oficial del USDA para consultar los requisitos y solicitar SNAP.`;
  const firstStepEn = pan ? 'Check PAN requirements with ADSEF Digital or call 311.' :
    local?.guidanceEn || `Find ${state?.labelEn || 'your state'} in the official USDA directory to check requirements and apply for SNAP.`;
  const contact = local?.contact || '';
  return {
    ...raw,
    nameOfficial: pan ? 'PAN · ADSEF' : 'SNAP',
    friendlyTitleEs: pan ? getFriendlyProgramTitle(raw, 'es', code) : FRIENDLY_TITLES.SNAP.es,
    friendlyTitleEn: pan ? getFriendlyProgramTitle(raw, 'en', code) : FRIENDLY_TITLES.SNAP.en,
    summaryEs: pan ? 'El PAN de Puerto Rico ayuda a comprar alimentos y tiene sus propias reglas de elegibilidad.' :
      'SNAP ayuda a los hogares con ingresos limitados a comprar alimentos. Cada estado gestiona sus solicitudes.',
    summaryEn: pan ? 'Puerto Rico’s Nutrition Assistance Program (PAN) helps households buy food and has its own eligibility rules.' :
      'SNAP helps households with limited income buy food. Each state handles its own applications.',
    firstStepEs, firstStepEn, startUrl, contact,
    locations: (code ? locations : locations.filter(l => l.jurisdiction.length > 2)).map(l => ({
      ...l, areaOrAgency: pan ? 'ADSEF · PAN' : local ? l.areaOrAgency : 'USDA',
      guidanceEs: firstStepEs, guidanceEn: firstStepEn, routeUrl: startUrl, contact,
    })),
    guideSections: local ? raw.guideSections?.filter(g => g.jurisdiction === code) : [],
    eligibility: null, funding: [], organization: null, homeowners: [],
    sources: local ? raw.sources.filter(s => s.sourceUrl === startUrl || (pan && /\.pr\.gov\//i.test(s.sourceUrl))) : [],
    publicObservationEs: undefined, publicObservationEn: undefined,
    renewalEs: undefined, renewalEn: undefined, faqEs: undefined, faqEn: undefined,
    ageExceptionNoteEs: undefined, ageExceptionNoteEn: undefined,
  };
}

export function getJurisdictionAdaptedProgram(
  raw: ProgramRecord,
  lang: Ruta55Language,
  jurisdiction?: string
): JurisdictionAdaptedProgram {
  const program = programForJurisdiction(raw, jurisdiction);
  const isEn = lang === 'en';
  const location = jurisdiction || program.locations.length === 1 ? program.locations[0] : undefined;
  const guidance = (isEn ? location?.guidanceEn : location?.guidanceEs) || '';
  return {
    title: getFriendlyProgramTitle(program, lang, jurisdiction),
    agency: location?.areaOrAgency || program.organization?.responsible || '',
    guidance,
    routeUrl: location?.routeUrl || program.startUrl || '',
    contact: location?.contact || program.contact || '',
    summary: isEn ? program.summaryEn || program.summaryEs : program.summaryEs,
    firstStep: guidance || (isEn ? program.firstStepEn || program.firstStepEs : program.firstStepEs),
  };
}
