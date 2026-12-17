import { describe, expect, it } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PerquinBrandHomePage } from '../../components/PerquinBrandHomePage';
import { resolveAppRoute } from '../../portal/utils/routing';
import { normalizeRuta55PayloadWithDiagnostics } from '../../../functions/lib/ruta55/normalizer';
import { createEmptyPersonalizedProfile, DEFAULT_QUICK_FILTERS } from '../data/config';
import phase20SimPayload from '../data/phase20ModalidadASimulation.json';
import rawSimPayload from '../data/rawSheetLaunchSimulation.json';
import { evaluateProgramGuidance } from '../utils/eligibilityRules';
import {
  countProgramsByCategory,
  filterAndSortPrograms,
  programMatchesJurisdiction,
} from '../utils/filterEngine';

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
    expect(ids).toContain('REP-FL-005');
    expect(ids).toContain('MED-06-LILLY-CARES');
    expect(ids).not.toContain('FL-OSCEOLA-FHA');

    // Florida shows 13; Puerto Rico shows 8 (7 original + MED-06-LILLY-CARES); NY shows 0
    expect(out.programs.filter((p) => programMatchesJurisdiction(p, 'FL'))).toHaveLength(13);
    expect(out.programs.filter((p) => programMatchesJurisdiction(p, 'PR'))).toHaveLength(8);
    expect(out.programs.filter((p) => programMatchesJurisdiction(p, 'NY'))).toHaveLength(0);

    // Habitat (REP-FL-005) strictly Orange County, FL
    const habitat = out.programs.find((p) => p.programId === 'REP-FL-005')!;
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
    expect(html).toContain('/55');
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
});
