import React from 'react';
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { normalizeRuta55PayloadWithDiagnostics } from '../../../functions/lib/ruta55/normalizer';
import { LanguageProvider } from '../../context/LanguageContext';
import { Ruta55App } from '../components/Ruta55App';
import { createEmptyPersonalizedProfile, DEFAULT_QUICK_FILTERS } from '../data/config';
import rawSimPayload from '../data/rawSheetLaunchSimulation.json';
import { ProgramDetailPage } from '../pages/ProgramDetailPage';
import { getRuta55Copy } from '../i18n/translations';
import { evaluateProgramGuidance } from '../utils/eligibilityRules';
import { filterAndSortPrograms, programMatchesJurisdiction } from '../utils/filterEngine';
import {
  renderBilingualEmailTemplate,
  sendTransactionalEmail,
} from '../../../functions/lib/ruta55/emailService';
import { handleRuta55IntakeRequest } from '../../../functions/api/ruta55/intake';

describe('FASE 19 — Simulación Real (Copia íntegra sin pre-filtrar de Google Sheets)', () => {
  const { programs } = normalizeRuta55PayloadWithDiagnostics(
    rawSimPayload as unknown as Parameters<typeof normalizeRuta55PayloadWithDiagnostics>[0],
    'production'
  );

  it('keeps all 32 raw programs & 62 guides in input, but server outputs exclusively the 9 approved with territorial filtering', () => {
    expect(rawSimPayload.Programs.length).toBeGreaterThanOrEqual(32);
    expect(rawSimPayload.Program_Guides.length).toBe(62);

    const ids = programs.map((p) => p.programId).sort();
    expect(ids).toEqual([
      'LIFE',
      'MEDICARE',
      'OAA_MEALS',
      'PASS',
      'RET',
      'SHIP',
      'SNAP',
      'SSDI',
      'SURV',
    ]);

    const snap = programs.find((p) => p.programId === 'SNAP')!;
    // Even though raw Locations had US-50+DC, PR, and FL, server strips US-50+DC and PR!
    expect(snap.locations.map((l) => l.jurisdiction)).toEqual(['FL']);
    expect(snap.firstStepEs.toLowerCase()).toContain('myaccess');
    expect(snap.startUrl).toContain('myflfamilies.com');
    // Even though raw Program_Guides had 31 SNAP_FL + 31 PAN PR, only 19 approved SNAP_FL appear!
    expect(snap.guideSections).toHaveLength(19);
    expect(snap.guideSections?.every((g) => g.jurisdiction === 'FL')).toBe(true);
  });

  it('blocks BORRADOR guide sections even when the parent program is APROBADO', () => {
    const withDraftGuide = {
      ...rawSimPayload,
      Program_Guides: rawSimPayload.Program_Guides.map((g, idx) =>
        g.program_id === 'SNAP' && g.guide_variant === 'SNAP_FL' && idx === 0
          ? { ...g, section_review: 'BORRADOR' }
          : g
      ),
    };
    const out = normalizeRuta55PayloadWithDiagnostics(
      withDraftGuide as unknown as Parameters<typeof normalizeRuta55PayloadWithDiagnostics>[0],
      'production'
    );
    const snap = out.programs.find((p) => p.programId === 'SNAP')!;
    expect(snap.guideSections).toHaveLength(18);
  });

  it('tests all 8 scenarios: FL, PR, Osceola, other FL counties, NY, TX, NJ, and no location', () => {
    // 1. Florida -> 9 programs
    const fl = filterAndSortPrograms(
      programs,
      { ...DEFAULT_QUICK_FILTERS, jurisdiction: 'FL' },
      'production',
      'es'
    );
    expect(fl).toHaveLength(9);

    // 2. Puerto Rico -> 7 programs (no SNAP/PAN, no OAA_MEALS)
    const pr = filterAndSortPrograms(
      programs,
      { ...DEFAULT_QUICK_FILTERS, jurisdiction: 'PR' },
      'production',
      'es'
    );
    expect(pr.map((p) => p.programId).sort()).toEqual([
      'LIFE',
      'MEDICARE',
      'PASS',
      'RET',
      'SHIP',
      'SSDI',
      'SURV',
    ]);

    // 3. Osceola vs 4. Other FL counties (Miami-Dade / Orange)
    const oaa = programs.find((p) => p.programId === 'OAA_MEALS')!;
    const pOsceola = createEmptyPersonalizedProfile();
    pOsceola.jurisdiction = 'FL';
    pOsceola.age = '65';
    pOsceola.countyOrMunicipality = 'Osceola';
    expect(evaluateProgramGuidance(oaa, pOsceola).assessment).toBe('possible');

    const pMiami = createEmptyPersonalizedProfile();
    pMiami.jurisdiction = 'FL';
    pMiami.age = '65';
    pMiami.countyOrMunicipality = 'Miami-Dade';
    expect(evaluateProgramGuidance(oaa, pMiami).assessment).toBe('expressly_excluded');

    // 5. NY, 6. TX, 7. NJ -> 0 programs (because US-50+DC is stripped for this FL+PR launch)
    for (const st of ['NY', 'TX', 'NJ']) {
      expect(programs.filter((p) => programMatchesJurisdiction(p, st))).toHaveLength(0);
    }

    // 8. Sin ubicación seleccionada -> 9 programs, SNAP uses FL MyACCESS
    const noLoc = filterAndSortPrograms(programs, DEFAULT_QUICK_FILTERS, 'production', 'es');
    expect(noLoc).toHaveLength(9);
  });

  it('enforces Launch Mode A cleanly (hides intake forms/alerts) and supports ES/EN detail view', () => {
    const htmlHome = renderToStaticMarkup(
      <LanguageProvider>
        <Ruta55App
          onBackToMainHub={() => {}}
          initialPrograms={programs}
          initialMode="production"
          initialPathname="/tu-ruta-55/favoritos"
        />
      </LanguageProvider>
    );
    expect(htmlHome).not.toContain('Entérate cuando aparezcan nuevas ayudas');
    expect(htmlHome).not.toContain('BORRADOR');

    const snap = programs.find((p) => p.programId === 'SNAP')!;
    const detailEn = renderToStaticMarkup(
      <LanguageProvider>
        <ProgramDetailPage
          program={snap}
          t={getRuta55Copy('en')}
          lang="en"
          selectedJurisdiction="FL"
          isFavorite={false}
          onToggleFavorite={() => {}}
          onBack={() => {}}
        />
      </LanguageProvider>
    );
    expect(detailEn).toContain('Important editorial note:');
    expect(detailEn).toContain('MyACCESS');
  });

  it('verifies all 14 bilingual observations from real sheet structure and tests Resend + double opt-in', async () => {
    const obsPrograms = programs.filter(
      (p) => p.editorialStatus === 'APROBADO_CON_OBSERVACIONES'
    );
    expect(obsPrograms).toHaveLength(7);
    for (const p of obsPrograms) {
      expect(p.publicObservationEs && p.publicObservationEs.trim().length > 0).toBe(true);
      expect(p.publicObservationEn && p.publicObservationEn.trim().length > 0).toBe(true);
    }

    // Resend templates ES & EN
    const subEs = renderBilingualEmailTemplate('subscription_confirmation', 'es', {
      confirmUrl: 'https://perquindeleon.com/tu-ruta-55/confirm?t=abc',
      unsubscribeUrl: 'https://perquindeleon.com/tu-ruta-55/unsub',
    });
    expect(subEs.subject).toContain('Confirma');
    expect(subEs.html).toContain('doble confirmación');

    const alertEn = renderBilingualEmailTemplate('new_program_alert', 'en', {
      jurisdiction: 'FL',
      programTitles: ['LIHEAP — Energy Assistance'],
    });
    expect(alertEn.subject).toContain('FL');
    expect(alertEn.html).toContain('LIHEAP');

    // Never sends when RUTA55_EMAIL_ENABLED is false
    const disabledSend = await sendTransactionalEmail(
      { RUTA55_EMAIL_ENABLED: 'false' },
      { to: 'test@example.com', template: 'contact_confirmation', lang: 'es', params: {} }
    );
    expect(disabledSend.sent).toBe(false);
    expect(disabledSend.provider).toBe('disabled');

    // Double opt-in confirmation endpoint with synthetic DB
    const mockDb = {
      prepare: () => ({
        bind: () => ({
          run: async () => ({ success: true, meta: { changes: 1 } }),
          first: async () => null,
          all: async () => ({ results: [] }),
        }),
      }),
    };
    const confirmRes = await handleRuta55IntakeRequest(
      new Request('https://perquindeleon.com/api/ruta55/intake?confirm=1234567890abcdef1234'),
      { RUTA55_FORMS_ENABLED: 'true', RUTA55_DB: mockDb }
    );
    expect(confirmRes.status).toBe(200);
    const confirmJson = (await confirmRes.json()) as { confirmed: boolean; status: string };
    expect(confirmJson.confirmed).toBe(true);
    expect(confirmJson.status).toBe('active');
  });
});
