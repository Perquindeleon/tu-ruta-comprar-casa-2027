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

export function getJurisdictionAdaptedProgram(
  program: ProgramRecord,
  lang: Ruta55Language,
  jurisdiction?: string
): JurisdictionAdaptedProgram {
  const isEn = lang === 'en';
  const jCode = (jurisdiction ?? '').trim().toUpperCase();
  const title = getFriendlyProgramTitle(program, lang, jCode);

  const exactLoc = jCode
    ? program.locations.find((l) => l.jurisdiction.trim().toUpperCase() === jCode)
    : undefined;
  const fallbackLoc =
    exactLoc ||
    (jCode === 'PR'
      ? program.locations.find((l) => {
          const j = l.jurisdiction.trim().toUpperCase();
          return j === 'ALL_INCLUDING_PR' || j === 'US_AND_PR';
        })
      : program.locations.find((l) => {
          const j = l.jurisdiction.trim().toUpperCase();
          return j === 'US-50+DC' || j === 'US_50_DC' || j === 'ALL_STATES' || j === 'FED';
        })) ||
    program.locations[0];

  const agency = fallbackLoc?.areaOrAgency || program.organization?.responsible || '';
  const guidance = fallbackLoc
    ? isEn
      ? fallbackLoc.guidanceEn || fallbackLoc.guidanceEs
      : fallbackLoc.guidanceEs
    : '';

  const routeUrl = fallbackLoc?.routeUrl || program.startUrl || '';
  const contact = fallbackLoc?.contact || program.contact || '';

  let summary = isEn ? program.summaryEn || program.summaryEs : program.summaryEs;
  let firstStep = isEn
    ? program.firstStepEn || program.firstStepEs
    : program.firstStepEs;

  // When Puerto Rico is selected, prefer PR-specific guidance/firstStep and suppress FL-only copy
  if (jCode === 'PR') {
    if (program.programId.toUpperCase() === 'SNAP') {
      summary = isEn
        ? 'In Puerto Rico, federal SNAP operates as NAP / PAN administered by ADSEF with territory-specific income limits, amounts, and procedures.'
        : 'En Puerto Rico aplica el Programa de Asistencia Nutricional (PAN / ADSEF), con límites, cuantías y trámites propios de la isla (distintos a los de Florida).';
    }
    if (guidance) {
      firstStep = guidance;
    } else if (/florida|access florida|dcf/i.test(firstStep)) {
      firstStep = isEn
        ? 'Contact the Puerto Rico territorial agency (ADSEF / 311 or local office) to confirm current requirements.'
        : 'Comunícate con la agencia territorial de Puerto Rico (ADSEF / 311 u oficina local) para confirmar los requisitos vigentes.';
    }
  } else if (jCode === 'FL' && guidance) {
    firstStep = guidance;
  }

  return {
    title,
    agency,
    guidance,
    routeUrl,
    contact,
    summary,
    firstStep,
  };
}
