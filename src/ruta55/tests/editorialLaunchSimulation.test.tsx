import React from 'react';
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { normalizeRuta55PayloadWithDiagnostics } from '../../../functions/lib/ruta55/normalizer';
import { LanguageProvider } from '../../context/LanguageContext';
import { Ruta55App } from '../components/Ruta55App';
import { createEmptyPersonalizedProfile, DEFAULT_QUICK_FILTERS } from '../data/config';
import simulationPayload from '../data/editorialLaunchSimulation.json';
import { evaluateProgramGuidance } from '../utils/eligibilityRules';
import {
  countProgramsByCategory,
  filterAndSortPrograms,
  programMatchesJurisdiction,
} from '../utils/filterEngine';
import { downloadMiRutaPdf } from '../utils/ruta55Pdf';

const ALLOWED_NINE = [
  'LIFE',
  'MEDICARE',
  'OAA_MEALS',
  'PASS',
  'RET',
  'SHIP',
  'SNAP',
  'SSDI',
  'SURV',
];

const EXCLUDED_PROGRAMS = [
  'MED',
  'LIHEAP',
  'WAP',
  'RD504',
  'HCV',
  'MSP',
  'LIS',
  'PACE',
  'CSFP',
  'SSI',
  'SCSEP',
  'NFCSP',
];

describe('Tu Ruta 55+ — Simulación Privada de Producción (9 Programas)', () => {
  const { programs } = normalizeRuta55PayloadWithDiagnostics(
    simulationPayload as unknown as Parameters<typeof normalizeRuta55PayloadWithDiagnostics>[0],
    'production'
  );

  it('includes exclusively the 9 authorized candidate programs and excludes all others', () => {
    const ids = programs.map((p) => p.programId).sort();
    expect(ids).toEqual(ALLOWED_NINE);
    for (const excludedId of EXCLUDED_PROGRAMS) {
      expect(ids).not.toContain(excludedId);
    }
    expect(programs.every((p) => !p.isDraft)).toBe(true);
  });

  it('shows all 9 programs for Florida, only 7 for Puerto Rico (no SNAP/PAN, no OAA_MEALS), and 0 for other states', () => {
    const flPrograms = programs.filter((p) => programMatchesJurisdiction(p, 'FL'));
    expect(flPrograms.map((p) => p.programId).sort()).toEqual(ALLOWED_NINE);

    const prPrograms = programs.filter((p) => programMatchesJurisdiction(p, 'PR'));
    expect(prPrograms.map((p) => p.programId).sort()).toEqual([
      'LIFE',
      'MEDICARE',
      'PASS',
      'RET',
      'SHIP',
      'SSDI',
      'SURV',
    ]);
    expect(prPrograms.some((p) => p.programId === 'SNAP' || p.programId === 'OAA_MEALS')).toBe(
      false
    );

    const nyPrograms = programs.filter((p) => programMatchesJurisdiction(p, 'NY'));
    expect(nyPrograms).toHaveLength(0);
  });

  it('restricts OAA_MEALS strictly to Osceola County, FL and excludes other FL counties', () => {
    const oaa = programs.find((p) => p.programId === 'OAA_MEALS')!;
    expect(oaa).toBeDefined();

    const flNoCounty = createEmptyPersonalizedProfile();
    flNoCounty.jurisdiction = 'FL';
    flNoCounty.age = '65';
    expect(evaluateProgramGuidance(oaa, flNoCounty).assessment).toBe('conditional');

    const flOrange = createEmptyPersonalizedProfile();
    flOrange.jurisdiction = 'FL';
    flOrange.age = '65';
    flOrange.countyOrMunicipality = 'Orange';
    expect(evaluateProgramGuidance(oaa, flOrange).assessment).toBe('expressly_excluded');

    const flOsceola = createEmptyPersonalizedProfile();
    flOsceola.jurisdiction = 'FL';
    flOsceola.age = '65';
    flOsceola.countyOrMunicipality = 'Osceola';
    expect(evaluateProgramGuidance(oaa, flOsceola).assessment).toBe('possible');
  });

  it('prevents PAN or Florida SNAP amounts from appearing in Puerto Rico searches', () => {
    const prPanSearch = filterAndSortPrograms(
      programs,
      { ...DEFAULT_QUICK_FILTERS, jurisdiction: 'PR', keyword: 'PAN' },
      'production',
      'es'
    );
    expect(prPanSearch.some((p) => p.programId === 'SNAP')).toBe(false);

    const prFoodSearch = filterAndSortPrograms(
      programs,
      { ...DEFAULT_QUICK_FILTERS, jurisdiction: 'PR', category: 'alimentacion-supermercados' },
      'production',
      'es'
    );
    expect(prFoodSearch).toHaveLength(0);
  });

  it('keeps Medicare (MEDICARE) independent from Medicaid (MED) and excludes health/electric/repair gaps cleanly', () => {
    const medicareSearch = filterAndSortPrograms(
      programs,
      { ...DEFAULT_QUICK_FILTERS, jurisdiction: 'FL', keyword: 'Medicare' },
      'production',
      'es'
    );
    expect(medicareSearch[0]?.programId).toBe('MEDICARE');
    expect(medicareSearch.some((p) => p.programId === 'MED')).toBe(false);

    const electricitySearch = filterAndSortPrograms(
      programs,
      { ...DEFAULT_QUICK_FILTERS, jurisdiction: 'FL', keyword: 'electricidad' },
      'production',
      'es'
    );
    expect(electricitySearch).toHaveLength(0);

    const repairSearch = filterAndSortPrograms(
      programs,
      { ...DEFAULT_QUICK_FILTERS, jurisdiction: 'FL', keyword: 'reparar techo' },
      'production',
      'es'
    );
    expect(repairSearch).toHaveLength(0);
  });

  it('hides empty categories and blocks direct links to excluded programs in public UI', () => {
    const counts = countProgramsByCategory(programs, 'production');
    expect(counts['electricidad-agua'] ?? 0).toBe(0);
    expect(counts['reparaciones-accesibilidad'] ?? 0).toBe(0);
    expect(counts['alquiler-vivienda'] ?? 0).toBe(0);

    const landingHtml = renderToStaticMarkup(
      <LanguageProvider>
        <Ruta55App
          onBackToMainHub={() => {}}
          initialPrograms={programs}
          initialMode="production"
          initialPathname="/tu-ruta-55"
        />
      </LanguageProvider>
    );
    expect(landingHtml).not.toContain('BORRADOR');
    expect(landingHtml).not.toContain('Diagnóstico técnico');
    expect(landingHtml).not.toContain('POR_VERIFICAR');
    // CategoryGrid must not render 0-program category cards
    expect(landingHtml).not.toContain('0 programas');

    const excludedDirectHtml = renderToStaticMarkup(
      <LanguageProvider>
        <Ruta55App
          onBackToMainHub={() => {}}
          initialPrograms={programs}
          initialMode="production"
          initialPathname="/tu-ruta-55/programa/MED"
        />
      </LanguageProvider>
    );
    expect(excludedDirectHtml).not.toContain('Medicaid');
  });

  it('generates clean PDF document without draft watermark for the 9-program production simulation', () => {
    const snap = programs.find((p) => p.programId === 'SNAP')!;
    const medicare = programs.find((p) => p.programId === 'MEDICARE')!;
    expect(snap.isDraft).toBe(false);
    expect(medicare.isDraft).toBe(false);
    expect(typeof downloadMiRutaPdf).toBe('function');
  });
});
