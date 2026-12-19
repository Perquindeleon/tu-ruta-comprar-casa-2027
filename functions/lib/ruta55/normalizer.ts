import type {
  AvailabilityStatus,
  DirectoryMode,
  EditorialStatus,
  ProgramEligibility,
  ProgramFunding,
  ProgramGuideSection,
  ProgramHomeowner,
  ProgramLocation,
  ProgramOrganization,
  ProgramRecord,
  ProgramSource,
  SyncDiagnostics,
} from '../../../src/ruta55/types';
import { resolveCategorySlug } from '../../../src/ruta55/utils/filterEngine';

export interface RawSheetPayload {
  Programs?: Record<string, unknown>[];
  Locations?: Record<string, unknown>[];
  Eligibility?: Record<string, unknown>[];
  Funding?: Record<string, unknown>[];
  Homeowners?: Record<string, unknown>[];
  Organizations?: Record<string, unknown>[];
  Sources?: Record<string, unknown>[];
  Coverage?: Record<string, unknown>[];
  Immigration?: Record<string, unknown>[];
  Program_Guides?: Record<string, unknown>[];
  syncedAt?: string;
}

function asStr(value: unknown): string {
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return '';
}

const TRACKING_QUERY_PARAMS = new Set([
  'trk',
  'fbclid',
  'gclid',
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
]);

export function validateSafeUrl(rawUrl: unknown): string {
  const str = asStr(rawUrl);
  if (!str) return '';
  try {
    const parsed = new URL(str);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      for (const param of Array.from(parsed.searchParams.keys())) {
        if (TRACKING_QUERY_PARAMS.has(param.toLowerCase())) {
          parsed.searchParams.delete(param);
        }
      }
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

function parseEditorialStatus(rawStatus: string): EditorialStatus {
  const normalized = rawStatus
    .trim()
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\s-]+/g, '_');

  if (!normalized || normalized === 'BORRADOR' || normalized === 'DRAFT') {
    return 'BORRADOR';
  }
  if (
    normalized === 'EN_REVISION' ||
    normalized === 'IN_REVIEW' ||
    normalized === 'REVIEW' ||
    normalized === 'PENDIENTE'
  ) {
    return 'EN_REVISION';
  }
  if (
    normalized === 'APROBADO_CON_OBSERVACIONES' ||
    normalized === 'APPROVED_WITH_NOTES'
  ) {
    return 'APROBADO_CON_OBSERVACIONES';
  }
  if (normalized === 'APROBADO' || normalized === 'APPROVED') {
    return 'APROBADO';
  }
  if (normalized === 'SUSPENDIDO' || normalized === 'SUSPENDED') {
    return 'SUSPENDIDO';
  }
  if (normalized === 'CERRADO' || normalized === 'CLOSED') {
    return 'CERRADO';
  }
  if (normalized === 'RECHAZADO' || normalized === 'REJECTED') {
    return 'RECHAZADO';
  }
  return 'DESCONOCIDO';
}

function parseMinAge(ageGuide: string): number | null {
  if (!ageGuide) return null;
  const match = /\b(5[0-9]|6[0-9]|7[0-9]|8[0-9])\b/.exec(ageGuide);
  if (match) {
    const num = Number.parseInt(match[1], 10);
    return Number.isFinite(num) ? num : null;
  }
  return null;
}

function parseAvailabilityStatus(
  applicationsText: string,
  fundsOrSlotsText: string
): AvailabilityStatus {
  const apps = applicationsText.toLowerCase();
  const combined = `${apps} ${fundsOrSlotsText}`.toLowerCase();
  if (apps.includes('cerrad') || apps.includes('closed')) {
    return 'temporarily_closed';
  }
  if (apps.includes('lista de espera') || apps.includes('waitlist')) {
    return 'waitlist';
  }
  if (apps.includes('fondos limitados') || apps.includes('limited')) {
    return 'limited_funds';
  }
  if (
    apps.includes('abiert') ||
    apps.includes('open') ||
    apps.includes('todo_el_año') ||
    apps.includes('todo_el_ano') ||
    apps.includes('solicitud_continua')
  ) {
    return 'open_applications';
  }
  if (apps.includes('confirmad') || apps.includes('disponible') || apps.includes('active')) {
    return 'available_confirmed';
  }
  if (combined.includes('por_verificar') || combined.includes('por verificar')) {
    return 'pending_verification';
  }
  if (combined.includes('cerrad') || combined.includes('closed')) {
    return 'temporarily_closed';
  }
  if (combined.includes('lista de espera') || combined.includes('waitlist')) {
    return 'waitlist';
  }
  if (combined.includes('fondos limitados') || combined.includes('limited')) {
    return 'limited_funds';
  }
  // Never interpret unknown values as confirmed availability
  return 'pending_verification';
}

const KNOWN_SCOPES = new Set([
  'MARCO_FEDERAL',
  'VÍA_PAN',
  'VIA_PAN',
  'REFERENCIA_LOCAL',
  'POR_VERIFICAR',
  'PLAN_LOCAL',
  'NO_APLICA_MSP_ESTÁNDAR',
  'NO_APLICA_MSP_ESTANDAR',
  'EXCLUIDO',
  'ANTECEDENTE_SSA',
  'STATEWIDE',
  'TERRITORIAL',
]);

const KNOWN_APPLICATIONS = new Set([
  'POR_VERIFICAR',
  'SOLICITUD_CONTINUA',
  'SOLICITUD_CONTINUA_FL',
  'TODO_EL_AÑO',
  'TODO_EL_ANO',
  'CIERRE_PARCIAL',
  'NO_APLICA',
  'SEGÚN_PERÍODO',
  'SEGUN_PERIODO',
  'ABIERTAS',
  'OPEN',
]);

const KNOWN_IMMIGRATION_ASSESSMENTS = new Set([
  'CONDICIONAL',
  'NO_BASTA',
  'POR_VERIFICAR',
  'REVISAR_CAMBIO',
  'SIN_PREGUNTA',
]);

function parseSpanishSupport(text: string, spanishPhone?: string): boolean | null {
  const phoneLower = (spanishPhone ?? '').toLowerCase();
  if (phoneLower.includes('por_verificar') || phoneLower.includes('por verificar')) {
    return null;
  }
  if (phoneLower && phoneLower !== 'no' && phoneLower !== 'n/a') {
    return true;
  }
  const lower = text.toLowerCase();
  if (!lower) return null;
  if (lower.includes('español') || lower.includes('spanish') || lower.includes('biling')) {
    return true;
  }
  return null;
}

function splitSourceIds(raw: unknown): string[] {
  const str = asStr(raw);
  if (!str) return [];
  return str
    .split(/[\s,;|]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export interface NormalizationOutcome {
  programs: ProgramRecord[];
  diagnostics: Omit<
    SyncDiagnostics,
    'connectionState' | 'architecture' | 'lastSyncAt' | 'syncDurationMs' | 'cacheStatus'
  >;
}

const TERRITORIAL_RELEASE_RULES: Record<
  string,
  { allowedJurisdictions: string[]; allowedGuideVariants?: string[]; localAreaOnly?: string }
> = {
  SNAP: { allowedJurisdictions: ['FL'], allowedGuideVariants: ['SNAP_FL'] },
  OAA_MEALS: { allowedJurisdictions: ['FL'], localAreaOnly: 'Osceola' },
  SHIP: { allowedJurisdictions: ['FL', 'PR'] },
  RET: { allowedJurisdictions: ['FL', 'PR'] },
  SSDI: { allowedJurisdictions: ['FL', 'PR'] },
  LIFE: { allowedJurisdictions: ['FL', 'PR'] },
  PASS: { allowedJurisdictions: ['FL', 'PR'] },
  SURV: { allowedJurisdictions: ['FL', 'PR'] },
  MEDICARE: { allowedJurisdictions: ['FL', 'PR'] },
  'FL-FPL-CARE-TO-SHARE': { allowedJurisdictions: ['FL'] },
  'FL-OUC-PROJECT-CARE': { allowedJurisdictions: ['FL'] },
  'FL-ORANGE-HABITAT-ROOF': { allowedJurisdictions: ['FL'], localAreaOnly: 'Orange' },
  'LILLY-CARES': { allowedJurisdictions: ['FL', 'PR'] },
  'FL-OSCEOLA-FHA': { allowedJurisdictions: ['FL'], localAreaOnly: 'Osceola' },
};

function resolveDataDrivenReleaseRule(
  row: Record<string, unknown>,
  programId: string,
  rawLocations: ProgramLocation[]
): { allowedJurisdictions: string[]; allowedGuideVariants?: string[]; localAreaOnly?: string } | null {
  const sheetJurs = asStr(row.allowed_jurisdictions || row.public_jurisdictions)
    .split(/[\s,;]+/)
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean);
  const sheetVariants = asStr(row.allowed_guide_variants)
    .split(/[\s,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (sheetJurs.length > 0) {
    return {
      allowedJurisdictions: sheetJurs,
      allowedGuideVariants: sheetVariants.length > 0 ? sheetVariants : undefined,
      localAreaOnly: asStr(row.local_area_only) || undefined,
    };
  }

  if (TERRITORIAL_RELEASE_RULES[programId]) {
    return TERRITORIAL_RELEASE_RULES[programId];
  }

  // Dynamic fallback ONLY when the sheet explicitly defines verified, non-generic locations
  // (never default to national US-50+DC when territorial rules are absent).
  const explicitVerified = rawLocations
    .map((l) => l.jurisdiction.trim().toUpperCase())
    .filter((j, idx) => {
      if (!j || ['US-50+DC', 'US_50_DC', 'ALL_STATES', 'FED', 'ALL_INCLUDING_PR', 'US_AND_PR'].includes(j)) {
        return false;
      }
      const scope = (rawLocations[idx]?.scope || '').trim().toUpperCase();
      return scope !== 'EXCLUIDO' && scope !== 'POR_VERIFICAR';
    });

  if (explicitVerified.length > 0) {
    return { allowedJurisdictions: Array.from(new Set(explicitVerified)) };
  }

  return null;
}

function isGuideSectionPubliclyApproved(sectionReview: string): boolean {
  const s = parseEditorialStatus(sectionReview);
  if (s === 'APROBADO' || s === 'APROBADO_CON_OBSERVACIONES') return true;
  const upper = sectionReview.trim().toUpperCase();
  return upper === 'LISTO' || upper === 'VERIFICADO' || upper === 'LISTO_PARA_PUBLICAR';
}

export function normalizeRuta55PayloadWithDiagnostics(
  payload: RawSheetPayload,
  mode: DirectoryMode
): NormalizationOutcome {
  const rawPrograms = Array.isArray(payload.Programs) ? payload.Programs : [];
  const rawLocations = Array.isArray(payload.Locations) ? payload.Locations : [];
  const rawEligibility = Array.isArray(payload.Eligibility) ? payload.Eligibility : [];
  const rawFunding = Array.isArray(payload.Funding) ? payload.Funding : [];
  const rawHomeowners = Array.isArray(payload.Homeowners) ? payload.Homeowners : [];
  const rawOrganizations = Array.isArray(payload.Organizations)
    ? payload.Organizations
    : [];
  const rawSources = Array.isArray(payload.Sources) ? payload.Sources : [];
  const rawCoverage = Array.isArray(payload.Coverage) ? payload.Coverage : [];
  const rawImmigration = Array.isArray(payload.Immigration) ? payload.Immigration : [];
  const rawGuides = Array.isArray(payload.Program_Guides) ? payload.Program_Guides : [];

  const validationErrors: string[] = [];

  for (const row of rawImmigration) {
    const assess = asStr(row.assessment).toUpperCase();
    if (assess && !KNOWN_IMMIGRATION_ASSESSMENTS.has(assess)) {
      validationErrors.push(`Valor desconocido en Immigration.assessment: ${assess}`);
    }
  }

  const sourceMap = new Map<string, ProgramSource>();
  for (const row of rawSources) {
    const sourceId = asStr(row.source_id);
    if (!sourceId || sourceMap.has(sourceId)) continue;
    const sourceUrl = validateSafeUrl(row.source_url);
    if (!sourceUrl) {
      validationErrors.push(`Fuente ${sourceId}: URL inválida o vacía`);
      continue;
    }
    // `evidence` internal audit field is intentionally omitted
    sourceMap.set(sourceId, {
      sourceId,
      section: asStr(row.section),
      publisherDomain: asStr(row.publisher_domain),
      sourceUrl,
      title: asStr(row.title) || asStr(row.publisher_domain) || sourceUrl,
      consultedOn: asStr(row.consulted_on),
    });
  }

  const locationsByProgram = new Map<string, ProgramLocation[]>();
  for (const row of rawLocations) {
    const programId = asStr(row.program_id);
    if (!programId) continue;
    const list = locationsByProgram.get(programId) ?? [];
    const locScope = asStr(row.scope);
    const locApps = asStr(row.applications);
    const locJur = asStr(row.jurisdiction).toUpperCase();
    if (locScope && !KNOWN_SCOPES.has(locScope.toUpperCase())) {
      validationErrors.push(`Valor desconocido en Locations.scope (${programId}/${locJur}): ${locScope}`);
    }
    if (locApps && !KNOWN_APPLICATIONS.has(locApps.toUpperCase())) {
      validationErrors.push(`Valor desconocido en Locations.applications (${programId}/${locJur}): ${locApps}`);
    }
    list.push({
      programId,
      jurisdiction: locJur,
      areaOrAgency: asStr(row.area_or_agency),
      scope: locScope,
      applications: locApps,
      guidanceEs: asStr(row.guidance_es),
      guidanceEn: asStr(row.guidance_en),
      routeUrl: validateSafeUrl(row.route_url),
      contact: asStr(row.contact),
      checkedOn: asStr(row.checked_on),
    });
    locationsByProgram.set(programId, list);
  }

  const guidesByProgram = new Map<string, ProgramGuideSection[]>();
  const seenGuideKeys = new Set<string>();
  for (const row of rawGuides) {
    const programId = asStr(row.program_id);
    const jurisdiction = asStr(row.jurisdiction).toUpperCase();
    const guideVariant = asStr(row.guide_variant);
    const sectionKey = asStr(row.section_key);
    if (!programId || !jurisdiction || !sectionKey) continue;

    const compositeKey = `${programId}|${jurisdiction}|${guideVariant}|${sectionKey}`;
    if (seenGuideKeys.has(compositeKey)) {
      validationErrors.push(`Clave duplicada en Program_Guides: ${compositeKey}`);
      continue;
    }
    seenGuideKeys.add(compositeKey);

    const rawUrls = asStr(row.official_urls)
      .split(/\r?\n/)
      .map((u) => validateSafeUrl(u))
      .filter(Boolean);
    const sourceIds = asStr(row.source_ids)
      .split(/[\s,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const sectionReview = asStr(row.section_review);
    if (mode === 'production' && !isGuideSectionPubliclyApproved(sectionReview)) {
      continue;
    }

    const list = guidesByProgram.get(programId) ?? [];
    list.push({
      programId,
      jurisdiction,
      guideVariant,
      sectionKey,
      titleEs: asStr(row.title_es),
      titleEn: asStr(row.title_en),
      bodyEs: asStr(row.body_es),
      bodyEn: asStr(row.body_en),
      sourceIds,
      officialUrls: rawUrls,
      ruleScope: asStr(row.rule_scope),
      verifiedOn: asStr(row.verified_on),
      nextReview: asStr(row.next_review),
      sectionReview,
    });
    guidesByProgram.set(programId, list);
  }

  const eligibilityByProgram = new Map<string, ProgramEligibility>();
  for (const row of rawEligibility) {
    const programId = asStr(row.program_id);
    if (!programId || eligibilityByProgram.has(programId)) continue;
    eligibilityByProgram.set(programId, {
      programId,
      ageGuide: asStr(row.age_guide),
      criteriaEs: asStr(row.criteria_es),
      criteriaEn: asStr(row.criteria_en),
      prepareEs: asStr(row.prepare_es),
      prepareEn: asStr(row.prepare_en) || undefined,
      incomeLimitsEs: asStr(row.income_limits_es) || undefined,
      incomeLimitsEn: asStr(row.income_limits_en) || undefined,
      assetsEs: asStr(row.assets_es) || undefined,
      assetsEn: asStr(row.assets_en) || undefined,
      seniorsRulesEs: asStr(row.seniors_rules_es) || undefined,
      seniorsRulesEn: asStr(row.seniors_rules_en) || undefined,
      immigrationNoteEs: asStr(row.immigration_note_es) || undefined,
      immigrationNoteEn: asStr(row.immigration_note_en) || undefined,
      selfEmployedEs: asStr(row.self_employed_es) || undefined,
      selfEmployedEn: asStr(row.self_employed_en) || undefined,
      checkedOn: asStr(row.checked_on),
    });
  }

  const fundingByProgram = new Map<string, ProgramFunding[]>();
  for (const row of rawFunding) {
    const programId = asStr(row.program_id);
    if (!programId) continue;
    const list = fundingByProgram.get(programId) ?? [];
    const fundApps = asStr(row.applications);
    if (fundApps && !KNOWN_APPLICATIONS.has(fundApps.toUpperCase())) {
      validationErrors.push(`Valor desconocido en Funding.applications (${programId}): ${fundApps}`);
    }
    list.push({
      programId,
      benefitType: asStr(row.benefit_type),
      amountEs: asStr(row.amount_es) || undefined,
      amountEn: asStr(row.amount_en) || undefined,
      valueFrequencyEs: asStr(row.value_frequency_es),
      valueFrequencyEn: asStr(row.value_frequency_en),
      responsible: asStr(row.responsible),
      applications: fundApps,
      fundsOrSlots: asStr(row.funds_or_slots),
      checkedOn: asStr(row.checked_on),
    });
    fundingByProgram.set(programId, list);
  }

  const homeownersByProgram = new Map<string, ProgramHomeowner[]>();
  for (const row of rawHomeowners) {
    const programId = asStr(row.program_id);
    if (!programId) continue;
    const list = homeownersByProgram.get(programId) ?? [];
    list.push({
      programId,
      modality: asStr(row.modality),
      profile: asStr(row.profile),
      benefit: asStr(row.benefit),
      conditions: asStr(row.conditions),
      sourceUrl: validateSafeUrl(row.source_url),
    });
    homeownersByProgram.set(programId, list);
  }

  const orgByProgram = new Map<string, ProgramOrganization>();
  for (const row of rawOrganizations) {
    const programId = asStr(row.program_id);
    if (!programId || orgByProgram.has(programId)) continue;
    orgByProgram.set(programId, {
      programId,
      responsible: asStr(row.responsible),
      contactPoint: asStr(row.contact_point),
      phoneOrRoute: asStr(row.phone_or_route),
      startUrl: validateSafeUrl(row.start_url),
      spanishPhone: asStr(row.spanish_phone),
    });
  }

  const seenProgramIds = new Set<string>();
  const allNormalized: ProgramRecord[] = [];
  let duplicatesDetected = 0;
  let draftsCount = 0;
  let approvedCount = 0;
  let incompleteRecordsCount = 0;
  let rejectedRowsCount = 0;
  let missingRelationsCount = 0;
  let missingSourcesCount = 0;
  const statusBreakdown: Record<EditorialStatus, number> = {
    BORRADOR: 0,
    EN_REVISION: 0,
    APROBADO_CON_OBSERVACIONES: 0,
    APROBADO: 0,
    SUSPENDIDO: 0,
    CERRADO: 0,
    RECHAZADO: 0,
    DESCONOCIDO: 0,
  };

  for (const row of rawPrograms) {
    const programId = asStr(row.program_id);
    const nameOfficial = asStr(row.name_official);
    if (!programId || !nameOfficial) {
      rejectedRowsCount += 1;
      validationErrors.push('Fila en Programs sin program_id o name_official');
      continue;
    }
    if (seenProgramIds.has(programId)) {
      duplicatesDetected += 1;
      continue;
    }
    seenProgramIds.add(programId);

    const reviewStatus = asStr(row.review_status) || 'BORRADOR';
    const editorialStatus = parseEditorialStatus(reviewStatus);
    if (editorialStatus === 'DESCONOCIDO') {
      validationErrors.push(`Estado editorial desconocido en Programs (${programId}): ${reviewStatus}`);
    }
    statusBreakdown[editorialStatus] += 1;

    const publicObservationEs =
      asStr(row.public_observation_es) ||
      asStr(row.observation_es) ||
      asStr(row.observacion_publica);
    const publicObservationEn =
      asStr(row.public_observation_en) ||
      asStr(row.observation_en);

    const isApproved =
      editorialStatus === 'APROBADO' ||
      editorialStatus === 'APROBADO_CON_OBSERVACIONES';
    const isDraft = !isApproved;

    if (isApproved) approvedCount += 1;
    else draftsCount += 1;

    const categoryEs = asStr(row.category_es);
    const rawProgramLocations = locationsByProgram.get(programId) ?? [];
    const releaseRule =
      mode === 'production'
        ? resolveDataDrivenReleaseRule(row, programId, rawProgramLocations)
        : undefined;

    if (mode === 'production' && isApproved && !releaseRule) {
      validationErrors.push(
        `Excluido de producción (${programId}): falta alcance territorial público explícitamente autorizado.`
      );
      continue;
    }

    const locations = releaseRule
      ? (() => {
          const allowed = releaseRule.allowedJurisdictions;
          const kept = rawProgramLocations
            .filter((l) => allowed.includes(l.jurisdiction.toUpperCase()))
            .map((l) => {
              if (releaseRule.localAreaOnly && programId === 'OAA_MEALS') {
                return {
                  ...l,
                  areaOrAgency:
                    l.areaOrAgency && l.areaOrAgency.toLowerCase().includes('osceola')
                      ? l.areaOrAgency
                      : 'Osceola Council on Aging (Condado de Osceola, FL únicamente)',
                  scope: 'Condado de Osceola, FL',
                };
              }
              return l;
            });
          // If a federal US-50+DC program (e.g. RET, SSDI, LIFE, PASS, SURV) lacks an explicit FL row,
          // scope its US-50+DC entry strictly to FL so FL works while NY/TX/NJ remain excluded.
          if (allowed.includes('FL') && !kept.some((l) => l.jurisdiction.toUpperCase() === 'FL')) {
            const fedRow = rawProgramLocations.find((l) =>
              ['US-50+DC', 'US_50_DC', 'ALL_STATES', 'FED'].includes(l.jurisdiction.toUpperCase())
            );
            if (fedRow) {
              kept.unshift({
                ...fedRow,
                jurisdiction: 'FL',
                scope: fedRow.scope || 'Federal / Florida',
              });
            }
          }
          return kept;
        })()
      : rawProgramLocations;
    const isSnapFlOnly =
      programId === 'SNAP' &&
      Boolean(releaseRule) &&
      releaseRule!.allowedJurisdictions.length === 1 &&
      releaseRule!.allowedJurisdictions[0] === 'FL';

    const stripPrPanSentence = (text: string): string =>
      text
        .replace(/\s*Puerto Rico aplica su reglamento PAN\.?/gi, '')
        .replace(/\s*Puerto Rico uses its PAN regulation\.?/gi, '')
        .replace(/\s*Puerto Rico usa PAN y su propia tabla\.?/gi, '')
        .replace(/\s*Puerto Rico uses PAN and its own table\.?/gi, '')
        .replace(/\s*;\s*ADSEF administra PAN territorial/gi, '')
        .replace(/\s*\/\s*Puerto Rico ADSEF/gi, '')
        .replace(/\s*\/\s*PR 311/gi, '')
        .replace(/\s*;\s*PR 311/gi, '')
        .trim();

    const rawEligibilityItem = eligibilityByProgram.get(programId) ?? null;
    const eligibility =
      isSnapFlOnly && rawEligibilityItem
        ? {
            ...rawEligibilityItem,
            criteriaEs: stripPrPanSentence(rawEligibilityItem.criteriaEs),
            criteriaEn: stripPrPanSentence(rawEligibilityItem.criteriaEn),
          }
        : rawEligibilityItem;

    const rawFundingList = fundingByProgram.get(programId) ?? [];
    const funding = isSnapFlOnly
      ? rawFundingList.map((f) => ({
          ...f,
          valueFrequencyEs: stripPrPanSentence(f.valueFrequencyEs),
          valueFrequencyEn: stripPrPanSentence(f.valueFrequencyEn),
          responsible: stripPrPanSentence(f.responsible),
        }))
      : rawFundingList;

    const homeowners = homeownersByProgram.get(programId) ?? [];

    const rawOrg = orgByProgram.get(programId) ?? null;
    const organization =
      isSnapFlOnly && rawOrg
        ? {
            ...rawOrg,
            contactPoint: stripPrPanSentence(rawOrg.contactPoint),
            phoneOrRoute: stripPrPanSentence(rawOrg.phoneOrRoute),
            spanishPhone: rawOrg.spanishPhone ? stripPrPanSentence(rawOrg.spanishPhone) : rawOrg.spanishPhone,
            startUrl: locations[0]?.routeUrl || rawOrg.startUrl,
          }
        : rawOrg;

    const combinedSourceIds = new Set<string>(splitSourceIds(row.source_ids));
    const sources: ProgramSource[] = [];
    for (const sid of combinedSourceIds) {
      const src = sourceMap.get(sid);
      if (!src) continue;
      if (isSnapFlOnly) {
        const sidLower = sid.toLowerCase();
        const urlLower = (src.sourceUrl || '').toLowerCase();
        const domainLower = (src.publisherDomain || '').toLowerCase();
        if (
          sidLower === 'pan' ||
          sidLower === 'pan2' ||
          sidLower === 'smi' ||
          sidLower.includes('pan') ||
          urlLower.includes('adsef.pr.gov') ||
          domainLower.includes('adsef.pr.gov') ||
          urlLower.includes('ncdhhs.gov') ||
          domainLower.includes('ncdhhs.gov')
        ) {
          continue;
        }
      }
      sources.push(src);
    }

    if (!eligibility || locations.length === 0 || funding.length === 0) {
      incompleteRecordsCount += 1;
      missingRelationsCount += 1;
    }
    if (sources.length === 0) {
      missingSourcesCount += 1;
    }

    const summaryEs = asStr(row.summary_es);
    const summaryEn = asStr(row.summary_en);
    const primaryFunding = funding[0];
    const primaryLocation = locations[0];
    const singleTerritorialLocation =
      locations.length === 1 &&
      primaryLocation &&
      !['US-50+DC', 'US_50_DC', 'ALL_STATES', 'FED', 'ALL_INCLUDING_PR', 'US_AND_PR'].includes(
        primaryLocation.jurisdiction.toUpperCase()
      )
        ? primaryLocation
        : undefined;

    const contact =
      (singleTerritorialLocation?.contact || '') ||
      asStr(row.contact) ||
      organization?.phoneOrRoute ||
      primaryLocation?.contact ||
      '';
    const resolvedStartUrl =
      (singleTerritorialLocation?.routeUrl || '') ||
      validateSafeUrl(row.start_url) ||
      organization?.startUrl ||
      primaryLocation?.routeUrl ||
      '';

    if (mode === 'production') {
      if (locations.length === 0) {
        validationErrors.push(
          `Excluido de producción (${programId}): sin ubicaciones autorizadas tras aplicar reglas territoriales.`
        );
        continue;
      }
      if (
        editorialStatus === 'BORRADOR' ||
        editorialStatus === 'EN_REVISION' ||
        editorialStatus === 'SUSPENDIDO' ||
        editorialStatus === 'CERRADO' ||
        editorialStatus === 'RECHAZADO' ||
        editorialStatus === 'DESCONOCIDO'
      ) {
        continue;
      }
      if (
        editorialStatus === 'APROBADO_CON_OBSERVACIONES' &&
        (!publicObservationEs || !summaryEs || (!resolvedStartUrl && !contact))
      ) {
        continue;
      }
    }

    const availabilityStatus: AvailabilityStatus =
      editorialStatus === 'SUSPENDIDO' || editorialStatus === 'CERRADO'
        ? 'temporarily_closed'
        : parseAvailabilityStatus(
            `${primaryFunding?.applications ?? ''} ${primaryLocation?.applications ?? ''}`,
            primaryFunding?.fundsOrSlots ?? ''
          );

    // Separate loan vs 62+ grant for programs like RD504 so under-62 rural homeowners are not excluded
    const criteriaLower = (eligibility?.criteriaEs ?? '').toLowerCase();
    const hasGrantOnlyAge =
      criteriaLower.includes('solo para subvención') ||
      criteriaLower.includes('solo para la subvención') ||
      criteriaLower.includes('subvención: 62+') ||
      (homeowners.some((h) => h.modality.toLowerCase().includes('préstamo')) &&
        homeowners.some((h) => h.modality.toLowerCase().includes('subvención')));

    const computedMinAge = hasGrantOnlyAge
      ? null
      : parseMinAge(eligibility?.ageGuide ?? '');

    allNormalized.push({
      programId,
      categoryEs,
      categorySlug: resolveCategorySlug(categoryEs, programId),
      nameOfficial,
      friendlyTitleEs: asStr(row.friendly_title_es) || undefined,
      friendlyTitleEn: asStr(row.friendly_title_en) || undefined,
      summaryEs,
      summaryEn,
      renewalEs: asStr(row.renewal_es) || undefined,
      renewalEn: asStr(row.renewal_en) || undefined,
      faqEs: asStr(row.faq_es) || undefined,
      faqEn: asStr(row.faq_en) || undefined,
      firstStepEs:
        (singleTerritorialLocation?.guidanceEs || '') || asStr(row.first_step_es),
      firstStepEn:
        (singleTerritorialLocation?.guidanceEn || '') || asStr(row.first_step_en),
      startUrl: resolvedStartUrl,
      contact,
      reviewStatus,
      editorialStatus,
      publicObservationEs: publicObservationEs || undefined,
      publicObservationEn: publicObservationEn || undefined,
      isDraft,
      checkedOn: asStr(row.checked_on),
      minAge: computedMinAge,
      ageExceptionNoteEs: hasGrantOnlyAge
        ? 'Préstamo sin mínimo 62+; subvención exige 62+ años'
        : undefined,
      ageExceptionNoteEn: hasGrantOnlyAge
        ? 'Loan has no 62+ minimum; grant requires age 62+'
        : undefined,
      availabilityStatus,
      spanishSupport: parseSpanishSupport(
        `${summaryEs} ${eligibility?.criteriaEs ?? ''} ${contact}`,
        organization?.spanishPhone
      ),
      locations,
      eligibility,
      funding,
      homeowners,
      organization,
      sources,
      guideSections: (guidesByProgram.get(programId) ?? [])
        .filter((g) => {
          if (!releaseRule) return true;
          if (!releaseRule.allowedJurisdictions.includes(g.jurisdiction.toUpperCase())) {
            return false;
          }
          if (
            releaseRule.allowedGuideVariants &&
            !releaseRule.allowedGuideVariants.includes(g.guideVariant)
          ) {
            return false;
          }
          return true;
        })
        .slice()
        .sort((a, b) => a.sectionKey.localeCompare(b.sectionKey)),
    });
  }

  return {
    programs: allNormalized,
    diagnostics: {
      rawProgramsReceived: rawPrograms.length,
      uniqueProgramsCount: seenProgramIds.size,
      draftsCount,
      approvedCount,
      sourcesCount: sourceMap.size,
      locationsCount: rawLocations.length,
      immigrationProfilesCount: rawImmigration.length,
      coverageRowsCount: rawCoverage.length,
      incompleteRecordsCount,
      duplicatesDetected,
      rejectedRowsCount,
      missingRelationsCount,
      missingSourcesCount,
      statusBreakdown,
      validationErrors: validationErrors.slice(0, 20),
    },
  };
}

/**
 * Backward-compatible wrapper returning normalized ProgramRecord[].
 */
export function normalizeRuta55Payload(
  payload: RawSheetPayload,
  mode: DirectoryMode
): ProgramRecord[] {
  return normalizeRuta55PayloadWithDiagnostics(payload, mode).programs;
}
