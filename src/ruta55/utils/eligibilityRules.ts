import {
  EligibilityGuidanceResult,
  PersonalizedProfile,
  ProgramRecord,
} from '../types';
import {
  normalizeSearchText,
  programMatchesAge,
  programMatchesJurisdiction,
} from './filterEngine';

const MISSING_INFO_ES =
  'Necesitamos confirmar algunos requisitos con la entidad responsable.';
const MISSING_INFO_EN =
  'We need to confirm some requirements with the responsible agency.';

/**
 * Deterministic, source-backed orientation rules.
 * Never uses generative AI, never emits definitive eligibility promises,
 * never infers omitted income as $0 or omitted immigration status,
 * and never removes a program automatically for missing data.
 */
export function evaluateProgramGuidance(
  program: ProgramRecord,
  profile: PersonalizedProfile
): EligibilityGuidanceResult {
  const reasonsEs: string[] = [];
  const reasonsEn: string[] = [];

  // Suspended or closed programs are never active recommendations
  if (
    program.editorialStatus === 'SUSPENDIDO' ||
    program.editorialStatus === 'CERRADO'
  ) {
    return {
      programId: program.programId,
      assessment: 'expressly_excluded',
      reasonsEs: [
        program.editorialStatus === 'SUSPENDIDO'
          ? 'Programa temporalmente suspendido según la última verificación.'
          : 'Programa cerrado actualmente según la última verificación.',
      ],
      reasonsEn: [
        program.editorialStatus === 'SUSPENDIDO'
          ? 'Program is temporarily suspended per latest verification.'
          : 'Program is currently closed per latest verification.',
      ],
      missingInfoEs: null,
      missingInfoEn: null,
    };
  }

  const hasLocationMatch = programMatchesJurisdiction(program, profile.jurisdiction);
  if (profile.jurisdiction && !hasLocationMatch) {
    const jCode = profile.jurisdiction.trim().toUpperCase();
    const excludedLoc = program.locations.find(
      (l) => l.jurisdiction.trim().toUpperCase() === jCode
    );
    const isSsiPr = program.programId === 'SSI' && jCode === 'PR';
    const territorialGuidance = excludedLoc?.guidanceEs || '';
    const territorialGuidanceEn = excludedLoc?.guidanceEn || '';

    return {
      programId: program.programId,
      assessment: 'expressly_excluded',
      reasonsEs: [
        territorialGuidance ||
          (isSsiPr
            ? 'El SSI federal no aplica en Puerto Rico; consulta programas territoriales como AABD o PAN.'
            : 'El programa no registra cobertura en la jurisdicción seleccionada.'),
      ],
      reasonsEn: [
        territorialGuidanceEn ||
          (isSsiPr
            ? 'Federal SSI does not apply in Puerto Rico; ask about territorial programs such as AABD or PAN.'
            : 'This program does not list coverage in the selected jurisdiction.'),
      ],
      missingInfoEs: null,
      missingInfoEn: null,
    };
  }

  // Municipal and local program rules (Bayamón PR, Osceola FL, Orange/Seminole/Polk FL)
  const localArea = normalizeSearchText(profile.countyOrMunicipality);
  if (program.programId === 'PR-BAY-AYUDA') {
    if (!localArea) {
      return {
        programId: program.programId,
        assessment: 'conditional',
        reasonsEs: [
          'Ayuda municipal exclusiva de Bayamón, PR. Indica tu municipio para confirmar si te corresponde.',
        ],
        reasonsEn: [
          'Municipal aid exclusive to Bayamón, PR. Enter your municipality to confirm eligibility.',
        ],
        missingInfoEs: MISSING_INFO_ES,
        missingInfoEn: MISSING_INFO_EN,
      };
    }
    if (!localArea.includes('bayamon')) {
      return {
        programId: program.programId,
        assessment: 'expressly_excluded',
        reasonsEs: ['Ayuda municipal exclusiva para residentes de Bayamón, Puerto Rico.'],
        reasonsEn: ['Municipal assistance exclusive to residents of Bayamón, Puerto Rico.'],
        missingInfoEs: null,
        missingInfoEn: null,
      };
    }
    reasonsEs.push('Programa municipal confirmado para Bayamón, PR.');
    reasonsEn.push('Confirmed municipal program for Bayamón, PR.');
  }

  if (
    program.programId === 'FL-OSCEOLA-SENIOR-HX' ||
    program.programId === 'FL-OSCEOLA-FHA' ||
    (program.programId === 'OAA_MEALS' &&
      program.locations.some((l) => l.areaOrAgency.toLowerCase().includes('osceola')) &&
      !program.locations.some((l) => l.jurisdiction.toUpperCase() === 'US-50+DC'))
  ) {
    if (!localArea) {
      return {
        programId: program.programId,
        assessment: 'conditional',
        reasonsEs: [
          'Ayuda local del Condado de Osceola, FL. Indica tu condado para confirmar si te corresponde.',
        ],
        reasonsEn: [
          'Local assistance for Osceola County, FL. Enter your county to confirm eligibility.',
        ],
        missingInfoEs: MISSING_INFO_ES,
        missingInfoEn: MISSING_INFO_EN,
      };
    }
    if (!localArea.includes('osceola')) {
      return {
        programId: program.programId,
        assessment: 'expressly_excluded',
        reasonsEs: ['Ayuda local exclusiva para propietarios en el Condado de Osceola, Florida.'],
        reasonsEn: ['Local assistance exclusive to homeowners in Osceola County, Florida.'],
        missingInfoEs: null,
        missingInfoEn: null,
      };
    }
    reasonsEs.push('Programa local confirmado para el Condado de Osceola, FL.');
    reasonsEn.push('Confirmed local program for Osceola County, FL.');
  }

  if (program.programId === 'FL-STEPPING-STONE') {
    if (!localArea) {
      return {
        programId: program.programId,
        assessment: 'conditional',
        reasonsEs: [
          'Ayuda local en los condados de Orange, Seminole y Polk, FL. Indica tu condado para confirmar.',
        ],
        reasonsEn: [
          'Local assistance in Orange, Seminole, and Polk counties, FL. Enter your county to confirm.',
        ],
        missingInfoEs: MISSING_INFO_ES,
        missingInfoEn: MISSING_INFO_EN,
      };
    }
    const inCentralFl =
      localArea.includes('orange') ||
      localArea.includes('seminole') ||
      localArea.includes('polk');
    if (!inCentralFl) {
      return {
        programId: program.programId,
        assessment: 'expressly_excluded',
        reasonsEs: ['Ayuda local disponible únicamente en los condados de Orange, Seminole y Polk, FL.'],
        reasonsEn: ['Local program available only in Orange, Seminole, and Polk counties, FL.'],
        missingInfoEs: null,
        missingInfoEn: null,
      };
    }
    reasonsEs.push('Programa local confirmado para tu condado en Florida Central.');
    reasonsEn.push('Confirmed local program for your Central Florida county.');
  }

  if (
    program.programId === 'FL-ORANGE-HABITAT-ROOF' ||
    program.locations.some((l) => l.scope.toLowerCase().includes('orange county'))
  ) {
    if (!localArea) {
      return {
        programId: program.programId,
        assessment: 'conditional',
        reasonsEs: [
          'Ayuda local exclusiva del Condado de Orange, FL. Indica tu condado para confirmar.',
        ],
        reasonsEn: [
          'Local program exclusive to Orange County, FL. Enter your county to confirm.',
        ],
        missingInfoEs: MISSING_INFO_ES,
        missingInfoEn: MISSING_INFO_EN,
      };
    }
    if (!localArea.includes('orange')) {
      return {
        programId: program.programId,
        assessment: 'expressly_excluded',
        reasonsEs: ['Ayuda disponible únicamente para propietarios residentes en Orange County, Florida.'],
        reasonsEn: ['Assistance available exclusively to homeowners residing in Orange County, Florida.'],
        missingInfoEs: null,
        missingInfoEn: null,
      };
    }
    reasonsEs.push('Programa local confirmado para Orange County, FL.');
    reasonsEn.push('Confirmed local program for Orange County, FL.');
  }

  const parsedAge =
    profile.age.trim() !== '' ? Number.parseInt(profile.age.trim(), 10) : null;
  const ageMatches = programMatchesAge(program, {
    age: parsedAge,
    hasDisability: profile.hasDisability,
    isFamilyCaregiver: profile.isFamilyCaregiver,
  });

  // Program-specific documented rules: SCSEP requires unemployment
  if (
    program.programId === 'SCSEP' &&
    (profile.employment === 'w2' || profile.employment === 'ss_and_working')
  ) {
    return {
      programId: program.programId,
      assessment: 'conditional',
      reasonsEs: [
        'SCSEP requiere estar desempleado y cumplir límites de ingreso; la edad sola no basta.',
      ],
      reasonsEn: [
        'SCSEP requires unemployment and income limits; age alone does not qualify.',
      ],
      missingInfoEs: MISSING_INFO_ES,
      missingInfoEn: MISSING_INFO_EN,
    };
  }

  // Program-specific documented rules: USDA 504 (RD504) loan vs 62+ grant
  if (program.programId === 'RD504') {
    if (profile.housing === 'renter') {
      return {
        programId: program.programId,
        assessment: 'expressly_excluded',
        reasonsEs: ['USDA 504 aplica únicamente a propietarios ocupantes en zona rural.'],
        reasonsEn: ['USDA 504 applies only to rural owner-occupants.'],
        missingInfoEs: null,
        missingInfoEn: null,
      };
    }
    if (
      profile.housing === 'homeowner' &&
      profile.isRuralHousing &&
      parsedAge !== null
    ) {
      if (parsedAge < 62) {
        return {
          programId: program.programId,
          assessment: 'conditional',
          reasonsEs: [
            'Préstamo (hasta $40,000 al 1% fijo por 20 años): posible explorar como propietario ocupante rural.',
            'Subvención (hasta $10,000 de por vida): exige 62+ años, por lo que esta vía no aplica aún.',
          ],
          reasonsEn: [
            'Loan (up to $40,000 at 1% fixed for 20 years): possible to explore as a rural owner-occupant.',
            'Grant (up to $10,000 lifetime): requires age 62+, so this track does not apply yet.',
          ],
          missingInfoEs: MISSING_INFO_ES,
          missingInfoEn: MISSING_INFO_EN,
        };
      }
      reasonsEs.push(
        'Préstamo (hasta $40,000) y Subvención (hasta $10,000, 62+): ambas modalidades son compatibles con tu edad y vivienda rural.'
      );
      reasonsEn.push(
        'Loan (up to $40,000) and Grant (up to $10,000, 62+): both modalities align with your age and rural home.'
      );
    }
  }

  if (parsedAge !== null && !Number.isNaN(parsedAge) && !ageMatches && program.minAge !== null) {
    reasonsEs.push(`La edad mínima documentada es ${program.minAge} años.`);
    reasonsEn.push(`Documented minimum age is ${program.minAge}.`);
    return {
      programId: program.programId,
      assessment: 'conditional',
      reasonsEs,
      reasonsEn,
      missingInfoEs: MISSING_INFO_ES,
      missingInfoEn: MISSING_INFO_EN,
    };
  }

  // Handle mixed-status households safely without excluding the household or applying pending rule changes
  if (profile.immigrationStatus === 'mixed_status_household') {
    if (program.programId === 'HCV') {
      reasonsEs.push(
        'Sección 8 (HCV): regla de HUD en revisión normativa; la autoridad de vivienda evalúa asistencia prorrateada cuando corresponda. Confirmar vigencia y lista local.'
      );
      reasonsEn.push(
        'Section 8 (HCV): HUD rule is under regulatory review; the housing agency evaluates prorated assistance where applicable. Confirm current rule and local waitlist.'
      );
    } else {
      reasonsEs.push(
        'En hogares con estatus mixtos, ciertos beneficios pueden solicitarse para miembros elegibles sin excluir todo el hogar.'
      );
      reasonsEn.push(
        'In mixed-status households, certain benefits may be requested for eligible members without excluding the whole household.'
      );
    }
    return {
      programId: program.programId,
      assessment: 'conditional',
      reasonsEs,
      reasonsEn,
      missingInfoEs: MISSING_INFO_ES,
      missingInfoEn: MISSING_INFO_EN,
    };
  }

  if (
    profile.immigrationStatus === 'no_regular_status' ||
    profile.immigrationStatus === 'asylum_pending' ||
    profile.immigrationStatus === 'daca' ||
    profile.immigrationStatus === 'tps' ||
    profile.immigrationStatus === 'lpr_under_5'
  ) {
    const summaryText = normalizeSearchText(
      `${program.eligibility?.criteriaEs ?? ''} ${program.summaryEs}`
    );
    const mentionsCitizenshipOrLpr =
      summaryText.includes('ciudadan') ||
      summaryText.includes('residente permanente') ||
      summaryText.includes('qualified alien');

    if (mentionsCitizenshipOrLpr) {
      reasonsEs.push(
        'Evaluar por programa y regla estatal; la categoría migratoria o autorización de trabajo sola no determina elegibilidad.'
      );
      reasonsEn.push(
        'Evaluate per program and state rule; immigration status or work authorization alone does not determine eligibility.'
      );
      return {
        programId: program.programId,
        assessment: 'insufficient_status_alone',
        reasonsEs,
        reasonsEn,
        missingInfoEs: MISSING_INFO_ES,
        missingInfoEn: MISSING_INFO_EN,
      };
    }
  }

  if (
    program.programId === 'SCSEP' &&
    profile.employment === 'unemployed'
  ) {
    reasonsEs.push('Situación de desempleo alineada con SCSEP (sujeto a límite de ingreso y cupos).');
    reasonsEn.push('Unemployed status aligns with SCSEP (subject to income limits and slots).');
  }

  // Territorial pending verification (e.g., MSP and PACE in Puerto Rico marked POR_VERIFICAR)
  if (profile.jurisdiction) {
    const jCode = profile.jurisdiction.trim().toUpperCase();
    const matchingJurLoc = program.locations.find(
      (l) => l.jurisdiction.trim().toUpperCase() === jCode
    );
    if (matchingJurLoc && matchingJurLoc.scope.trim().toUpperCase() === 'POR_VERIFICAR') {
      return {
        programId: program.programId,
        assessment: 'requires_verification',
        reasonsEs: [
          `Cobertura en ${jCode} pendiente de verificación oficial (${matchingJurLoc.areaOrAgency || 'entidad responsable'}).`,
        ],
        reasonsEn: [
          `Coverage in ${jCode} is pending official verification (${matchingJurLoc.areaOrAgency || 'responsible agency'}).`,
        ],
        missingInfoEs: MISSING_INFO_ES,
        missingInfoEn: MISSING_INFO_EN,
      };
    }
  }

  // Veterans & Caregivers & Medicare & 1099 context
  if (['VAP', 'HISA', 'BUR'].includes(program.programId)) {
    if (profile.isVeteran) {
      reasonsEs.push('Perfil de veterano alineado con programas VA.');
      reasonsEn.push('Veteran profile aligns with VA programs.');
    } else {
      return {
        programId: program.programId,
        assessment: 'conditional',
        reasonsEs: ['Programa orientado a veteranos elegibles o familiares sobrevivientes según reglas del VA.'],
        reasonsEn: ['Program oriented toward eligible veterans or surviving family members per VA rules.'],
        missingInfoEs: MISSING_INFO_ES,
        missingInfoEn: MISSING_INFO_EN,
      };
    }
  }

  if (program.programId === 'NFCSP' && profile.isFamilyCaregiver) {
    reasonsEs.push('Perfil de cuidador familiar alineado con el programa.');
    reasonsEn.push('Family caregiver profile aligns with this program.');
  }

  // MED is strictly Medicaid — never associate MED with Medicare
  if (
    profile.hasMedicare &&
    ['MEDICARE', 'LIS', 'MSP', 'SHIP', 'PACE'].includes(program.programId)
  ) {
    reasonsEs.push('Compatible con cobertura de Medicare.');
    reasonsEn.push('Compatible with Medicare coverage.');
  }

  if (profile.employment === 'self_employed_1099') {
    reasonsEs.push('Con ingresos 1099 se evalúa ingreso neto tras gastos deducibles documentados.');
    reasonsEn.push('With 1099 income, net income after documented deductible expenses is typically reviewed.');
  }

  // Never infer omitted income or omitted immigration status
  if (profile.preferNotToAnswerEconomy || profile.immigrationStatus === '') {
    reasonsEs.push(
      'No se infieren ingresos ni estatus migratorio omitidos; confirmar requisitos directamente con la entidad.'
    );
    reasonsEn.push(
      'Omitted income or immigration status is never inferred; confirm requirements with the agency.'
    );
  }

  const hasMissingCoreData =
    !program.eligibility ||
    (!program.eligibility.criteriaEs && !program.eligibility.criteriaEn) ||
    program.locations.length === 0;

  if (hasMissingCoreData) {
    return {
      programId: program.programId,
      assessment: 'requires_verification',
      reasonsEs: ['Faltan detalles documentados para orientar este requisito.'],
      reasonsEn: ['Documented details are incomplete for full orientation.'],
      missingInfoEs: MISSING_INFO_ES,
      missingInfoEn: MISSING_INFO_EN,
    };
  }

  if (profile.jurisdiction) {
    reasonsEs.push(`Cobertura compatible con ${profile.jurisdiction}.`);
    reasonsEn.push(`Coverage compatible with ${profile.jurisdiction}.`);
  }
  if (parsedAge !== null && !Number.isNaN(parsedAge) && ageMatches) {
    reasonsEs.push('Edad compatible con la guía del programa.');
    reasonsEn.push('Age aligns with program guidance.');
  }

  return {
    programId: program.programId,
    assessment: 'possible',
    reasonsEs,
    reasonsEn,
    missingInfoEs: null,
    missingInfoEn: null,
  };
}
