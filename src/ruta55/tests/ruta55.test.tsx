import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { LanguageProvider } from '../../context/LanguageContext';
import { FreeToolsHub } from '../../components/FreeToolsHub';
import { resolveAppRoute } from '../../portal/utils/routing';
import {
  normalizeRuta55Payload,
  normalizeRuta55PayloadWithDiagnostics,
  validateSafeUrl,
} from '../../../functions/lib/ruta55/normalizer';
import { handleRuta55ProgramsGet } from '../../../functions/lib/ruta55/programsHandler';
import { formatLocalizedDate } from '../utils/dateFormat';
import { resolveJurisdictionFromZip, validateAgeInput } from '../utils/zipLookup';
import { Ruta55App } from '../components/Ruta55App';
import { createEmptyPersonalizedProfile, DEFAULT_QUICK_FILTERS } from '../data/config';
import { fetchRuta55Programs } from '../services/programsAdapter';
import { evaluateProgramGuidance } from '../utils/eligibilityRules';
import {
  computeKeywordScore,
  countProgramsByCategory,
  filterAndSortPrograms,
  filterVisiblePrograms,
  getJurisdictionCoverageStatus,
  getProgramAvailabilityForJurisdiction,
  programMatchesAge,
  programMatchesJurisdiction,
  resolveCategorySlug,
} from '../utils/filterEngine';
import { getJurisdictionAdaptedProgram } from '../utils/programTitles';
import { getOrganizedProgramGuide } from '../utils/programGuide';
import { getAnonymousTelemetry, recordAnonymousMetric, resetAnonymousTelemetry } from '../services/searchTelemetry';
import { GlossaryText } from '../components/GlossaryText';
import { ProgramCard } from '../components/ProgramCard';
import { getRuta55Copy } from '../i18n/translations';
import { ProgramDetailPage } from '../pages/ProgramDetailPage';
import { humanizeEditorialStatus, humanizeInternalText } from '../utils/humanizeCodes';
import { resolveRuta55Route } from '../utils/routing';
import { buildCleanProgramShareUrl } from '../utils/share';
import type { ProgramRecord } from '../types';

/**
 * Synthetic test-only fixtures (never used as production data).
 */
const SYNTHETIC_PROGRAMS: ProgramRecord[] = [
  {
    programId: 'TEST-SNAP-FL',
    categoryEs: 'Alimentación y supermercados',
    categorySlug: 'alimentacion',
    nameOfficial: 'Programa Sintético Alimentos FL (Test)',
    summaryEs: 'Asistencia sintética de alimentos para pruebas en Florida.',
    summaryEn: 'Synthetic food assistance for testing in Florida.',
    firstStepEs: 'Visitar portal oficial de prueba.',
    firstStepEn: 'Visit synthetic official portal.',
    startUrl: 'https://example.gov/snap-fl',
    contact: '1-800-555-0101',
    reviewStatus: 'approved',
    isDraft: false,
    checkedOn: '2026-12-01',
    minAge: 60,
    ageExceptionNoteEs: 'Excepción para personas con discapacidad menores de 60 años.',
    ageExceptionNoteEn: 'Exception for persons with disability under age 60.',
    availabilityStatus: 'open_applications',
    spanishSupport: true,
    locations: [
      {
        programId: 'TEST-SNAP-FL',
        jurisdiction: 'FL',
        areaOrAgency: 'Agency Test FL',
        scope: 'Statewide',
        applications: 'Abiertas',
        guidanceEs: 'Solicitar en línea',
        guidanceEn: 'Apply online',
        routeUrl: 'https://example.gov/snap-fl',
        contact: '1-800-555-0101',
        checkedOn: '2026-12-01',
      },
    ],
    eligibility: {
      programId: 'TEST-SNAP-FL',
      ageGuide: '60+ (o menores con discapacidad)',
      criteriaEs: 'Ciudadanía o residente permanente calificado.',
      criteriaEn: 'Citizenship or qualified permanent resident.',
      prepareEs: 'Identificación y comprobante de ingresos.',
      checkedOn: '2026-12-01',
    },
    funding: [
      {
        programId: 'TEST-SNAP-FL',
        benefitType: 'Tarjeta mensual de alimentos',
        valueFrequencyEs: 'Mensual',
        valueFrequencyEn: 'Monthly',
        responsible: 'DCF Test',
        applications: 'Abiertas',
        fundsOrSlots: 'Fondos disponibles',
        checkedOn: '2026-12-01',
      },
    ],
    sources: [
      {
        sourceId: 'SRC-1',
        section: 'Programs',
        publisherDomain: 'example.gov',
        sourceUrl: 'https://example.gov/snap-fl',
        title: 'Official Test Source',
        consultedOn: '2026-12-01',
      },
    ],
  },
  {
    programId: 'TEST-PAN-PR',
    categoryEs: 'Alimentación y supermercados',
    categorySlug: 'alimentacion',
    nameOfficial: 'Programa Sintético Territorial PR (Test)',
    summaryEs: 'Programa territorial sintético exclusivo para Puerto Rico.',
    summaryEn: 'Synthetic territorial program exclusively for Puerto Rico.',
    firstStepEs: 'Acudir a oficina regional.',
    firstStepEn: 'Visit regional office.',
    startUrl: 'https://example.pr.gov/pan',
    contact: '787-555-0199',
    reviewStatus: 'approved',
    isDraft: false,
    checkedOn: '2026-11-20',
    minAge: 55,
    availabilityStatus: 'limited_funds',
    spanishSupport: true,
    locations: [
      {
        programId: 'TEST-PAN-PR',
        jurisdiction: 'PR',
        areaOrAgency: 'ADSEF Test PR',
        scope: 'Puerto Rico',
        applications: 'Fondos limitados',
        guidanceEs: 'Solicitar en Puerto Rico',
        guidanceEn: 'Apply in Puerto Rico',
        routeUrl: 'https://example.pr.gov/pan',
        contact: '787-555-0199',
        checkedOn: '2026-11-20',
      },
    ],
    eligibility: null, // Intentionally incomplete to test missing-info rule
    funding: [
      {
        programId: 'TEST-PAN-PR',
        benefitType: 'Asistencia nutricional',
        valueFrequencyEs: 'Mensual',
        valueFrequencyEn: 'Monthly',
        responsible: 'ADSEF Test',
        applications: 'Fondos limitados',
        fundsOrSlots: 'Fondos limitados',
        checkedOn: '2026-11-20',
      },
    ],
    sources: [],
  },
  {
    programId: 'TEST-US50-ONLY',
    categoryEs: 'Medicare y Medicaid',
    categorySlug: 'medicare-medicaid',
    nameOfficial: 'Programa Federal 50 Estados (Test)',
    summaryEs: 'Programa federal que aplica en 50 estados y DC, no automáticamente en PR.',
    summaryEn: 'Federal program for 50 states and DC, not automatically in PR.',
    firstStepEs: 'Consultar portal federal.',
    firstStepEn: 'Check federal portal.',
    startUrl: 'https://example.gov/us50',
    contact: '',
    reviewStatus: 'approved',
    isDraft: false,
    checkedOn: '2026-12-05',
    minAge: null,
    availabilityStatus: 'waitlist',
    spanishSupport: null,
    locations: [
      {
        programId: 'TEST-US50-ONLY',
        jurisdiction: 'US_50_DC',
        areaOrAgency: 'Federal Test Agency',
        scope: '50 States + DC',
        applications: 'Lista de espera',
        guidanceEs: '',
        guidanceEn: '',
        routeUrl: 'https://example.gov/us50',
        contact: '',
        checkedOn: '2026-12-05',
      },
    ],
    eligibility: {
      programId: 'TEST-US50-ONLY',
      ageGuide: '',
      criteriaEs: 'Criterios federales de prueba.',
      criteriaEn: 'Federal test criteria.',
      prepareEs: '',
      checkedOn: '2026-12-05',
    },
    funding: [],
    sources: [],
  },
  {
    programId: 'TEST-DRAFT-01',
    categoryEs: 'Electricidad, agua y calefacción',
    categorySlug: 'servicios-basicos',
    nameOfficial: 'Programa Borrador Interno (Test)',
    summaryEs: 'Este registro está en revisión y no debe verse en producción.',
    summaryEn: 'This record is under review and must not appear in production.',
    firstStepEs: '',
    firstStepEn: '',
    startUrl: '',
    contact: '',
    reviewStatus: 'pending_review',
    isDraft: true,
    checkedOn: '2026-12-10',
    minAge: 55,
    availabilityStatus: 'pending_verification',
    spanishSupport: null,
    locations: [],
    eligibility: null,
    funding: [],
    sources: [],
  },
];

describe('Tu Ruta 55+ — FASE 1 Architecture & Core Verification', () => {
  it('integrates the 4th card in FreeToolsHub in ES and EN', () => {
    const htmlEs = renderToStaticMarkup(
      <LanguageProvider initialLang="es">
        <FreeToolsHub
          onSelectCasa2027={vi.fn()}
          onSelectRealtors={vi.fn()}
          onSelectPlan50={vi.fn()}
          onSelectRuta55={vi.fn()}
        />
      </LanguageProvider>
    );
    expect(htmlEs).toContain('Tu Ruta 55+');
    expect(htmlEs).toContain('NUEVO · AYUDAS Y BENEFICIOS');
    expect(htmlEs).toContain('Encontrar mis ayudas');
    expect(htmlEs).toContain('Cuatro rutas especializadas');

    const htmlEn = renderToStaticMarkup(
      <LanguageProvider initialLang="en">
        <FreeToolsHub
          onSelectCasa2027={vi.fn()}
          onSelectRealtors={vi.fn()}
          onSelectPlan50={vi.fn()}
          onSelectRuta55={vi.fn()}
        />
      </LanguageProvider>
    );
    expect(htmlEn).toContain('Your Path 55+');
    expect(htmlEn).toContain('Find my benefits');
    expect(htmlEn).toContain('Four specialized paths');
  });

  it('resolves all Tu Ruta 55+ routes cleanly', () => {
    expect(resolveAppRoute('/tu-ruta-55')).toBe('ruta55');
    expect(resolveAppRoute('/tu-ruta-55/buscar')).toBe('ruta55');
    expect(resolveAppRoute('/tu-ruta-55/programa/TEST-SNAP-FL')).toBe('ruta55');

    expect(resolveRuta55Route('/tu-ruta-55').view).toBe('landing');
    expect(resolveRuta55Route('/tu-ruta-55/buscar').view).toBe('search');
    expect(resolveRuta55Route('/tu-ruta-55/favoritos').view).toBe('favorites');
    expect(resolveRuta55Route('/tu-ruta-55/como-funciona').view).toBe('how-it-works');
    expect(resolveRuta55Route('/tu-ruta-55/programa/TEST-SNAP-FL')).toEqual({
      view: 'detail',
      programId: 'TEST-SNAP-FL',
    });
  });

  it('handles Puerto Rico territorial programs separately from US_50_DC federal programs', () => {
    const prProgram = SYNTHETIC_PROGRAMS[1];
    const us50Program = SYNTHETIC_PROGRAMS[2];

    expect(programMatchesJurisdiction(prProgram, 'PR')).toBe(true);
    expect(programMatchesJurisdiction(prProgram, 'FL')).toBe(false);

    // Never assume federal US_50_DC automatically covers Puerto Rico
    expect(programMatchesJurisdiction(us50Program, 'PR')).toBe(false);
    expect(programMatchesJurisdiction(us50Program, 'FL')).toBe(true);
    expect(programMatchesJurisdiction(us50Program, 'DC')).toBe(true);
  });

  it('filters by age while honoring disability exceptions and missing age data', () => {
    const flProgram = SYNTHETIC_PROGRAMS[0]; // minAge 60 with disability exception
    const us50Program = SYNTHETIC_PROGRAMS[2]; // minAge null

    expect(programMatchesAge(flProgram, { age: 57 })).toBe(false);
    expect(programMatchesAge(flProgram, { age: 57, hasDisability: true })).toBe(true);
    expect(programMatchesAge(flProgram, { age: 62 })).toBe(true);

    // Never exclude automatically when minAge is undocumented
    expect(programMatchesAge(us50Program, { age: 55 })).toBe(true);
  });

  it('excludes drafts in production mode and includes them with BORRADOR badge in preview mode', () => {
    const prodList = filterVisiblePrograms(SYNTHETIC_PROGRAMS, 'production');
    expect(prodList.some((p) => p.programId === 'TEST-DRAFT-01')).toBe(false);
    expect(prodList.length).toBe(3);

    const previewList = filterVisiblePrograms(SYNTHETIC_PROGRAMS, 'preview');
    expect(previewList.some((p) => p.programId === 'TEST-DRAFT-01')).toBe(true);
    expect(previewList.length).toBe(4);
  });

  it('normalizes Google Sheets payload, deduplicates program_id, strips private audit evidence, and validates URLs', () => {
    expect(validateSafeUrl('javascript:alert(1)')).toBe('');
    expect(validateSafeUrl('https://benefits.gov/test')).toBe('https://benefits.gov/test');

    const normalized = normalizeRuta55Payload(
      {
        Programs: [
          {
            program_id: 'P-1',
            category_es: 'Alimentación y supermercados',
            name_official: 'Programa Uno',
            summary_es: 'Resumen',
            start_url: 'https://example.gov/p1',
            source_ids: 'S-1',
            review_status: 'approved',
          },
          {
            program_id: 'P-1', // Duplicate should be ignored
            category_es: 'Alimentación y supermercados',
            name_official: 'Programa Uno Duplicado',
            review_status: 'approved',
          },
          {
            program_id: 'P-DRAFT',
            category_es: 'Vivienda',
            name_official: 'Programa Borrador',
            review_status: 'pending_review',
          },
        ],
        Locations: [
          { program_id: 'P-1', jurisdiction: 'FL', scope: 'Estatal', applications: 'Abiertas' },
        ],
        Sources: [
          {
            source_id: 'S-1',
            source_url: 'https://example.gov/src',
            title: 'Fuente Oficial',
            evidence: 'INTERNAL_AUDIT_NOTE_MUST_NOT_LEAK',
          },
        ],
      },
      'production'
    );

    expect(normalized.length).toBe(1);
    expect(normalized[0].programId).toBe('P-1');
    expect(normalized[0].sources.length).toBe(1);
    expect(JSON.stringify(normalized[0])).not.toContain('INTERNAL_AUDIT_NOTE_MUST_NOT_LEAK');
  });

  it('evaluates mixed-status households and missing data deterministically without removing programs', () => {
    const profile = createEmptyPersonalizedProfile();
    profile.jurisdiction = 'PR';
    profile.immigrationStatus = 'mixed_status_household';

    const prProgramNoEligibility = SYNTHETIC_PROGRAMS[1];
    const guidance = evaluateProgramGuidance(prProgramNoEligibility, profile);

    expect(guidance.assessment).toBe('conditional');
    expect(guidance.missingInfoEs).toBe(
      'Necesitamos confirmar algunos requisitos con la entidad responsable.'
    );
  });

  it('differentiates availability statuses and sorts results cleanly', () => {
    const sortedByName = filterAndSortPrograms(
      SYNTHETIC_PROGRAMS,
      { ...DEFAULT_QUICK_FILTERS, sortBy: 'name' },
      'production',
      'es'
    );
    expect(sortedByName.length).toBe(3);
    expect(sortedByName[0].availabilityStatus).toBe('waitlist');
  });

  it('builds clean shareable URLs without personal parameters', () => {
    const url = buildCleanProgramShareUrl('TEST-SNAP-FL');
    expect(url.endsWith('/tu-ruta-55/programa/TEST-SNAP-FL')).toBe(true);
    expect(url).not.toContain('immigration');
    expect(url).not.toContain('income');
  });

  it('handles Google Sheets / API connection failures gracefully without throwing', async () => {
    const failingFetch = vi.fn().mockRejectedValue(new Error('Connection refused'));
    const res = await fetchRuta55Programs({
      mode: 'production',
      fetcher: failingFetch as unknown as typeof fetch,
    });
    expect(res.sourceStatus).toBe('error');
    expect(res.programs).toEqual([]);
  });

  it('renders bilingual Ruta55App landing, detail, favorites, and accessibility controls', () => {
    const htmlEs = renderToStaticMarkup(
      <LanguageProvider initialLang="es">
        <Ruta55App
          onBackToMainHub={vi.fn()}
          initialPrograms={SYNTHETIC_PROGRAMS}
          initialMode="production"
          initialPathname="/tu-ruta-55"
        />
      </LanguageProvider>
    );
    expect(htmlEs).toContain('Encuentra ayudas para ti o tu familia');
    expect(htmlEs).toContain('¿Por qué creé Tu Ruta 55+?');
    expect(htmlEs).toContain('Saltar al contenido principal');
    expect(htmlEs).toContain('Mi Ruta');
    expect(htmlEs).not.toContain('Programa Borrador Interno (Test)');

    const htmlFavorites = renderToStaticMarkup(
      <LanguageProvider initialLang="es">
        <Ruta55App
          onBackToMainHub={vi.fn()}
          initialPrograms={SYNTHETIC_PROGRAMS}
          initialMode="preview"
          initialPathname="/tu-ruta-55/favoritos"
        />
      </LanguageProvider>
    );
    expect(htmlFavorites).toContain('Avisos en preparación. Aún no se enviarán mensajes.');

    const htmlPreview = renderToStaticMarkup(
      <LanguageProvider initialLang="es">
        <Ruta55App
          onBackToMainHub={vi.fn()}
          initialPrograms={SYNTHETIC_PROGRAMS}
          initialMode="preview"
          initialPathname="/tu-ruta-55/resultados"
        />
      </LanguageProvider>
    );
    expect(htmlPreview).toContain('BORRADOR');
    expect(htmlPreview).toContain('Programa Borrador Interno (Test)');

    const htmlDetail = renderToStaticMarkup(
      <LanguageProvider initialLang="en">
        <Ruta55App
          onBackToMainHub={vi.fn()}
          initialPrograms={SYNTHETIC_PROGRAMS}
          initialMode="production"
          initialPathname="/tu-ruta-55/programa/TEST-SNAP-FL"
        />
      </LanguageProvider>
    );
    expect(htmlDetail).toContain('How much could you receive?');
    expect(htmlDetail).toContain('Why are we showing you this help?');
    expect(htmlDetail).toContain('Perquin de León');
    expect(htmlDetail).toContain('Share via WhatsApp');
  });

  it('distinguishes verified vs partial vs pending map coverage accurately', () => {
    // FL has a specific FL program -> verified
    expect(
      getJurisdictionCoverageStatus(SYNTHETIC_PROGRAMS, 'FL', 'production').level
    ).toBe('verified');
    // TX only has general US_50_DC federal program -> partial (never fully verified!)
    expect(
      getJurisdictionCoverageStatus(SYNTHETIC_PROGRAMS, 'TX', 'production').level
    ).toBe('partial');
    // PR has a specific PR territorial program -> verified
    expect(
      getJurisdictionCoverageStatus(SYNTHETIC_PROGRAMS, 'PR', 'production').level
    ).toBe('verified');
    // Empty dataset -> pending
    expect(
      getJurisdictionCoverageStatus([], 'TX', 'production').level
    ).toBe('pending');
  });

  it('renders conversational search, mobile bottom bar, and contextual glossary', () => {
    const htmlLanding = renderToStaticMarkup(
      <LanguageProvider initialLang="es">
        <Ruta55App
          onBackToMainHub={vi.fn()}
          initialPrograms={SYNTHETIC_PROGRAMS}
          initialMode="production"
          initialPathname="/tu-ruta-55"
        />
      </LanguageProvider>
    );
    expect(htmlLanding).toContain('¿Qué te preocupa en este momento?');
    expect(htmlLanding).toContain('Mi chequeo de beneficios 55+');
    expect(htmlLanding).toContain('Mi Ruta');
    expect(htmlLanding).toContain('Encontrar ayudas para mí');
    expect(htmlLanding).toContain('Nunca te pediremos tu número de Seguro Social');
    expect(htmlLanding).toContain('Soy Perquin de León.');

    const glossaryHtml = renderToStaticMarkup(
      <GlossaryText text="Aplica si tienes Medicaid o SNAP." lang="es" />
    );
    expect(glossaryHtml).toContain('Medicaid');
    expect(glossaryHtml).toContain('SNAP');
  });

  it('prevents PAN/SSI substring false positives, adapts PR/FL titles & availability, and tracks anonymous telemetry', () => {
    const parkPassLike = {
      ...SYNTHETIC_PROGRAMS[0],
      programId: 'SENIOR_PASS',
      categoryEs: 'Recreación',
      categorySlug: 'recreacion-descuentos',
      nameOfficial: 'America the Beautiful Senior Pass',
      summaryEs: 'Pase para acompañante (companion) y acceso a parques nacionales.',
      summaryEn: 'National parks pass with companion access and spanish brochure.',
      locations: [],
    };
    expect(computeKeywordScore(parkPassLike, 'PAN')).toBe(0);
    expect(computeKeywordScore(parkPassLike, 'SSI')).toBe(0);

    expect(resolveCategorySlug('Cuidado', 'NFCSP')).toBe('cuidadores-familiares');
    expect(resolveCategorySlug('Cuidado', 'PACE')).toBe('cuidado-hogar');
    expect(resolveCategorySlug('Impuestos de propiedad', 'FL-OSCEOLA-SENIOR-HX')).toBe('impuestos-propiedad');
    expect(resolveCategorySlug('Ayuda económica directa', 'PR-BAY-AYUDA')).toBe('emergencia-economica');

    const prAdapted = getJurisdictionAdaptedProgram(
      {
        ...SYNTHETIC_PROGRAMS[0],
        programId: 'SNAP',
        locations: [
          {
            programId: 'SNAP',
            jurisdiction: 'PR',
            areaOrAgency: 'ADSEF',
            scope: 'VÍA_PAN',
            applications: 'POR_VERIFICAR',
            guidanceEs: 'Solicita PAN en ADSEF Digital o llama al 311.',
            guidanceEn: 'Apply for NAP in ADSEF Digital or call 311.',
            routeUrl: '',
            contact: '311',
            checkedOn: '2026-12-01',
          },
          {
            programId: 'SNAP',
            jurisdiction: 'FL',
            areaOrAgency: 'ACCESS Florida (DCF)',
            scope: 'REFERENCIA_LOCAL',
            applications: 'SOLICITUD_CONTINUA',
            guidanceEs: 'Solicita en MyACCESS Florida.',
            guidanceEn: 'Apply at MyACCESS Florida.',
            routeUrl: '',
            contact: '1-866-762-2237',
            checkedOn: '2026-12-01',
          },
        ],
      },
      'es',
      'PR'
    );
    expect(prAdapted.title).toContain('PAN (ADSEF)');
    expect(prAdapted.firstStep).not.toContain('MyACCESS Florida');

    const flSnapAvail = getProgramAvailabilityForJurisdiction(
      {
        ...SYNTHETIC_PROGRAMS[0],
        programId: 'SNAP',
        availabilityStatus: 'pending_verification',
        locations: [
          {
            programId: 'SNAP',
            jurisdiction: 'FL',
            areaOrAgency: 'ACCESS Florida',
            scope: 'REFERENCIA_LOCAL',
            applications: 'SOLICITUD_CONTINUA',
            guidanceEs: '',
            guidanceEn: '',
            routeUrl: '',
            contact: '',
            checkedOn: '',
          },
        ],
      },
      'FL'
    );
    expect(flSnapAvail).toBe('open_applications');

    resetAnonymousTelemetry();
    recordAnonymousMetric({ type: 'search', category: 'alimentacion', jurisdiction: 'PR', resultCount: 2 });
    recordAnonymousMetric({ type: 'program_save', programId: 'SNAP' });
    const tel = getAnonymousTelemetry();
    expect(tel.categories.alimentacion).toBe(1);
    expect(tel.states.PR).toBe(1);
    expect(tel.programsSaved.SNAP).toBe(1);
  });

  it('normalizes Program_Guides keeping SNAP_FL and PAN PR strictly independent without cross-language fallback', () => {
    const normalized = normalizeRuta55Payload(
      {
        Programs: [
          {
            program_id: 'SNAP',
            category_es: 'Alimentación',
            name_official: 'Supplemental Nutrition Assistance Program',
            summary_es: 'Ayuda alimentaria',
            summary_en: 'Food assistance',
            review_status: 'BORRADOR',
          },
        ],
        Program_Guides: [
          {
            program_id: 'SNAP',
            jurisdiction: 'FL',
            guide_variant: 'SNAP_FL',
            section_key: '05-benefit',
            title_es: 'Qué puedes comprar',
            title_en: 'What you can buy',
            body_es: 'Alimentos en supermercados autorizados.',
            body_en: 'Groceries at authorized stores.',
            official_urls: 'https://www.fns.usda.gov/snap',
          },
          {
            program_id: 'SNAP',
            jurisdiction: 'FL',
            guide_variant: 'SNAP_FL',
            section_key: '31-example',
            title_es: 'Ejemplo orientativo a los 65',
            title_en: 'Illustrative example at age 65',
            body_es: 'Ilustración orientativa sujeta a verificación.',
            body_en: 'Illustrative example subject to verification.',
          },
          {
            program_id: 'SNAP',
            jurisdiction: 'PR',
            guide_variant: 'PAN',
            section_key: '05-benefit',
            title_es: 'Beneficio PAN',
            title_en: '', // Missing EN text: must NOT cross-fill from ES!
            body_es: 'Asignación nutricional administrada por ADSEF.',
            body_en: '',
          },
        ],
      },
      'preview'
    );

    const snap = normalized[0];
    expect(snap.guideSections?.length).toBe(3);

    const flEs = getOrganizedProgramGuide(snap, 'es', 'FL');
    expect(flEs?.guideVariant).toBe('SNAP_FL');
    expect(flEs?.benefitItems[0]?.title).toBe('Qué puedes comprar');
    expect(flEs?.exampleItem?.title).toBe('Ejemplo orientativo a los 65');

    const prEs = getOrganizedProgramGuide(snap, 'es', 'PR');
    expect(prEs?.guideVariant).toBe('PAN');
    expect(prEs?.benefitItems[0]?.title).toBe('Beneficio PAN');
    expect(prEs?.exampleItem).toBeNull(); // NEVER falls back to FL example

    // EN missing on PR row -> skipped, NEVER cross-filled from ES
    const prEn = getOrganizedProgramGuide(snap, 'en', 'PR');
    expect(prEn).toBeNull();
  });

  it('normalizes real-sheet conventions (space-separated source_ids, US-50+DC, BORRADOR, POR_VERIFICAR, localized dates)', () => {
    const out = normalizeRuta55PayloadWithDiagnostics(
      {
        Programs: [
          {
            program_id: 'SNAP',
            category_es: 'Alimentación',
            name_official: 'Supplemental Nutrition Assistance Program',
            summary_es: 'Compra de alimentos.',
            source_ids: 'snapa sE3',
            review_status: 'BORRADOR',
            checked_on: '2026-12-13',
          },
        ],
        Locations: [
          {
            program_id: 'SNAP',
            jurisdiction: 'US-50+DC',
            area_or_agency: 'Estados y DC',
            applications: 'POR_VERIFICAR',
          },
        ],
        Funding: [
          {
            program_id: 'SNAP',
            benefit_type: 'Prestación alimentaria',
            applications: 'POR_VERIFICAR',
            funds_or_slots: 'POR_VERIFICAR',
          },
        ],
        Sources: [
          {
            source_id: 'snapa',
            source_url: 'https://www.usa.gov/food-stamps',
            title: 'USAGov SNAP',
            evidence: 'PÁGINA CONSULTADA',
          },
          {
            source_id: 'sE3',
            source_url: 'https://www.fns.usda.gov/snap',
            title: 'USDA FNS',
          },
        ],
      },
      'preview'
    );

    expect(out.programs.length).toBe(1);
    expect(out.programs[0].isDraft).toBe(true);
    expect(out.programs[0].sources.length).toBe(2);
    expect(out.programs[0].availabilityStatus).toBe('pending_verification');
    expect(programMatchesJurisdiction(out.programs[0], 'FL')).toBe(true);
    expect(programMatchesJurisdiction(out.programs[0], 'NY')).toBe(true);
    // US-50+DC must NOT automatically match PR
    expect(programMatchesJurisdiction(out.programs[0], 'PR')).toBe(false);
    expect(out.diagnostics.draftsCount).toBe(1);
    expect(out.diagnostics.approvedCount).toBe(0);
    expect(formatLocalizedDate('2026-12-13', 'es')).toContain('2026');
  });

  it('enforces server-side production mode when ?mode=preview is requested on production host without RUTA55_PREVIEW_KEY authorization', async () => {
    const req = new Request(
      'https://tu-ruta-comprar-casa-2027.pages.dev/api/ruta55/programs?mode=preview'
    );
    const res = await handleRuta55ProgramsGet(req, {
      RUTA55_PREVIEW_KEY: 'server_secret_key_for_test',
    });

    const body = (await res.json()) as {
      mode: string;
      programs: unknown[];
      diagnostics?: unknown;
    };
    expect(body.mode).toBe('production');
    expect(body.programs).toEqual([]);
    expect(body.diagnostics).toBeUndefined();
  });

  it('resolves all US/DC/PR ZIP prefixes accurately and rejects invalid ZIPs and ages', () => {
    expect(resolveJurisdictionFromZip('10001')).toEqual({ valid: true, jurisdiction: 'NY' });
    expect(resolveJurisdictionFromZip('90210')).toEqual({ valid: true, jurisdiction: 'CA' });
    expect(resolveJurisdictionFromZip('02108')).toEqual({ valid: true, jurisdiction: 'MA' });
    expect(resolveJurisdictionFromZip('99501')).toEqual({ valid: true, jurisdiction: 'AK' });
    expect(resolveJurisdictionFromZip('96815')).toEqual({ valid: true, jurisdiction: 'HI' });
    expect(resolveJurisdictionFromZip('00961')).toEqual({ valid: true, jurisdiction: 'PR' });
    expect(resolveJurisdictionFromZip('20001')).toEqual({ valid: true, jurisdiction: 'DC' });
    expect(resolveJurisdictionFromZip('34772')).toEqual({ valid: true, jurisdiction: 'FL' });

    expect(resolveJurisdictionFromZip('00000').valid).toBe(false);
    expect(resolveJurisdictionFromZip('99999').valid).toBe(false);
    expect(resolveJurisdictionFromZip('123').valid).toBe(false);
    expect(resolveJurisdictionFromZip('abc').valid).toBe(false);

    expect(validateAgeInput('0').valid).toBe(false);
    expect(validateAgeInput('17').valid).toBe(false);
    expect(validateAgeInput('116').valid).toBe(false);
    expect(validateAgeInput('62.5').valid).toBe(false);
    expect(validateAgeInput('62')).toEqual({ valid: true, age: 62 });
    expect(validateAgeInput('')).toEqual({ valid: true, age: null });
  });

  it('allows Cloudflare Access reviewers into isolated qa=1 and qa_error=1 while blocking anonymous visitors', async () => {
    // Anonymous visitor requesting ?mode=preview&qa=1 on Preview host must be blocked
    const anonReq = new Request(
      'https://tu-ruta-55-preview.tu-ruta-comprar-casa-2027.pages.dev/api/ruta55/programs?mode=preview&qa=1'
    );
    const anonRes = await handleRuta55ProgramsGet(anonReq, {
      RUTA55_CF_ACCESS_ENABLED: 'true',
    });
    const anonBody = (await anonRes.json()) as {
      mode: string;
      programs: unknown[];
    };
    expect(anonBody.mode).toBe('production');
    expect(anonBody.programs).toEqual([]);

    // Spoofed Cf-Access-Authenticated-User-Email header WITHOUT valid JWT is rejected
    const spoofReq = new Request(
      'https://tu-ruta-55-preview.tu-ruta-comprar-casa-2027.pages.dev/api/ruta55/programs?mode=preview&qa=1',
      {
        headers: { 'Cf-Access-Authenticated-User-Email': 'reviewer@perquindeleon.com' },
      }
    );
    const spoofRes = await handleRuta55ProgramsGet(spoofReq, {
      RUTA55_CF_ACCESS_ENABLED: 'true',
      RUTA55_PREVIEW_KEY: 'test-server-secret',
    });
    const spoofBody = (await spoofRes.json()) as {
      mode: string;
      programs: ProgramRecord[];
    };
    expect(spoofBody.mode).toBe('production');
    expect(spoofBody.programs).toEqual([]);

    // Server-authorized reviewer gets isolated QA fixtures
    const authReq = new Request(
      'https://tu-ruta-55-preview.tu-ruta-comprar-casa-2027.pages.dev/api/ruta55/programs?mode=preview&qa=1',
      {
        headers: { 'x-preview-key': 'test-server-secret' },
      }
    );
    const authRes = await handleRuta55ProgramsGet(authReq, {
      RUTA55_CF_ACCESS_ENABLED: 'true',
      RUTA55_PREVIEW_KEY: 'test-server-secret',
    });
    const authBody = (await authRes.json()) as {
      mode: string;
      programs: ProgramRecord[];
    };
    expect(authBody.mode).toBe('preview');
    expect(authBody.programs.length).toBeGreaterThan(10);
    expect(authBody.programs[0].nameOfficial).toContain('[QA-FICTICIO]');

    // Authenticated reviewer testing qa_error=1 gets explicit error state
    const errReq = new Request(
      'https://tu-ruta-55-preview.tu-ruta-comprar-casa-2027.pages.dev/api/ruta55/programs?mode=preview&qa_error=1',
      {
        headers: { 'x-preview-key': 'test-server-secret' },
      }
    );
    const errRes = await handleRuta55ProgramsGet(errReq, {
      RUTA55_CF_ACCESS_ENABLED: 'true',
      RUTA55_PREVIEW_KEY: 'test-server-secret',
    });
    const errBody = (await errRes.json()) as { sourceStatus: string };
    expect(errBody.sourceStatus).toBe('error');
  });

  it('evaluates SCSEP employment rule, RD504 loan vs 62+ grant, and omitted values without inference', () => {
    const scsep: ProgramRecord = {
      ...SYNTHETIC_PROGRAMS[0],
      programId: 'SCSEP',
      minAge: 55,
    };
    const employedProfile = createEmptyPersonalizedProfile();
    employedProfile.jurisdiction = 'FL';
    employedProfile.age = '55';
    employedProfile.employment = 'w2';
    expect(evaluateProgramGuidance(scsep, employedProfile).assessment).toBe(
      'conditional'
    );

    const rd504: ProgramRecord = {
      ...SYNTHETIC_PROGRAMS[0],
      programId: 'RD504',
      minAge: 62,
    };
    const rural58Profile = createEmptyPersonalizedProfile();
    rural58Profile.jurisdiction = 'FL';
    rural58Profile.age = '58';
    rural58Profile.housing = 'homeowner';
    rural58Profile.isRuralHousing = true;
    const rd504Guidance = evaluateProgramGuidance(rd504, rural58Profile);
    expect(rd504Guidance.assessment).toBe('conditional');
    expect(rd504Guidance.reasonsEs.join(' ')).toContain('Préstamo');
    expect(rd504Guidance.reasonsEs.join(' ')).toContain('62+');

    const renterProfile = createEmptyPersonalizedProfile();
    renterProfile.jurisdiction = 'FL';
    renterProfile.housing = 'renter';
    expect(evaluateProgramGuidance(rd504, renterProfile).assessment).toBe(
      'expressly_excluded'
    );

    // Omitted income & immigration must never be inferred
    const omittedProfile = createEmptyPersonalizedProfile();
    omittedProfile.jurisdiction = 'FL';
    omittedProfile.preferNotToAnswerEconomy = true;
    const omittedRes = evaluateProgramGuidance(
      SYNTHETIC_PROGRAMS[0],
      omittedProfile
    );
    expect(omittedRes.reasonsEs.join(' ')).toContain('No se infieren');
  });

  it('excludes LIS in PR when Locations has EXCLUIDO / NO_APLICA', () => {
    const lisProgram: ProgramRecord = {
      ...SYNTHETIC_PROGRAMS[0],
      programId: 'LIS',
      nameOfficial: 'Medicare Extra Help (LIS)',
      minAge: 65,
      locations: [
        {
          programId: 'LIS',
          jurisdiction: 'FED',
          areaOrAgency: 'SSA',
          scope: 'Nacional',
          applications: 'ABIERTAS',
          guidanceEs: 'Solicitar con SSA.',
          guidanceEn: 'Apply with SSA.',
          routeUrl: 'https://www.ssa.gov/medicare/part-d-extra-help',
          contact: '1-800-772-1213',
          checkedOn: '2026-12-01',
        },
        {
          programId: 'LIS',
          jurisdiction: 'PR',
          areaOrAgency: 'SHIP · Otra vía',
          scope: 'EXCLUIDO',
          applications: 'NO_APLICA',
          guidanceEs: 'El requisito de residencia de LIS excluye PR.',
          guidanceEn: 'LIS residency requirement excludes PR.',
          routeUrl: '',
          contact: '',
          checkedOn: '2026-12-01',
        },
      ],
    };

    expect(programMatchesJurisdiction(lisProgram, 'FL')).toBe(true);
    expect(programMatchesJurisdiction(lisProgram, 'PR')).toBe(false);
    expect(getJurisdictionCoverageStatus([lisProgram], 'PR', 'preview').level).toBe('pending');
  });

  it('normalizes RD504 with minAge=null so a 58-year-old FL rural homeowner sees Loan vs 62+ Grant', () => {
    const normalized = normalizeRuta55Payload({
      Programs: [
        {
          program_id: 'RD504',
          category_es: 'Reparaciones y accesibilidad',
          name_official: 'USDA Section 504 Home Repair',
          summary_es: 'Préstamos y subvenciones rurales.',
          summary_en: 'Rural home repair loans and grants.',
          first_step_es: 'Contactar USDA Rural Development.',
          first_step_en: 'Contact USDA Rural Development.',
          start_url: 'https://www.rd.usda.gov/programs-services/single-family-housing-programs/single-family-housing-repair-loans-grants',
          contact: 'USDA',
          source_ids: '',
          review_status: 'BORRADOR',
          checked_on: '2026-12-01',
        },
      ],
      Locations: [
        {
          program_id: 'RD504',
          jurisdiction: 'FED',
          area_or_agency: 'USDA RD',
          scope: 'Nacional rural',
          applications: 'ABIERTAS',
          guidance_es: 'Aplicar en oficina local.',
          guidance_en: 'Apply at local office.',
          route_url: '',
          contact: '',
          source_ids: '',
          checked_on: '2026-12-01',
        },
      ],
      Eligibility: [
        {
          program_id: 'RD504',
          age_guide: '62',
          criteria_es: '62+ solo para subvención. Préstamo admite ingreso bajo según USDA.',
          criteria_en: '62+ grant only. Loan available for low-income homeowners.',
          prepare_es: 'Título de propiedad.',
          source_ids: '',
          checked_on: '2026-12-01',
        },
      ],
      Homeowners: [
        {
          program_id: 'RD504',
          modality: 'Subvención',
          age_requirement: '62+',
          income_limit_es: 'Muy bajo ingreso',
          max_amount_es: '$10,000',
          notes_es: 'Solo para 62 años o más.',
          checked_on: '2026-12-01',
        },
        {
          program_id: 'RD504',
          modality: 'Préstamo',
          age_requirement: 'Sin edad mínima',
          income_limit_es: 'Muy bajo ingreso',
          max_amount_es: '$40,000',
          notes_es: 'Disponible para propietarios rurales.',
          checked_on: '2026-12-01',
        },
      ],
    }, 'preview');

    expect(normalized).toHaveLength(1);
    const rd504 = normalized[0];
    expect(rd504.minAge).toBeNull();
    expect(rd504.homeowners).toHaveLength(2);

    const filtered58 = filterAndSortPrograms(
      [rd504],
      {
        ...DEFAULT_QUICK_FILTERS,
        jurisdiction: 'FL',
        age: '58',
      },
      'preview',
      'es'
    );
    expect(filtered58.map((p) => p.programId)).toEqual(['RD504']);

    const profile58 = createEmptyPersonalizedProfile();
    profile58.jurisdiction = 'FL';
    profile58.age = '58';
    profile58.housing = 'homeowner';
    profile58.isRuralHousing = true;
    const guidance58 = evaluateProgramGuidance(rd504, profile58);
    expect(guidance58.assessment).toBe('conditional');
    expect(guidance58.reasonsEs.join(' ')).toContain('Préstamo');
    expect(guidance58.reasonsEs.join(' ')).toContain('Subvención');
  });

  it('shows PR ADSEF PAN agency and 311 contact on ProgramCard and ProgramDetailPage when jurisdiction is PR', () => {
    const snapPr: ProgramRecord = {
      ...SYNTHETIC_PROGRAMS[0],
      programId: 'SNAP',
      nameOfficial: 'SNAP / Programa de Asistencia Nutricional',
      locations: [
        {
          programId: 'SNAP',
          jurisdiction: 'PR',
          areaOrAgency: 'ADSEF · PAN',
          scope: 'VÍA_PAN',
          applications: 'POR_VERIFICAR',
          guidanceEs: 'En PR consulta el PAN de ADSEF. Sus reglas son propias.',
          guidanceEn: 'In PR check ADSEF PAN. It has its own rules.',
          routeUrl: 'https://serviciosenlinea.adsef.pr.gov/',
          contact: '311',
          checkedOn: '2026-12-01',
        },
      ],
    };

    const t = getRuta55Copy('es');
    const cardHtml = renderToStaticMarkup(
      <LanguageProvider>
        <ProgramCard
          program={snapPr}
          t={t}
          lang="es"
          selectedJurisdiction="PR"
          isFavorite={false}
          onToggleFavorite={() => {}}
          onOpenDetail={() => {}}
        />
      </LanguageProvider>
    );
    expect(cardHtml).toContain('ADSEF · PAN');

    const detailHtml = renderToStaticMarkup(
      <LanguageProvider>
        <ProgramDetailPage
          program={snapPr}
          t={t}
          lang="es"
          selectedJurisdiction="PR"
          isFavorite={false}
          onToggleFavorite={() => {}}
          onBack={() => {}}
        />
      </LanguageProvider>
    );
    expect(detailHtml).toContain('ADSEF');
    expect(detailHtml).toContain('PAN');
    expect(detailHtml).toContain('311');
    expect(detailHtml).toContain('https://serviciosenlinea.adsef.pr.gov/');
  });

  it('blocks production when RUTA55_PUBLICATION_ENABLED is not true and handles 6 editorial statuses', async () => {
    const req = new Request('https://tu-ruta-comprar-casa-2027.pages.dev/api/ruta55/programs');
    const resBlocked = await handleRuta55ProgramsGet(req, {
      RUTA55_PUBLICATION_ENABLED: 'false',
      RUTA55_SHEETS_WEBAPP_URL: 'http://127.0.0.1:8789',
    });
    const blockedBody = (await resBlocked.json()) as {
      mode: string;
      sourceStatus: string;
      publicationBlocked?: boolean;
      programs: ProgramRecord[];
    };
    expect(blockedBody.mode).toBe('production');
    expect(blockedBody.sourceStatus).toBe('pending_publication');
    expect(blockedBody.publicationBlocked).toBe(true);
    expect(blockedBody.programs).toEqual([]);

    const normalizedProd = normalizeRuta55Payload(
      {
        Programs: [
          {
            program_id: 'P-APP',
            category_es: 'Alimentación',
            name_official: 'Aprobado',
            summary_es: 'Resumen',
            allowed_jurisdictions: 'FL',
            start_url: 'https://example.gov/app',
            review_status: 'APROBADO',
          },
          {
            program_id: 'P-OBS-OK',
            category_es: 'Alimentación',
            name_official: 'Aprobado Obs',
            summary_es: 'Resumen',
            allowed_jurisdictions: 'FL',
            public_observation_es: 'Observación pública verificada',
            start_url: 'https://example.gov/obs',
            review_status: 'APROBADO_CON_OBSERVACIONES',
          },
          {
            program_id: 'P-OBS-NO',
            category_es: 'Alimentación',
            name_official: 'Aprobado Sin Obs',
            summary_es: 'Resumen',
            start_url: 'https://example.gov/obs2',
            review_status: 'APROBADO_CON_OBSERVACIONES',
          },
          {
            program_id: 'P-REV',
            category_es: 'Alimentación',
            name_official: 'En Revisión',
            summary_es: 'Resumen',
            review_status: 'EN_REVISION',
          },
          {
            program_id: 'P-SUSP',
            category_es: 'Alimentación',
            name_official: 'Suspendido',
            summary_es: 'Resumen',
            review_status: 'SUSPENDIDO',
          },
        ],
        Locations: [
          { program_id: 'P-APP', jurisdiction: 'FL', scope: 'Estatal', applications: 'Abiertas' },
          { program_id: 'P-OBS-OK', jurisdiction: 'FL', scope: 'Estatal', applications: 'Abiertas' },
        ],
      },
      'production'
    );

    expect(normalizedProd.map((p) => p.programId)).toEqual([
      'P-APP',
      'P-OBS-OK',
    ]);
    // Suspended program must be excluded from active recommendations in filterVisiblePrograms
    expect(filterVisiblePrograms(normalizedProd, 'production').map((p) => p.programId)).toEqual([
      'P-APP',
      'P-OBS-OK',
    ]);
  });

  it('supports everyday phrase synonyms, typo tolerance, and humanizes internal codes', () => {
    const liheap: ProgramRecord = {
      ...SYNTHETIC_PROGRAMS[0],
      programId: 'LIHEAP',
      categoryEs: 'Energía y agua',
      categorySlug: 'energia-agua',
      nameOfficial: 'LIHEAP Energy Assistance',
      summaryEs: 'Ayuda para pagar electricidad y calefacción.',
    };
    const resPhrase = filterAndSortPrograms(
      [liheap],
      { ...DEFAULT_QUICK_FILTERS, keyword: 'No puedo pagar la luz' },
      'preview',
      'es'
    );
    expect(resPhrase.map((p) => p.programId)).toEqual(['LIHEAP']);

    const resTypo = filterAndSortPrograms(
      [liheap],
      { ...DEFAULT_QUICK_FILTERS, keyword: 'electrisidad' },
      'preview',
      'es'
    );
    expect(resTypo.map((p) => p.programId)).toEqual(['LIHEAP']);

    const hcv: ProgramRecord = {
      ...SYNTHETIC_PROGRAMS[0],
      programId: 'HCV',
      categoryEs: 'Alquiler',
      nameOfficial: 'Housing Choice Voucher Program',
      summaryEs: 'Subsidio para alquilar vivienda privada.',
    };
    const resSeccion8 = filterAndSortPrograms(
      [hcv],
      { ...DEFAULT_QUICK_FILTERS, keyword: 'Sección 8' },
      'preview',
      'es'
    );
    expect(resSeccion8.map((p) => p.programId)).toEqual(['HCV']);

    expect(humanizeInternalText('POR_VERIFICAR', 'es')).not.toContain('POR_VERIFICAR');
    expect(humanizeInternalText('US-50+DC', 'en')).not.toContain('US-50+DC');
    expect(humanizeInternalText('NULL', 'es')).not.toContain('NULL');
    expect(humanizeEditorialStatus('APROBADO_CON_OBSERVACIONES', 'es').label).toBe(
      'Verificado · revisa condiciones'
    );
    expect(validateSafeUrl('https://www.lifelinesupport.org/how-to-apply/?trk=abc')).toBe(
      'https://www.lifelinesupport.org/how-to-apply/'
    );
  });

  it('enforces municipal/local county rules for Bayamón and Osceola', () => {
    const bayamon: ProgramRecord = {
      ...SYNTHETIC_PROGRAMS[0],
      programId: 'PR-BAY-AYUDA',
      locations: [
        {
          programId: 'PR-BAY-AYUDA',
          jurisdiction: 'PR',
          areaOrAgency: 'Municipio de Bayamón',
          scope: 'PLAN_LOCAL',
          applications: 'POR_VERIFICAR',
          guidanceEs: 'Solicitar en Bayamón.',
          guidanceEn: 'Apply in Bayamón.',
          routeUrl: 'https://bayamon.pr.gov',
          contact: '787-780-5552',
          checkedOn: '2026-12-13',
        },
      ],
    };

    const prNoMunicipio = createEmptyPersonalizedProfile();
    prNoMunicipio.jurisdiction = 'PR';
    expect(evaluateProgramGuidance(bayamon, prNoMunicipio).assessment).toBe('conditional');

    const prSanJuan = createEmptyPersonalizedProfile();
    prSanJuan.jurisdiction = 'PR';
    prSanJuan.countyOrMunicipality = 'San Juan';
    expect(evaluateProgramGuidance(bayamon, prSanJuan).assessment).toBe('expressly_excluded');

    const prBayamon = createEmptyPersonalizedProfile();
    prBayamon.jurisdiction = 'PR';
    prBayamon.countyOrMunicipality = 'Bayamón';
    expect(evaluateProgramGuidance(bayamon, prBayamon).assessment).toBe('possible');
  });

  it('evaluates RD504 separately for rural homeowners aged 55, 58, 61, 62, and 65', () => {
    const rd504 = normalizeRuta55Payload(
      {
        Programs: [
          {
            program_id: 'RD504',
            category_es: 'Reparación y acceso',
            name_official: 'Single Family Housing Repair Loans & Grants',
            summary_es: 'Reparaciones en vivienda rural.',
            start_url: 'https://www.rd.usda.gov',
            review_status: 'BORRADOR',
          },
        ],
        Locations: [
          {
            program_id: 'RD504',
            jurisdiction: 'US-50+DC',
            area_or_agency: 'USDA RD',
            scope: 'MARCO_FEDERAL',
            applications: 'TODO_EL_AÑO',
          },
        ],
        Eligibility: [
          {
            program_id: 'RD504',
            age_guide: '62',
            criteria_es: 'Préstamo: ingreso bajo. Subvención: 62+ e ingreso muy bajo.',
          },
        ],
        Homeowners: [
          { program_id: 'RD504', modality: 'Subvención', profile: '62+', benefit: 'Hasta $10,000' },
          { program_id: 'RD504', modality: 'Préstamo', profile: 'Rural', benefit: 'Hasta $40,000' },
        ],
      },
      'preview'
    )[0];

    expect(rd504.minAge).toBeNull();

    for (const age of ['55', '58', '61']) {
      const p = createEmptyPersonalizedProfile();
      p.jurisdiction = 'FL';
      p.age = age;
      p.housing = 'homeowner';
      p.isRuralHousing = true;
      const g = evaluateProgramGuidance(rd504, p);
      expect(g.assessment).toBe('conditional');
      expect(g.reasonsEs.join(' ')).toContain('Préstamo');
      expect(g.reasonsEs.join(' ')).toContain('62+');
    }

    for (const age of ['62', '65']) {
      const p = createEmptyPersonalizedProfile();
      p.jurisdiction = 'FL';
      p.age = age;
      p.housing = 'homeowner';
      p.isRuralHousing = true;
      const g = evaluateProgramGuidance(rd504, p);
      expect(g.assessment).toBe('possible');
      expect(g.reasonsEs.join(' ')).toContain('Préstamo');
      expect(g.reasonsEs.join(' ')).toContain('Subvención');
    }
  });

  it('keeps MED strictly as Medicaid, respects HCV regulatory stay, and isolates APROBADO when publication is disabled', async () => {
    const medProgram: ProgramRecord = {
      ...SYNTHETIC_PROGRAMS[0],
      programId: 'MED',
      nameOfficial: 'Medicaid',
      minAge: null,
    };
    const medicareProgram: ProgramRecord = {
      ...SYNTHETIC_PROGRAMS[0],
      programId: 'MEDICARE',
      nameOfficial: 'Medicare (Original Medicare: Part A and Part B)',
      minAge: 65,
    };
    const medicareProfile = createEmptyPersonalizedProfile();
    medicareProfile.jurisdiction = 'FL';
    medicareProfile.age = '66';
    medicareProfile.hasMedicare = true;
    const medRes = evaluateProgramGuidance(medProgram, medicareProfile);
    expect(medRes.reasonsEs.join(' ')).not.toContain('Compatible con cobertura de Medicare');
    const medicareRes = evaluateProgramGuidance(medicareProgram, medicareProfile);
    expect(medicareRes.reasonsEs.join(' ')).toContain('Compatible con cobertura de Medicare');

    const hcvProgram: ProgramRecord = {
      ...SYNTHETIC_PROGRAMS[0],
      programId: 'HCV',
      nameOfficial: 'Housing Choice Voucher Program',
      minAge: null,
    };
    const mixedProfile = createEmptyPersonalizedProfile();
    mixedProfile.jurisdiction = 'FL';
    mixedProfile.immigrationStatus = 'mixed_status_household';
    const hcvRes = evaluateProgramGuidance(hcvProgram, mixedProfile);
    expect(hcvRes.assessment).toBe('conditional');
    expect(hcvRes.reasonsEs.join(' ')).toContain('en revisión normativa');

    // Isolation check: switching a synthetic record from BORRADOR -> APROBADO still yields [] in production when disabled
    const prodBlockedRes = await handleRuta55ProgramsGet(
      new Request('https://tu-ruta-comprar-casa-2027.pages.dev/api/ruta55/programs'),
      { RUTA55_PUBLICATION_ENABLED: 'false', RUTA55_SHEETS_WEBAPP_URL: 'http://127.0.0.1:8789' }
    );
    const prodBlockedBody = (await prodBlockedRes.json()) as {
      programs: ProgramRecord[];
      publicationBlocked?: boolean;
    };
    expect(prodBlockedBody.publicationBlocked).toBe(true);
    expect(prodBlockedBody.programs).toEqual([]);
  });

  it('excludes NO_APLICA_MSP_ESTÁNDAR in PR with territorial guidance, keeps PACE pending, and alerts on unknown values', () => {
    const out = normalizeRuta55PayloadWithDiagnostics(
      {
        Programs: [
          {
            program_id: 'MSP',
            category_es: 'Medicare y Medicaid',
            name_official: 'Medicare Savings Programs',
            summary_es: 'Ahorro en Medicare.',
            start_url: 'https://www.medicare.gov',
            review_status: 'BORRADOR',
          },
          {
            program_id: 'PACE',
            category_es: 'Cuidado',
            name_official: 'PACE',
            summary_es: 'Cuidado integral.',
            start_url: 'https://www.medicare.gov',
            review_status: 'ESTADO_NUEVO_RARO',
          },
        ],
        Locations: [
          {
            program_id: 'MSP',
            jurisdiction: 'PR',
            area_or_agency: 'SHIP · Consulta',
            scope: 'NO_APLICA_MSP_ESTÁNDAR',
            applications: 'NO_APLICA',
            guidance_es: 'CMS confirma que en Puerto Rico no funcionan QMB, SLMB, QI ni QDWI como MSP estándar.',
          },
          {
            program_id: 'PACE',
            jurisdiction: 'PR',
            area_or_agency: 'CMS · PACE',
            scope: 'POR_VERIFICAR',
            applications: 'POR_VERIFICAR',
            guidance_es: 'No se confirmó un operador PACE contratado en Puerto Rico.',
          },
          {
            program_id: 'PACE',
            jurisdiction: 'FL',
            area_or_agency: 'FL PACE',
            scope: 'SCOPE_DESCONOCIDO',
            applications: 'ESTADO_DESCONOCIDO',
          },
        ],
      },
      'preview'
    );

    const msp = out.programs.find((p) => p.programId === 'MSP')!;
    const pace = out.programs.find((p) => p.programId === 'PACE')!;

    expect(programMatchesJurisdiction(msp, 'PR')).toBe(false);
    const prProfile = createEmptyPersonalizedProfile();
    prProfile.jurisdiction = 'PR';
    const mspEval = evaluateProgramGuidance(msp, prProfile);
    expect(mspEval.assessment).toBe('expressly_excluded');
    expect(mspEval.reasonsEs[0]).toContain('QMB, SLMB, QI ni QDWI');

    const paceEval = evaluateProgramGuidance(pace, prProfile);
    expect(paceEval.assessment).toBe('requires_verification');
    expect(pace.availabilityStatus).toBe('pending_verification');

    expect(out.diagnostics.validationErrors.join(' ')).toContain('ESTADO_NUEVO_RARO');
    expect(out.diagnostics.validationErrors.join(' ')).toContain('SCOPE_DESCONOCIDO');
    expect(out.diagnostics.validationErrors.join(' ')).toContain('ESTADO_DESCONOCIDO');
  });

  it('separates Inicio (/tu-ruta-55), Buscar (/tu-ruta-55/buscar), Explorar, Diagnostico, Resultados, and Admin cleanly', () => {
    expect(resolveRuta55Route('/tu-ruta-55/explorar')).toEqual({ view: 'explore' });
    expect(resolveRuta55Route('/tu-ruta-55/diagnostico')).toEqual({ view: 'diagnostic' });
    expect(resolveRuta55Route('/tu-ruta-55/resultados')).toEqual({ view: 'results' });
    expect(resolveRuta55Route('/tu-ruta-55/admin')).toEqual({ view: 'admin' });

    // Landing (/tu-ruta-55) must NOT render automatic program listings or diagnostic panel
    const landingHtml = renderToStaticMarkup(
      <LanguageProvider>
        <Ruta55App
          onBackToMainHub={() => {}}
          initialPrograms={SYNTHETIC_PROGRAMS}
          initialMode="preview"
          initialPathname="/tu-ruta-55"
        />
      </LanguageProvider>
    );
    expect(landingHtml).not.toContain('Programa Sintético Alimentos FL (Test)');
    expect(landingHtml).not.toContain('Panel Técnico Privado');
    expect(landingHtml).toContain('Cómo funciona en 3 pasos');

    // Search (/tu-ruta-55/buscar) with no intentional search shows invitation, not results
    const searchInitialHtml = renderToStaticMarkup(
      <LanguageProvider>
        <Ruta55App
          onBackToMainHub={() => {}}
          initialPrograms={SYNTHETIC_PROGRAMS}
          initialMode="preview"
          initialPathname="/tu-ruta-55/buscar"
        />
      </LanguageProvider>
    );
    expect(
      searchInitialHtml.includes('Cuéntanos qué necesitas y dónde vives') ||
        searchInitialHtml.includes('Tell us what you need and where you live')
    ).toBe(true);
    expect(searchInitialHtml).not.toContain('Programa Sintético Alimentos FL (Test)');
  });

  it('enforces production editorial status table (hides BORRADOR, EN_REVISION, SUSPENDIDO, CERRADO, DESCONOCIDO)', () => {
    const out = normalizeRuta55PayloadWithDiagnostics(
      {
        Programs: [
          { program_id: 'P_BORR', name_official: 'Borrador', review_status: 'BORRADOR', summary_es: 'S' },
          { program_id: 'P_REV', name_official: 'En Revision', review_status: 'EN_REVISION', summary_es: 'S' },
          { program_id: 'P_SUSP', name_official: 'Suspendido', review_status: 'SUSPENDIDO', summary_es: 'S' },
          { program_id: 'P_CERR', name_official: 'Cerrado', review_status: 'CERRADO', summary_es: 'S' },
          { program_id: 'P_UNK', name_official: 'Desconocido', review_status: 'OTRO_ESTADO', summary_es: 'S' },
          { program_id: 'P_EMPTY', name_official: 'Vacio', review_status: '', summary_es: 'S' },
          {
            program_id: 'P_OBS_BAD',
            name_official: 'Obs Sin Texto',
            review_status: 'APROBADO_CON_OBSERVACIONES',
            summary_es: 'S',
            start_url: 'https://example.gov',
          },
          {
            program_id: 'P_OBS_OK',
            name_official: 'Obs Completa',
            review_status: 'APROBADO_CON_OBSERVACIONES',
            public_observation_es: 'Sujeto a fondos locales',
            allowed_jurisdictions: 'FL',
            summary_es: 'Resumen valido',
            start_url: 'https://example.gov',
          },
          {
            program_id: 'P_APROB',
            name_official: 'Aprobado',
            review_status: 'APROBADO',
            allowed_jurisdictions: 'FL',
            summary_es: 'Resumen aprobado',
          },
        ],
        Locations: [
          { program_id: 'P_OBS_OK', jurisdiction: 'FL', scope: 'Estatal', applications: 'Abiertas' },
          { program_id: 'P_APROB', jurisdiction: 'FL', scope: 'Estatal', applications: 'Abiertas' },
        ],
      },
      'production'
    );

    const ids = out.programs.map((p) => p.programId);
    expect(ids).toEqual(['P_OBS_OK', 'P_APROB']);
  });

  it('ranks Medicare first for Medicare, Medicaid first for Medicaid, and excludes unrelated health on utility queries', () => {
    const sample: ProgramRecord[] = [
      {
        ...SYNTHETIC_PROGRAMS[0],
        programId: 'MSP',
        categoryEs: 'Medicare y Medicaid',
        categorySlug: 'medicare-medicaid',
        nameOfficial: 'Medicare Savings Programs (MSP)',
        summaryEs: 'Ayuda para pagar primas de Medicare y asistencia médica.',
        locations: [{ programId: 'MSP', checkedOn: '2026-12-15', jurisdiction: 'FL', scope: 'Estatal', areaOrAgency: 'DCF', applications: 'Abiertas', guidanceEs: '', guidanceEn: '', routeUrl: '', contact: '' }],
      },
      {
        ...SYNTHETIC_PROGRAMS[0],
        programId: 'MEDICARE',
        categoryEs: 'Medicare y Medicaid',
        categorySlug: 'medicare-medicaid',
        nameOfficial: 'Medicare',
        summaryEs: 'Seguro federal de salud para mayores de 65 años.',
        locations: [{ programId: 'MEDICARE', checkedOn: '2026-12-15', jurisdiction: 'FL', scope: 'Federal', areaOrAgency: 'CMS', applications: 'Abiertas', guidanceEs: '', guidanceEn: '', routeUrl: '', contact: '' }],
      },
      {
        ...SYNTHETIC_PROGRAMS[0],
        programId: 'MED',
        categoryEs: 'Medicare y Medicaid',
        categorySlug: 'medicare-medicaid',
        nameOfficial: 'Medicaid',
        summaryEs: 'Cobertura médica estatal y cuidado prolongado.',
        locations: [{ programId: 'MED', checkedOn: '2026-12-15', jurisdiction: 'CA', scope: 'Estatal', areaOrAgency: 'DHCS', applications: 'Abiertas', guidanceEs: '', guidanceEn: '', routeUrl: '', contact: '' }],
      },
      {
        ...SYNTHETIC_PROGRAMS[0],
        programId: 'LIHEAP',
        categoryEs: 'Electricidad, agua y calefacción',
        categorySlug: 'electricidad-agua-calefaccion',
        nameOfficial: 'LIHEAP',
        summaryEs: 'Asistencia para pagar recibos de electricidad y calefacción.',
        locations: [{ programId: 'LIHEAP', checkedOn: '2026-12-15', jurisdiction: 'FL', scope: 'Estatal', areaOrAgency: 'DEO', applications: 'Abiertas', guidanceEs: '', guidanceEn: '', routeUrl: '', contact: '' }],
      },
    ];

    const medicareRes = filterAndSortPrograms(
      sample,
      { ...DEFAULT_QUICK_FILTERS, jurisdiction: 'FL', keyword: 'seguro medicare' },
      'preview',
      'es'
    );
    expect(medicareRes[0]?.programId).toBe('MEDICARE');

    const medicaidRes = filterAndSortPrograms(
      sample,
      { ...DEFAULT_QUICK_FILTERS, jurisdiction: 'CA', keyword: 'medicaid en california' },
      'preview',
      'es'
    );
    expect(medicaidRes[0]?.programId).toBe('MED');

    const utilityRes = filterAndSortPrograms(
      sample,
      { ...DEFAULT_QUICK_FILTERS, jurisdiction: 'FL', keyword: 'no puedo pagar la luz' },
      'preview',
      'es'
    );
    expect(utilityRes.map((p) => p.programId)).toEqual(['LIHEAP']);
  });

  it('never leaks Florida SNAP dollar amounts inside PAN Puerto Rico detail view', () => {
    const snapWithFlAmount: ProgramRecord = {
      ...SYNTHETIC_PROGRAMS[0],
      programId: 'SNAP',
      nameOfficial: 'SNAP / PAN',
      funding: [
        {
          programId: 'SNAP',
          responsible: 'DCF',
          checkedOn: '2026-12-15',
          benefitType: 'Alimentos',
          amountEs: '$292 máximos mensuales en Florida',
          amountEn: 'Up to $292/month in Florida',
          valueFrequencyEs: 'Mensual',
          valueFrequencyEn: 'Monthly',
          fundsOrSlots: 'Activos',
          applications: 'Abiertas',
        },
      ],
      locations: [
        {
          programId: 'SNAP',
          checkedOn: '2026-12-15',
          jurisdiction: 'PR',
          scope: 'Territorial',
          areaOrAgency: 'ADSEF',
          applications: 'Abiertas',
          guidanceEs: 'Solicitar en ADSEF Digital.',
          guidanceEn: 'Apply via ADSEF Digital.',
          routeUrl: 'https://adsef.pr.gov',
          contact: '787-289-7600',
        },
      ],
    };

    const htmlPr = renderToStaticMarkup(
      <LanguageProvider>
        <ProgramDetailPage
          program={snapWithFlAmount}
          t={getRuta55Copy('es')}
          lang="es"
          selectedJurisdiction="PR"
          isFavorite={false}
          onToggleFavorite={() => {}}
          onBack={() => {}}
        />
      </LanguageProvider>
    );

    expect(htmlPr).toContain('ADSEF');
    expect(htmlPr).not.toContain('$292');
  });

  it('simulates progressive production rollout with 5, 10, and 15 published programs cleanly', () => {
    const buildPublishedBatch = (count: number): ProgramRecord[] =>
      Array.from({ length: count }, (_, idx) => ({
        ...SYNTHETIC_PROGRAMS[0],
        programId: `SIM_${idx + 1}`,
        nameOfficial: `Programa Simulado ${idx + 1}`,
        categorySlug:
          idx % 3 === 0
            ? 'alimentacion-supermercados'
            : idx % 3 === 1
              ? 'electricidad-agua-calefaccion'
              : 'vivienda-alquiler',
        reviewStatus: 'APROBADO',
        editorialStatus: 'APROBADO',
        isDraft: false,
      }));

    for (const batchSize of [5, 10, 15]) {
      const batch = buildPublishedBatch(batchSize);
      const counts = countProgramsByCategory(batch, 'production');
      const totalCounted = Object.values(counts).reduce((sum, n) => sum + n, 0);
      expect(totalCounted).toBe(batchSize);

      const html = renderToStaticMarkup(
        <LanguageProvider>
          <Ruta55App
            onBackToMainHub={() => {}}
            initialPrograms={batch}
            initialMode="production"
            initialPathname="/tu-ruta-55"
          />
        </LanguageProvider>
      );
      expect(html).toContain('Directorio gratuito en expansión');
      expect(html).not.toContain('Diagnóstico técnico (Preview)');
    }
  });
});
