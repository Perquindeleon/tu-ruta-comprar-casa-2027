import { describe, expect, it } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PerquinBrandHomePage } from '../../components/PerquinBrandHomePage';
import { PrivacyPage } from '../../portal/pages/PrivacyPage';
import { ProgramDetailPage } from '../pages/ProgramDetailPage';
import { getRuta55Copy } from '../i18n/translations';
import { resolveAppRoute } from '../../portal/utils/routing';
import { normalizeRuta55PayloadWithDiagnostics } from '../../../functions/lib/ruta55/normalizer';
import { createEmptyPersonalizedProfile, DEFAULT_QUICK_FILTERS } from '../data/config';
import phase20SimPayload from '../data/phase20ModalidadASimulation.json';
import rawSimPayload from '../data/rawSheetLaunchSimulation.json';
import { evaluateProgramGuidance } from '../utils/eligibilityRules';
import {
  countProgramsByCategory,
  filterAndSortPrograms,
  getJurisdictionCoverageStatus,
  programMatchesJurisdiction,
} from '../utils/filterEngine';
import { ProgramCard } from '../components/ProgramCard';

describe('FASE 20 — Preparación Definitiva Modalidad A (13+1, 19 SNAP_FL, Reglas Dinámicas)', () => {
  it('includes exactly the 19 approved SNAP_FL guide sections and excludes the other 12 SNAP_FL + 31 PAN sections', () => {
    const out = normalizeRuta55PayloadWithDiagnostics(
      rawSimPayload as unknown as Parameters<typeof normalizeRuta55PayloadWithDiagnostics>[0],
      'production'
    );
    const snap = out.programs.find((p) => p.programId === 'SNAP')!;
    expect(snap.guideSections).toHaveLength(19);
    expect(snap.guideSections?.every((g) => g.guideVariant === 'SNAP_FL')).toBe(true);
    expect(snap.guideSections?.some((g) => g.jurisdiction === 'PR')).toBe(false);
  });

  it('activates the 13 recommended programs cleanly while keeping FL-OSCEOLA-FHA (14th) excluded until validated', () => {
    const out = normalizeRuta55PayloadWithDiagnostics(
      phase20SimPayload as unknown as Parameters<typeof normalizeRuta55PayloadWithDiagnostics>[0],
      'production'
    );
    const ids = out.programs.map((p) => p.programId).sort();
    expect(ids).toHaveLength(13);
    expect(ids).toContain('FL-FPL-CARE-TO-SHARE');
    expect(ids).toContain('FL-OUC-PROJECT-CARE');
    expect(ids).toContain('FL-ORANGE-HABITAT-ROOF');
    expect(ids).toContain('LILLY-CARES');
    expect(ids).not.toContain('FL-OSCEOLA-FHA');

    // Florida shows 13; Puerto Rico shows 8 (7 original + LILLY-CARES); NY shows 0
    expect(out.programs.filter((p) => programMatchesJurisdiction(p, 'FL'))).toHaveLength(13);
    expect(out.programs.filter((p) => programMatchesJurisdiction(p, 'PR'))).toHaveLength(8);
    expect(out.programs.filter((p) => programMatchesJurisdiction(p, 'NY'))).toHaveLength(0);

    // Habitat (FL-ORANGE-HABITAT-ROOF) strictly Orange County, FL
    const habitat = out.programs.find((p) => p.programId === 'FL-ORANGE-HABITAT-ROOF')!;
    const pOrange = createEmptyPersonalizedProfile();
    pOrange.jurisdiction = 'FL';
    pOrange.countyOrMunicipality = 'Orange';
    expect(evaluateProgramGuidance(habitat, pOrange).assessment).not.toBe('expressly_excluded');

    const pOsceola = createEmptyPersonalizedProfile();
    pOsceola.jurisdiction = 'FL';
    pOsceola.countyOrMunicipality = 'Osceola';
    expect(evaluateProgramGuidance(habitat, pOsceola).assessment).toBe('expressly_excluded');
  });

  it('fails closed when an approved program lacks explicit territorial authorization (no accidental US coverage)', () => {
    const noTerritorialRule = normalizeRuta55PayloadWithDiagnostics(
      {
        Programs: [
          {
            program_id: 'NEW-NO-LOC-RULE',
            category_es: 'Transporte',
            name_official: 'Program Without Explicit Scope',
            summary_es: 'Resumen',
            review_status: 'APROBADO',
          },
        ],
        Locations: [
          {
            program_id: 'NEW-NO-LOC-RULE',
            jurisdiction: 'US-50+DC',
            scope: 'POR_VERIFICAR',
            applications: 'POR_VERIFICAR',
          },
        ],
      },
      'production'
    );
    expect(noTerritorialRule.programs).toHaveLength(0);
    expect(noTerritorialRule.diagnostics.validationErrors.join(' ')).toContain('NEW-NO-LOC-RULE');
  });

  it('demonstrates dynamic incorporation, category/count updates, search, and automatic suspension without code changes', () => {
    const sheetWithNewProgram = {
      Programs: [
        {
          program_id: 'DYN-TRANSIT-FL',
          category_es: 'Transporte',
          name_official: 'Dynamic Senior Transit Pass',
          summary_es: 'Descuento de transporte público en Florida.',
          allowed_jurisdictions: 'FL',
          review_status: 'APROBADO',
          start_url: 'https://example.gov/transit',
        },
      ],
      Locations: [
        {
          program_id: 'DYN-TRANSIT-FL',
          jurisdiction: 'FL',
          scope: 'Estatal (FL)',
          applications: 'Abiertas',
          guidance_es: 'Solicita en tu condado de Florida.',
        },
      ],
    };

    // 1. Approved -> appears automatically in search, counts, and FL (blocked in PR)
    const activeOut = normalizeRuta55PayloadWithDiagnostics(sheetWithNewProgram, 'production');
    expect(activeOut.programs).toHaveLength(1);
    expect(countProgramsByCategory(activeOut.programs, 'production')['transporte']).toBe(1);
    expect(
      filterAndSortPrograms(
        activeOut.programs,
        { ...DEFAULT_QUICK_FILTERS, jurisdiction: 'FL', keyword: 'transporte' },
        'production',
        'es'
      )
    ).toHaveLength(1);
    expect(
      filterAndSortPrograms(
        activeOut.programs,
        { ...DEFAULT_QUICK_FILTERS, jurisdiction: 'PR', keyword: 'transporte' },
        'production',
        'es'
      )
    ).toHaveLength(0);

    // 2. Suspended in sheet -> removed automatically without redeploy
    const suspendedSheet = {
      ...sheetWithNewProgram,
      Programs: [{ ...sheetWithNewProgram.Programs[0], review_status: 'SUSPENDIDO' }],
    };
    const suspendedOut = normalizeRuta55PayloadWithDiagnostics(suspendedSheet, 'production');
    expect(suspendedOut.programs).toHaveLength(0);
    expect(countProgramsByCategory(suspendedOut.programs, 'production')['transporte']).toBe(0);
  });

  it('prepares /55 -> /tu-ruta-55 and /comprar-casa domain routes cleanly', () => {
    expect(resolveAppRoute('/55')).toBe('ruta55');
    expect(resolveAppRoute('/tu-ruta-55')).toBe('ruta55');
    expect(resolveAppRoute('/comprar-casa')).toBe('buyer');
  });

  it('renders PerquinBrandHomePage with all existing routes, info@perquindeleon.com, legal notice, and zero BORRADOR leakage in production simulation', () => {
    const html = renderToStaticMarkup(React.createElement(PerquinBrandHomePage, { onNavigate: () => {} }));
    expect(html).toContain('info@perquindeleon.com');
    expect(html).toContain('/tu-ruta-55');
    expect(html).toContain('Descubre ayudas y beneficios que podrías estar dejando pasar.');
    expect(html).toContain('href="/mi-historia"');
    expect(resolveAppRoute('/mi-historia')).toBe('story');
    expect(html.indexOf('alt="Tu Ruta Financiera"')).toBeLessThan(html.indexOf('alt="Tu Ruta al Retiro"'));
    expect(html).toContain('/comprar-casa');
    expect(html).toContain('/plan-financiero-50');
    expect(html).toContain('/formulario');
    expect(html).toContain('Privacidad y Términos');
    expect(html).toContain('No está afiliada ni respaldada por organismos gubernamentales');
    expect(html).not.toContain('BORRADOR');

    // Verify production normalization excludes any BORRADOR records from public routes
    const simWithDraft = {
      ...(rawSimPayload as Record<string, unknown>),
      Programs: [
        ...((rawSimPayload as { Programs: Record<string, unknown>[] }).Programs),
        {
          program_id: 'DRAFT-LEAK-CHECK',
          category_es: 'Vivienda',
          name_official: 'Draft Only Program Should Not Appear',
          summary_es: 'Solo borrador interno.',
          allowed_jurisdictions: 'FL',
          review_status: 'BORRADOR',
        },
      ],
    };
    const prodOut = normalizeRuta55PayloadWithDiagnostics(
      simWithDraft as unknown as Parameters<typeof normalizeRuta55PayloadWithDiagnostics>[0],
      'production'
    );
    expect(prodOut.programs.some((p) => p.programId === 'DRAFT-LEAK-CHECK')).toBe(false);
    expect(prodOut.programs.every((p) => p.reviewStatus !== 'BORRADOR')).toBe(true);
  });

  it('completes private Modalidad A simulation (13 cards + 19 SNAP_FL sections) across ES/EN searches, territorial filters, direct links, and updated PrivacyPage', () => {
    const out = normalizeRuta55PayloadWithDiagnostics(
      phase20SimPayload as unknown as Parameters<typeof normalizeRuta55PayloadWithDiagnostics>[0],
      'production'
    );
    expect(out.programs).toHaveLength(13);
    expect(out.programs.every((p) => p.reviewStatus !== 'BORRADOR')).toBe(true);
    expect(out.programs.some((p) => p.programId === 'PAN' || p.programId.includes('PAN_PR'))).toBe(false);

    // Every one of the 13 cards has bilingual title/summary and a valid direct link
    for (const p of out.programs) {
      expect((p.friendlyTitleEs || p.nameOfficial).trim().length).toBeGreaterThan(0);
      expect((p.friendlyTitleEn || p.nameOfficial).trim().length).toBeGreaterThan(0);
      expect(p.summaryEs.trim().length).toBeGreaterThan(0);
      expect(p.summaryEn.trim().length).toBeGreaterThan(0);
      expect(p.startUrl).toMatch(/^https?:\/\//);
    }

    // Bilingual ES/EN searches + territorial filters
    for (const lang of ['es', 'en'] as const) {
      const medFl = filterAndSortPrograms(
        out.programs,
        { ...DEFAULT_QUICK_FILTERS, jurisdiction: 'FL', keyword: 'Medicare' },
        'production',
        lang
      );
      expect(medFl[0]?.programId).toBe('MEDICARE');

      const snapFl = filterAndSortPrograms(
        out.programs,
        { ...DEFAULT_QUICK_FILTERS, jurisdiction: 'FL', keyword: 'SNAP' },
        'production',
        lang
      );
      expect(snapFl.some((p) => p.programId === 'SNAP')).toBe(true);

      const snapPr = filterAndSortPrograms(
        out.programs,
        { ...DEFAULT_QUICK_FILTERS, jurisdiction: 'PR', keyword: 'SNAP' },
        'production',
        lang
      );
      expect(snapPr.some((p) => p.programId === 'SNAP')).toBe(false);

      const panPr = filterAndSortPrograms(
        out.programs,
        { ...DEFAULT_QUICK_FILTERS, jurisdiction: 'PR', keyword: 'PAN' },
        'production',
        lang
      );
      expect(panPr.some((p) => p.programId === 'PAN')).toBe(false);

      const elecFl = filterAndSortPrograms(
        out.programs,
        { ...DEFAULT_QUICK_FILTERS, jurisdiction: 'FL', keyword: lang === 'es' ? 'electricidad' : 'electricity' },
        'production',
        lang
      );
      expect(elecFl.some((p) => p.programId === 'FL-FPL-CARE-TO-SHARE')).toBe(true);
      expect(elecFl.some((p) => p.programId === 'FL-OUC-PROJECT-CARE')).toBe(true);

      const rxPr = filterAndSortPrograms(
        out.programs,
        { ...DEFAULT_QUICK_FILTERS, jurisdiction: 'PR', keyword: lang === 'es' ? 'medicamentos' : 'prescription' },
        'production',
        lang
      );
      expect(rxPr.some((p) => p.programId === 'LILLY-CARES')).toBe(true);
    }

    // PEP-016 checks: canonical IDs appear once, FPL has ALICE + 12-month repair conditions in ES/EN, SNAP FL points to DCF applying-for-assistance
    expect(out.programs.filter((p) => p.programId === 'FL-ORANGE-HABITAT-ROOF')).toHaveLength(1);
    expect(out.programs.filter((p) => p.programId === 'LILLY-CARES')).toHaveLength(1);

    const fpl = out.programs.find((p) => p.programId === 'FL-FPL-CARE-TO-SHARE')!;
    expect(fpl.publicObservationEs).toContain('ALICE');
    expect(fpl.publicObservationEs).toContain('12 meses');
    expect(fpl.publicObservationEn).toContain('ALICE');
    expect(fpl.publicObservationEn).toContain('12 months');

    const snap = out.programs.find((p) => p.programId === 'SNAP')!;
    expect(snap.startUrl).toBe('https://www.myflfamilies.com/services/public-assistance/applying-for-assistance');
    const snapFlLoc = snap.locations.find((l) => l.jurisdiction === 'FL');
    expect(snapFlLoc?.routeUrl).toBe('https://www.myflfamilies.com/services/public-assistance/applying-for-assistance');

    // Updated PrivacyPage describes the new homepage and all tools accurately
    const privacyHtml = renderToStaticMarkup(React.createElement(PrivacyPage));
    expect(privacyHtml).toContain('portada (/)');
    expect(privacyHtml).toContain('Tu Ruta 55+');
    expect(privacyHtml).toContain('/tu-ruta-55');
    expect(privacyHtml).toContain('/55');
    expect(privacyHtml).toContain('/comprar-casa');
    expect(privacyHtml).toContain('/plan-financiero-50');
    expect(privacyHtml).toContain('/formulario');
    expect(privacyHtml).toContain('info@perquindeleon.com');
    expect(privacyHtml).toContain('Volver a la portada principal');
    expect(privacyHtml).toContain('href="/comprar-casa"');
    expect(privacyHtml).toContain('href="/"');

    const loadingHtmlEs = renderToStaticMarkup(
      React.createElement(ProgramDetailPage, {
        program: undefined,
        isLoading: true,
        t: getRuta55Copy('es'),
        lang: 'es',
        isFavorite: false,
        onToggleFavorite: () => {},
        onBack: () => {},
      })
    );
    expect(loadingHtmlEs).toContain('Cargando programa…');
    expect(loadingHtmlEs).not.toContain('Programa no encontrado');

    const loadingHtmlEn = renderToStaticMarkup(
      React.createElement(ProgramDetailPage, {
        program: undefined,
        isLoading: true,
        t: getRuta55Copy('en'),
        lang: 'en',
        isFavorite: false,
        onToggleFavorite: () => {},
        onBack: () => {},
      })
    );
    expect(loadingHtmlEn).toContain('Loading program…');
    expect(loadingHtmlEn).not.toContain('Program not found');
  });

  it('matches US-50+DC federal programs when filtering Pennsylvania (PA) and labels them clearly as 50 states + D.C.', () => {
    const sheet50States = {
      Programs: [
        {
          program_id: 'RET',
          category_es: 'Retiro e ingresos',
          name_official: 'Social Security Retirement',
          summary_es: 'Beneficios federales de retiro.',
          summary_en: 'Federal retirement benefits.',
          allowed_jurisdictions: 'US-50+DC, PR',
          review_status: 'APROBADO',
          start_url: 'https://www.ssa.gov/retirement',
        },
      ],
      Locations: [
        {
          program_id: 'RET',
          jurisdiction: 'US-50+DC',
          scope: 'Federal (50 estados + D.C.)',
          applications: 'Abiertas',
        },
        {
          program_id: 'RET',
          jurisdiction: 'PR',
          scope: 'Puerto Rico',
          applications: 'Abiertas',
        },
      ],
    };

    const out = normalizeRuta55PayloadWithDiagnostics(sheet50States, 'production');
    expect(out.programs).toHaveLength(1);
    const paResults = filterAndSortPrograms(
      out.programs,
      { ...DEFAULT_QUICK_FILTERS, jurisdiction: 'PA' },
      'production',
      'es'
    );
    expect(paResults).toHaveLength(1);
    expect(getJurisdictionCoverageStatus(out.programs, 'PA', 'production').level).toBe('partial');

    const cardEs = renderToStaticMarkup(
      React.createElement(ProgramCard, {
        program: paResults[0],
        t: getRuta55Copy('es'),
        lang: 'es',
        selectedJurisdiction: 'PA',
        isFavorite: false,
        onToggleFavorite: () => {},
        onOpenDetail: () => {},
      })
    );
    expect(cardEs).toContain('50 estados + D.C.');

    const cardEn = renderToStaticMarkup(
      React.createElement(ProgramCard, {
        program: paResults[0],
        t: getRuta55Copy('en'),
        lang: 'en',
        selectedJurisdiction: 'PA',
        isFavorite: false,
        onToggleFavorite: () => {},
        onOpenDetail: () => {},
      })
    );
    expect(cardEn).toContain('All 50 states + D.C.');
  });

  it('isolates the 11 new NY/NJ/TX programs (PEP-021) strictly to their respective states without code changes', () => {
    const nyNjTxPayload = {
      Programs: [
        { program_id: 'NY-EPIC', category_es: 'Medicamentos y salud', name_official: 'EPIC', summary_es: 'NY EPIC', summary_en: 'NY EPIC', review_status: 'APROBADO', start_url: 'https://www.health.ny.gov/health_care/epic/' },
        { program_id: 'NY-NYC-SCRIE', category_es: 'Vivienda', name_official: 'SCRIE', summary_es: 'NYC SCRIE', summary_en: 'NYC SCRIE', review_status: 'APROBADO_CON_OBSERVACIONES', public_observation_es: 'No paga atrasos.', public_observation_en: 'Does not pay arrears.', start_url: 'https://www.nyc.gov/site/rentfreeze/apply/rent-freeze-program-updates.page' },
        { program_id: 'NY-MTA-REDUCED-FARE', category_es: 'Transporte', name_official: 'MTA', summary_es: 'MTA', summary_en: 'MTA', review_status: 'APROBADO_CON_OBSERVACIONES', public_observation_es: 'Presencial o correo.', public_observation_en: 'In person or mail.', start_url: 'https://www.mta.info/fares-tolls/subway-bus/reduced-fare' },
        { program_id: 'NY-NYC-SCHE', category_es: 'Vivienda', name_official: 'SCHE', summary_es: 'NYC SCHE', summary_en: 'NYC SCHE', review_status: 'APROBADO_CON_OBSERVACIONES', public_observation_es: 'No es efectivo.', public_observation_en: 'Not cash.', start_url: 'https://www.nyc.gov/site/finance/property/landlords-sche.page' },
        { program_id: 'NJ-PAAD', category_es: 'Medicamentos y salud', name_official: 'PAAD', summary_es: 'NJ PAAD', summary_en: 'NJ PAAD', review_status: 'APROBADO_CON_OBSERVACIONES', public_observation_es: 'Requiere Parte D.', public_observation_en: 'Requires Part D.', start_url: 'https://www.nj.gov/humanservices/doas/assistance/njsave/' },
        { program_id: 'NJ-LIFELINE-UTILITY', category_es: 'Energía y agua', name_official: 'Lifeline Utility', summary_es: 'NJ Lifeline', summary_en: 'NJ Lifeline', review_status: 'APROBADO', start_url: 'https://www.nj.gov/humanservices/doas/services/l-p/lifeline-utility/' },
        { program_id: 'NJ-TRANSIT-REDUCED-FARE', category_es: 'Transporte', name_official: 'NJ TRANSIT', summary_es: 'NJ TRANSIT', summary_en: 'NJ TRANSIT', review_status: 'APROBADO', start_url: 'https://www.njtransit.com/seniors' },
        { program_id: 'TX-HOMESTEAD-65-DISABILITY', category_es: 'Vivienda', name_official: 'TX Homestead', summary_es: 'TX Homestead', summary_en: 'TX Homestead', review_status: 'APROBADO_CON_OBSERVACIONES', public_observation_es: 'No es efectivo.', public_observation_en: 'Not cash.', start_url: 'https://comptroller.texas.gov/taxes/property-tax/exemptions/' },
        { program_id: 'TX-HARRIS-HEALTH-FAP', category_es: 'Medicamentos y salud', name_official: 'Harris Health', summary_es: 'Harris Health', summary_en: 'Harris Health', review_status: 'APROBADO_CON_OBSERVACIONES', public_observation_es: 'Solo condado Harris.', public_observation_en: 'Harris County only.', start_url: 'https://www.harrishealth.org/access-care-hh/eligibility' },
        { program_id: 'TX-KIDNEY-HEALTH-CARE', category_es: 'Medicamentos y salud', name_official: 'Kidney Health Care', summary_es: 'TX KHC', summary_en: 'TX KHC', review_status: 'APROBADO_CON_OBSERVACIONES', public_observation_es: 'Vía trabajador social.', public_observation_en: 'Via social worker.', start_url: 'https://www.hhs.texas.gov/services/health/chronic-kidney-disease/kidney-health-care' },
        { program_id: 'TX-HOUSTON-METRO-SENIOR', category_es: 'Transporte', name_official: 'Houston METRO', summary_es: 'Houston METRO', summary_en: 'Houston METRO', review_status: 'APROBADO', start_url: 'https://www.ridemetro.org/fares/all-about-fares' },
      ],
      Locations: [
        { program_id: 'NY-EPIC', jurisdiction: 'NY', scope: 'REFERENCIA_LOCAL', applications: 'TODO_EL_AÑO' },
        { program_id: 'NY-NYC-SCRIE', jurisdiction: 'NY', scope: 'REFERENCIA_LOCAL', applications: 'SOLICITUD_CONTINUA' },
        { program_id: 'NY-MTA-REDUCED-FARE', jurisdiction: 'NY', scope: 'REFERENCIA_LOCAL', applications: 'SOLICITUD_CONTINUA' },
        { program_id: 'NY-NYC-SCHE', jurisdiction: 'NY', scope: 'REFERENCIA_LOCAL', applications: 'SEGÚN_PERÍODO' },
        { program_id: 'NJ-PAAD', jurisdiction: 'NJ', scope: 'REFERENCIA_LOCAL', applications: 'SOLICITUD_CONTINUA' },
        { program_id: 'NJ-LIFELINE-UTILITY', jurisdiction: 'NJ', scope: 'REFERENCIA_LOCAL', applications: 'SOLICITUD_CONTINUA' },
        { program_id: 'NJ-TRANSIT-REDUCED-FARE', jurisdiction: 'NJ', scope: 'REFERENCIA_LOCAL', applications: 'SOLICITUD_CONTINUA' },
        { program_id: 'TX-HOMESTEAD-65-DISABILITY', jurisdiction: 'TX', scope: 'REFERENCIA_LOCAL', applications: 'SOLICITUD_CONTINUA' },
        { program_id: 'TX-HARRIS-HEALTH-FAP', jurisdiction: 'TX', scope: 'REFERENCIA_LOCAL', applications: 'SOLICITUD_CONTINUA' },
        { program_id: 'TX-KIDNEY-HEALTH-CARE', jurisdiction: 'TX', scope: 'REFERENCIA_LOCAL', applications: 'SOLICITUD_CONTINUA' },
        { program_id: 'TX-HOUSTON-METRO-SENIOR', jurisdiction: 'TX', scope: 'REFERENCIA_LOCAL', applications: 'SOLICITUD_CONTINUA' },
      ],
    };

    const out = normalizeRuta55PayloadWithDiagnostics(nyNjTxPayload, 'production');
    expect(out.programs).toHaveLength(11);

    const nyIds = filterAndSortPrograms(out.programs, { ...DEFAULT_QUICK_FILTERS, jurisdiction: 'NY' }, 'production', 'es').map((p) => p.programId).sort();
    expect(nyIds).toEqual(['NY-EPIC', 'NY-MTA-REDUCED-FARE', 'NY-NYC-SCHE', 'NY-NYC-SCRIE']);

    const njIds = filterAndSortPrograms(out.programs, { ...DEFAULT_QUICK_FILTERS, jurisdiction: 'NJ' }, 'production', 'es').map((p) => p.programId).sort();
    expect(njIds).toEqual(['NJ-LIFELINE-UTILITY', 'NJ-PAAD', 'NJ-TRANSIT-REDUCED-FARE']);

    const txIds = filterAndSortPrograms(out.programs, { ...DEFAULT_QUICK_FILTERS, jurisdiction: 'TX' }, 'production', 'es').map((p) => p.programId).sort();
    expect(txIds).toEqual(['TX-HARRIS-HEALTH-FAP', 'TX-HOMESTEAD-65-DISABILITY', 'TX-HOUSTON-METRO-SENIOR', 'TX-KIDNEY-HEALTH-CARE']);

    // Zero leakage to FL, PR, or PA
    expect(filterAndSortPrograms(out.programs, { ...DEFAULT_QUICK_FILTERS, jurisdiction: 'FL' }, 'production', 'es')).toHaveLength(0);
    expect(filterAndSortPrograms(out.programs, { ...DEFAULT_QUICK_FILTERS, jurisdiction: 'PR' }, 'production', 'es')).toHaveLength(0);
    expect(filterAndSortPrograms(out.programs, { ...DEFAULT_QUICK_FILTERS, jurisdiction: 'PA' }, 'production', 'es')).toHaveLength(0);
  });
});
