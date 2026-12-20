import React from 'react';
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { LanguageProvider } from '../../context/LanguageContext';
import { normalizeRuta55PayloadWithDiagnostics as normalize } from '../../../functions/lib/ruta55/normalizer';
import { getPreviewSimulationPayload } from '../../../functions/lib/ruta55/previewSimulation';
import raw from '../data/phase20ModalidadASimulation.json';
import { DEFAULT_QUICK_FILTERS } from '../data/config';
import { filterAndSortPrograms } from '../utils/filterEngine';
import { getRuta55Copy } from '../i18n/translations';
import { ProgramCard } from '../components/ProgramCard';
import { ProgramDetailPage } from '../pages/ProgramDetailPage';
import { readRuta55Territory, setRuta55Territory } from '../utils/routing';
import { buildCleanProgramShareUrl } from '../utils/share';
import { programForJurisdiction, SNAP_DIRECTORY } from '../utils/programTitles';

for (const mode of ['preview', 'production'] as const) {
  const { programs } = normalize(raw as unknown as Parameters<typeof normalize>[0], mode);
  for (const lang of ['es', 'en'] as const) {
    describe(`${mode} SNAP / PAN ${lang}`, () => {
      it.each(['FL', 'NY', 'NJ', 'TX', 'CA', 'PR'])('scopes search, card and detail to %s', code => {
        const program = filterAndSortPrograms(programs, {
          ...DEFAULT_QUICK_FILTERS, jurisdiction: code, keyword: 'SNAP',
        }, mode, lang).find(p => p.programId === 'SNAP');
        if (mode === 'production' && code !== 'FL') {
          expect(program).toBeUndefined();
          return;
        }
        expect(program).toBeDefined();
        const props = { program: program!, lang, t: getRuta55Copy(lang), selectedJurisdiction: code,
          isFavorite: false, onToggleFavorite: () => {} };
        const render = (node: React.ReactNode) => renderToStaticMarkup(
          <LanguageProvider initialLang={lang}>{node}</LanguageProvider>
        );
        const card = render(<ProgramCard {...props} onOpenDetail={() => {}} />);
        const detail = render(<ProgramDetailPage {...props} onBack={() => {}} onSelectJurisdiction={() => {}} />);
        const shared = new URL(buildCleanProgramShareUrl(program!.programId, code));
        expect(readRuta55Territory(shared.search)).toBe(code);
        const searchParams = new URLSearchParams('preview=1');
        setRuta55Territory(searchParams, readRuta55Territory(shared.search));
        expect(readRuta55Territory(searchParams.toString())).toBe(code);
        expect(searchParams.get('preview')).toBe('1');
        expect(detail).toContain(`value="${code}" selected=""`);
        for (const html of [card, detail.replace(/<select[\s\S]*?<\/select>/g, '')]) {
          if (code === 'FL') {
            expect(html).toMatch(/MyACCESS|DCF/i);
            expect(html).not.toMatch(/Puerto Rico (usa PAN y su propia tabla|uses PAN and its own table)/i);
          }
          else expect(html).not.toMatch(/MyACCESS|\bDCF\b|myflfamilies/i);
          if (code === 'PR') expect(html).toContain('ADSEF');
          else if (code !== 'FL') {
            expect(html).not.toMatch(/Florida|ADSEF/i);
            expect(html).toContain('USDA');
          }
        }
        if (code === 'PR') expect(detail).toContain('adsef.pr.gov');
        else if (code !== 'FL') expect(detail).toContain(SNAP_DIRECTORY);
      });
    });
  }
  it(`${mode} does not substitute FL locations for other covered states`, () => {
    for (const p of programs.filter(p => p.locations.some(l => l.jurisdiction === 'US-50+DC'))) {
      expect(programForJurisdiction(p, 'NY').locations.some(l => l.jurisdiction === 'FL')).toBe(false);
    }
  });
}

it('exposes federal SNAP without PAN only when the national scope is explicitly authorized', () => {
  const { programs } = normalize(getPreviewSimulationPayload('localhost'), 'production');
  const snap = programs.find(program => program.programId === 'SNAP')!;
  for (const jurisdiction of ['NY', 'NJ', 'TX', 'CA']) {
    expect(programForJurisdiction(snap, jurisdiction).startUrl).toBe(SNAP_DIRECTORY);
    expect(filterAndSortPrograms(programs, { ...DEFAULT_QUICK_FILTERS, jurisdiction }, 'production', 'es')).toContain(snap);
  }
  expect(filterAndSortPrograms(programs, { ...DEFAULT_QUICK_FILTERS, jurisdiction: 'PR' }, 'production', 'es')).not.toContain(snap);
  expect(snap.guideSections?.every(guide => guide.guideVariant === 'SNAP_FL')).toBe(true);
});

it('drops invalid territory values and preserves unrelated navigation parameters', () => {
  const params = new URLSearchParams('preview=1&territory=NY');
  setRuta55Territory(params, 'invalid');
  expect(params.toString()).toBe('preview=1');
  expect(readRuta55Territory('?territory=invalid')).toBe('');
});
