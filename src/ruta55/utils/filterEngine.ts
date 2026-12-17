import { RUTA55_CATEGORIES } from '../data/config';
import type {
  DirectoryMode,
  ProgramRecord,
  QuickSearchFilters,
  Ruta55Language,
} from '../types';

export function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Resolves a raw Google Sheets `category_es` string to an extensible category slug.
 */
export function resolveCategorySlug(
  rawCategory: string,
  programId?: string
): string {
  const pid = (programId ?? '').trim().toUpperCase();
  if (pid === 'NFCSP') return 'cuidadores-familiares';

  const normalized = normalizeSearchText(rawCategory);
  if (!normalized) return 'organizaciones-privadas';

  for (const cat of RUTA55_CATEGORIES) {
    if (cat.slug === normalized) return cat.slug;
    if (normalizeSearchText(cat.labelEs) === normalized) return cat.slug;
    if (normalizeSearchText(cat.labelEn) === normalized) return cat.slug;
    if (cat.keywords.some((kw) => normalized.includes(normalizeSearchText(kw)))) {
      return cat.slug;
    }
  }

  return 'organizaciones-privadas';
}

/**
 * Strictly enforces production vs preview visibility.
 * In production mode, draft or unapproved records are NEVER returned.
 */
export function filterVisiblePrograms(
  programs: ProgramRecord[],
  mode: DirectoryMode
): ProgramRecord[] {
  if (mode === 'preview') {
    return programs;
  }
  return programs.filter((p) => {
    if (p.editorialStatus) {
      return (
        p.editorialStatus === 'APROBADO' ||
        p.editorialStatus === 'APROBADO_CON_OBSERVACIONES'
      );
    }
    return !p.isDraft && p.reviewStatus.trim().toLowerCase() === 'approved';
  });
}

/**
 * Checks whether a program explicitly covers a jurisdiction.
 * NEVER assumes a federal program automatically covers Puerto Rico or all states
 * unless explicitly documented in `locations`.
 */
export function programMatchesJurisdiction(
  program: ProgramRecord,
  selectedCode: string
): boolean {
  const code = selectedCode.trim().toUpperCase();
  if (!code) return true;

  // Never automatically discard a program if location metadata is missing
  if (!program.locations || program.locations.length === 0) {
    return true;
  }

  // If the program explicitly marks this jurisdiction as EXCLUIDO / NO_APLICA*, exclude it
  const isExplicitlyExcluded = program.locations.some((loc) => {
    const j = loc.jurisdiction.trim().toUpperCase();
    if (j !== code) return false;
    const scope = loc.scope.trim().toUpperCase();
    const apps = loc.applications.trim().toUpperCase();
    return (
      scope === 'EXCLUIDO' ||
      scope.startsWith('NO_APLICA') ||
      apps === 'NO_APLICA' ||
      apps.startsWith('NO_APLICA_')
    );
  });
  if (isExplicitlyExcluded) return false;

  return program.locations.some((loc) => {
    const j = loc.jurisdiction.trim().toUpperCase();
    if (j === code) return true;
    if (j === 'ALL_INCLUDING_PR' || j === 'US_AND_PR') return true;
    if (
      code !== 'PR' &&
      (j === 'US-50+DC' ||
        j === 'US_50_DC' ||
        j === 'ALL_STATES' ||
        j === 'FED')
    ) {
      return true;
    }
    return false;
  });
}

export interface AgeFilterContext {
  age: number | null;
  hasDisability?: boolean;
  isFamilyCaregiver?: boolean;
}

/**
 * Checks age compatibility while preserving programs with missing age rules
 * or documented exceptions (e.g. disability or caregiver exceptions).
 */
export function programMatchesAge(
  program: ProgramRecord,
  ctx: AgeFilterContext
): boolean {
  if (ctx.age === null || Number.isNaN(ctx.age)) return true;
  // Never exclude automatically when age requirement is undocumented
  if (program.minAge === null || program.minAge === undefined) return true;
  if (ctx.age >= program.minAge) return true;

  const exceptionText = normalizeSearchText(
    `${program.ageExceptionNoteEs ?? ''} ${program.ageExceptionNoteEn ?? ''} ${program.eligibility?.ageGuide ?? ''}`
  );

  if (ctx.hasDisability && (exceptionText.includes('discapacidad') || exceptionText.includes('disability'))) {
    return true;
  }
  if (ctx.isFamilyCaregiver && (exceptionText.includes('cuidador') || exceptionText.includes('caregiver'))) {
    return true;
  }

  return false;
}

const EVERYDAY_SYNONYM_GROUPS: Array<{
  triggers: string[];
  expansions: string[];
}> = [
  {
    triggers: ['luz', 'electricidad', 'electrica', 'recibo', 'calefaccion', 'agua', 'bill', 'utility', 'power', 'heat', 'electricity', 'electric', 'electrical', 'energy'],
    expansions: ['liheap', 'wap', 'energia', 'electricidad', 'calefaccion', 'utility', 'energy', 'electrical', 'electric'],
  },
  {
    triggers: ['comida', 'alimentos', 'supermercado', 'despensa', 'hambre', 'food', 'groceries', 'meal'],
    expansions: ['snap', 'pan', 'csfp', 'sfmnp', 'oaa_meals', 'tefap', 'alimentacion', 'adsef'],
  },
  {
    triggers: ['techo', 'rampa', 'reparar', 'reparacion', 'roof', 'ramp', 'repair', 'home repair'],
    expansions: ['rd504', 'usda', 'reparaciones', 'accesibilidad', 'hisa'],
  },
  {
    triggers: ['medicinas', 'medicamentos', 'recetas', 'farmacia', 'medicine', 'drugs', 'rx', 'prescription'],
    expansions: ['lis', 'pace', 'medicamentos', 'extra help', 'part d'],
  },
  {
    triggers: ['medicare', 'ahorrar en medicare', 'prima', 'deducible', 'copago'],
    expansions: ['msp', 'lis', 'ship', 'medicare', 'pace'],
  },
  {
    triggers: ['cuidador', 'cuidadora', 'cuidar', 'mama', 'papa', 'familiar', 'caregiver'],
    expansions: ['nfcsp', 'cuidado', 'cuidadores', 'oaa'],
  },
  {
    triggers: ['trabajo', 'empleo', 'perdi', 'desempleado', 'capacitacion', 'job', 'unemployed', 'work'],
    expansions: ['scsep', 'empleo', 'capacitacion'],
  },
  {
    triggers: ['renta', 'alquiler', 'apartamento', 'vivienda', 'rent', 'housing', 'section 8', 'seccion 8', 'voucher'],
    expansions: ['hcv', 'alquiler', 'vivienda', 'hud', 'housing choice'],
  },
];

function levenshteinBounded(a: string, b: string, maxDist: number): number {
  if (Math.abs(a.length - b.length) > maxDist) return maxDist + 1;
  const dp = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = i - 1;
    dp[0] = i;
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
      if (dp[j] < rowMin) rowMin = dp[j];
    }
    if (rowMin > maxDist) return maxDist + 1;
  }
  return dp[b.length];
}

function hasFuzzyTokenMatch(haystackTokens: string[], token: string): boolean {
  if (token.length < 4) return false;
  const maxDist = token.length >= 7 ? 2 : 1;
  return haystackTokens.some((ht) => levenshteinBounded(ht, token, maxDist) <= maxDist);
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Matches a term on whole-word boundaries for short terms/acronyms (<= 5 chars)
 * so "pan" never matches "companion"/"espanol" and "ssi" never matches "assistance".
 */
function hasBoundaryTermMatch(haystack: string, term: string): boolean {
  const clean = normalizeSearchText(term);
  if (!clean) return false;
  if (clean.length <= 5 || /^[a-z0-9_-]+$/.test(clean)) {
    const re = new RegExp(`(?:^|[^a-z0-9])${escapeRegex(clean)}(?:$|[^a-z0-9])`, 'i');
    return re.test(haystack);
  }
  return haystack.includes(clean);
}

const ACRONYM_OR_ALIAS_MAP: Record<string, string[]> = {
  pan: ['snap', 'adsef', 'pan', 'nap'],
  nap: ['snap', 'adsef', 'pan', 'nap'],
  snap: ['snap', 'adsef', 'pan'],
  adsef: ['snap', 'adsef', 'pan'],
  medicare: ['medicare', 'lis', 'msp', 'ship', 'pace'],
  medicaid: ['med', 'medicaid', 'vital'],
  vital: ['med', 'medicaid', 'vital'],
  ssi: ['ssi', 'ssdi', 'aabd'],
  ssdi: ['ssdi', 'ssi'],
  msp: ['msp', 'medicare savings'],
  lis: ['lis', 'extra help'],
  hcv: ['hcv', 'section 8', 'seccion 8', 'voucher'],
  rd504: ['rd504', 'usda 504', '504'],
};

export function computeKeywordScore(program: ProgramRecord, keyword: string): number {
  const q = normalizeSearchText(keyword);
  if (!q) return 1;

  const pid = normalizeSearchText(program.programId);
  const name = normalizeSearchText(
    `${program.nameOfficial} ${program.friendlyTitleEs ?? ''} ${program.friendlyTitleEn ?? ''}`
  );
  const summary = normalizeSearchText(`${program.summaryEs} ${program.summaryEn}`);
  const category = normalizeSearchText(program.categoryEs);
  const agencies = normalizeSearchText(
    program.locations.map((l) => `${l.areaOrAgency} ${l.jurisdiction} ${l.guidanceEs} ${l.guidanceEn}`).join(' ')
  );
  const combinedText = `${pid} ${name} ${category} ${summary} ${agencies}`;

  let score = 0;
  // 1. Exact ID or mapped acronym/alias match (highest priority)
  if (pid === q) {
    score += 50;
  } else if (ACRONYM_OR_ALIAS_MAP[q]?.[0] === pid) {
    score += 48;
  } else if (ACRONYM_OR_ALIAS_MAP[q]?.includes(pid)) {
    score += 20;
  } else if (pid.length >= 3 && hasBoundaryTermMatch(q, pid)) {
    score += 42;
  } else if (q.length > 3 && pid.includes(q)) {
    score += 12;
  } else {
    for (const [aliasKey, mappedPids] of Object.entries(ACRONYM_OR_ALIAS_MAP)) {
      if (hasBoundaryTermMatch(q, aliasKey) && mappedPids[0] === pid) {
        score += 42;
        break;
      }
    }
  }

  // 2. Official / friendly name match (boundary-safe for short queries)
  if (hasBoundaryTermMatch(name, q)) {
    score += 14;
  } else if (q.length >= 6 && name.includes(q)) {
    score += 10;
  }

  // 3. Category match
  if (hasBoundaryTermMatch(category, q)) {
    score += 8;
  }

  // 4. Summary & agency match (strict boundary check so "pan" != "companion", "ssi" != "assistance")
  if (hasBoundaryTermMatch(summary, q)) {
    score += 5;
  }
  if (hasBoundaryTermMatch(agencies, q)) {
    score += 4;
  }

  // 5. Everyday phrase synonyms & typo tolerance (using boundary-safe checks)
  const queryTokens = q.split(/\s+/).filter((t) => t.length >= 3);
  const expandedTerms = new Set<string>();
  for (const group of EVERYDAY_SYNONYM_GROUPS) {
    const directTrigger = group.triggers.some((tr) => hasBoundaryTermMatch(q, tr));
    const fuzzyTrigger =
      !directTrigger &&
      queryTokens.some((qt) => qt.length >= 4 && hasFuzzyTokenMatch(group.triggers, qt));
    if (directTrigger || fuzzyTrigger) {
      for (const exp of group.expansions) expandedTerms.add(exp);
    }
  }
  for (const exp of expandedTerms) {
    if (pid === exp) {
      score += 12;
    } else if (hasBoundaryTermMatch(`${pid} ${name} ${category}`, exp)) {
      score += 7;
    } else if (hasBoundaryTermMatch(combinedText, exp)) {
      score += 4;
    }
  }

  // Prevent unrelated health programs from matching electric/utility queries via generic words
  const isUtilityOnlyQuery =
    ['luz', 'electricidad', 'electrica', 'calefaccion', 'liheap', 'wap', 'utility', 'power', 'electricity', 'electric', 'electrical'].some(
      (u) => hasBoundaryTermMatch(q, u)
    ) &&
    !['medicare', 'medicaid', 'salud', 'medico', 'medicina', 'medicinas', 'medicamentos', 'oxigeno', 'health', 'medical'].some(
      (h) => hasBoundaryTermMatch(q, h)
    );
  if (
    isUtilityOnlyQuery &&
    (program.categorySlug === 'medicare-medicaid' ||
      program.categorySlug === 'medicamentos-vision-dental') &&
    !['electricidad', 'energia', 'calefaccion', 'liheap', 'wap', 'utility'].some((u) =>
      hasBoundaryTermMatch(`${pid} ${name} ${summary}`, u)
    )
  ) {
    return 0;
  }

  // 6. Token-level fallback for multi-word queries & typos (only meaningful tokens >= 4 chars)
  const SEARCH_STOPWORDS = new Set([
    'para', 'ayuda', 'ayudas', 'necesito', 'quiero', 'puedo', 'como', 'tengo', 'sobre', 'donde',
    'asistencia', 'pagar', 'factura', 'facturas', 'recibo', 'recibos', 'dinero', 'gastos',
    'economica', 'economico', 'programa', 'programas', 'beneficio', 'beneficios',
    'help', 'need', 'with', 'from', 'that', 'this', 'want', 'benefits', 'program', 'programs',
    'assistance', 'bill', 'bills', 'money', 'expenses',
  ]);
  const longTokens = queryTokens.filter((t) => t.length >= 4 && !SEARCH_STOPWORDS.has(t));
  if (score === 0 && longTokens.length > 0) {
    const nameTokens = name.split(/[^a-z0-9_]+/).filter((t) => t.length >= 4);
    const haystackTokens = combinedText.split(/[^a-z0-9_]+/).filter((t) => t.length >= 4);
    let fuzzyHits = 0;
    for (const qt of longTokens) {
      if (hasFuzzyTokenMatch(nameTokens, qt)) {
        fuzzyHits += 3;
      } else if (hasBoundaryTermMatch(combinedText, qt) || hasFuzzyTokenMatch(haystackTokens, qt)) {
        fuzzyHits += 1;
      }
    }
    if (fuzzyHits > 0) {
      score += fuzzyHits * 3;
    }
  }

  return score;
}

export function getProgramAvailabilityForJurisdiction(
  program: ProgramRecord,
  jurisdiction: string
): ProgramRecord['availabilityStatus'] {
  if (
    program.editorialStatus === 'SUSPENDIDO' ||
    program.editorialStatus === 'CERRADO' ||
    program.availabilityStatus === 'temporarily_closed'
  ) {
    return 'temporarily_closed';
  }
  const jCode = jurisdiction.trim().toUpperCase();
  if (!jCode) return program.availabilityStatus;

  const exactLoc = program.locations.find(
    (l) => l.jurisdiction.trim().toUpperCase() === jCode
  );
  if (exactLoc) {
    const apps = exactLoc.applications.toLowerCase();
    const scope = exactLoc.scope.toLowerCase();
    if (apps.includes('cerrad') || apps.includes('closed')) return 'temporarily_closed';
    if (apps.includes('lista de espera') || apps.includes('waitlist')) return 'waitlist';
    if (apps.includes('fondos limitados') || apps.includes('limited')) return 'limited_funds';
    if (
      apps.includes('solicitud_continua') ||
      apps.includes('abiert') ||
      apps.includes('open') ||
      apps.includes('todo_el_año') ||
      apps.includes('todo_el_ano')
    ) {
      return 'open_applications';
    }
    if (apps.includes('por_verificar') || scope.includes('por_verificar')) {
      return 'pending_verification';
    }
  }
  return program.availabilityStatus;
}

export function isDirectKeywordMatch(program: ProgramRecord, keyword: string): boolean {
  const q = normalizeSearchText(keyword);
  if (!q) return true;
  return computeKeywordScore(program, keyword) >= 10;
}

export function explainProgramMatch(
  program: ProgramRecord,
  filters: Pick<QuickSearchFilters, 'jurisdiction' | 'age' | 'category' | 'keyword'>,
  lang: Ruta55Language
): string {
  const isEn = lang === 'en';
  const parts: string[] = [];

  if (filters.keyword.trim()) {
    const direct = isDirectKeywordMatch(program, filters.keyword);
    parts.push(
      direct
        ? isEn
          ? `Direct match for "${filters.keyword.trim()}".`
          : `Coincide directamente con «${filters.keyword.trim()}».`
        : isEn
          ? `Related alternative for "${filters.keyword.trim()}".`
          : `Alternativa complementaria relacionada con «${filters.keyword.trim()}».`
    );
  }
  if (filters.category) {
    const cat = RUTA55_CATEGORIES.find((c) => c.slug === filters.category);
    if (cat) {
      parts.push(
        isEn
          ? `Category: ${cat.labelEn}.`
          : `Categoría: ${cat.labelEs}.`
      );
    }
  }
  if (filters.jurisdiction) {
    parts.push(
      isEn
        ? `Includes documented route for ${filters.jurisdiction}.`
        : `Incluye información documentada para ${filters.jurisdiction}.`
    );
  }
  if (filters.age.trim()) {
    parts.push(
      isEn
        ? `Compatible with age ${filters.age.trim()} (subject to verification).`
        : `Compatible con edad ${filters.age.trim()} (sujeto a verificación).`
    );
  }

  return parts.join(' ');
}

export function filterAndSortPrograms(
  programs: ProgramRecord[],
  filters: QuickSearchFilters,
  mode: DirectoryMode,
  lang: Ruta55Language,
  ageContext?: Omit<AgeFilterContext, 'age'>
): ProgramRecord[] {
  const visible = filterVisiblePrograms(programs, mode);
  const parsedAge =
    filters.age.trim() !== '' ? Number.parseInt(filters.age.trim(), 10) : null;

  const filtered = visible.filter((program) => {
    if (!programMatchesJurisdiction(program, filters.jurisdiction)) {
      return false;
    }

    if (
      !programMatchesAge(program, {
        age: parsedAge,
        hasDisability: ageContext?.hasDisability,
        isFamilyCaregiver: ageContext?.isFamilyCaregiver,
      })
    ) {
      return false;
    }

    if (filters.category && program.categorySlug !== filters.category) {
      return false;
    }

    if (
      filters.selectedCategories &&
      filters.selectedCategories.length > 0 &&
      !filters.selectedCategories.includes(program.categorySlug)
    ) {
      return false;
    }

    if (filters.keyword.trim() !== '') {
      if (computeKeywordScore(program, filters.keyword) === 0) {
        return false;
      }
    }

    return true;
  });

  const sorted = [...filtered];
  sorted.sort((a, b) => {
    switch (filters.sortBy) {
      case 'name':
        return a.nameOfficial.localeCompare(b.nameOfficial, lang);
      case 'category':
        return a.categorySlug.localeCompare(b.categorySlug, lang);
      case 'updated':
        return (b.checkedOn || '').localeCompare(a.checkedOn || '');
      case 'relevance':
      default: {
        const scoreDiff =
          computeKeywordScore(b, filters.keyword) -
          computeKeywordScore(a, filters.keyword);
        if (scoreDiff !== 0) return scoreDiff;
        return a.nameOfficial.localeCompare(b.nameOfficial, lang);
      }
    }
  });

  return sorted;
}

export function countProgramsByCategory(
  programs: ProgramRecord[],
  mode: DirectoryMode
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const cat of RUTA55_CATEGORIES) {
    counts[cat.slug] = 0;
  }

  for (const program of filterVisiblePrograms(programs, mode)) {
    const slug = program.categorySlug || 'organizaciones-privadas';
    counts[slug] = (counts[slug] ?? 0) + 1;
  }

  return counts;
}

export type CoverageLevel = 'verified' | 'partial' | 'pending';

/**
 * Determines map coverage level for a jurisdiction using real approved data only.
 * Never marks a state as fully researched/verified if only general federal programs exist.
 */
export function getJurisdictionCoverageStatus(
  programs: ProgramRecord[],
  jurisdictionCode: string,
  mode: DirectoryMode
): { level: CoverageLevel; count: number } {
  const code = jurisdictionCode.trim().toUpperCase();
  const visible = filterVisiblePrograms(programs, mode);
  let specificCount = 0;
  let generalCount = 0;

  for (const p of visible) {
    if (!p.locations || p.locations.length === 0) continue;
    if (!programMatchesJurisdiction(p, code)) continue;
    const hasSpecific = p.locations.some((l) => {
      const j = l.jurisdiction.trim().toUpperCase();
      const scope = l.scope.trim().toUpperCase();
      const apps = l.applications.trim().toUpperCase();
      return j === code && scope !== 'EXCLUIDO' && apps !== 'NO_APLICA';
    });
    if (hasSpecific) {
      specificCount += 1;
    } else {
      generalCount += 1;
    }
  }

  if (specificCount > 0) {
    return { level: 'verified', count: specificCount + generalCount };
  }
  if (generalCount > 0) {
    return { level: 'partial', count: generalCount };
  }
  return { level: 'pending', count: 0 };
}
