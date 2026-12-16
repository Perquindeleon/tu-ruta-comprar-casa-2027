import { describe, expect, it } from 'vitest';
import { handleRuta55IntakeRequest } from '../../../functions/api/ruta55/intake';
import { handleRuta55StatsRequest } from '../../../functions/api/ruta55/stats';
import { normalizeRuta55PayloadWithDiagnostics } from '../../../functions/lib/ruta55/normalizer';
import { handleSitemapXml } from '../../../functions/sitemap.xml';
import { DEFAULT_QUICK_FILTERS } from '../data/config';
import { countProgramsByCategory, filterAndSortPrograms } from '../utils/filterEngine';
import { humanizeAgeGuide } from '../utils/humanizeCodes';

function buildSyntheticSheetPayload(count: number) {
  const Programs = Array.from({ length: count }, (_, i) => ({
    program_id: `SCALE_${i + 1}`,
    category_es: i % 2 === 0 ? 'Energía y agua' : 'Medicamentos y salud',
    name_official: `Synthetic Scale Program ${i + 1}`,
    summary_es: `Resumen de asistencia ${i + 1} para personas mayores.`,
    summary_en: `Assistance summary ${i + 1} for older adults.`,
    review_status: i % 5 === 0 ? 'BORRADOR' : 'APROBADO',
    start_url: 'https://example.gov/apply',
    checked_on: '2026-12-15',
  }));
  const Locations = Array.from({ length: count }, (_, i) => ({
    program_id: `SCALE_${i + 1}`,
    jurisdiction: i % 3 === 0 ? 'PR' : 'FL',
    scope: 'Estatal',
    applications: 'Abiertas',
    checked_on: '2026-12-15',
  }));
  return { Programs, Locations };
}

describe('Tu Ruta 55+ — Scale (50/100/500/1000), New Programs, Intake, Stats & SEO', () => {
  it('recognizes FL-FPL-CARE-TO-SHARE and FL-RX-CONNECTS dynamically and maps categories cleanly', () => {
    const out = normalizeRuta55PayloadWithDiagnostics(
      {
        Programs: [
          {
            program_id: 'FL-FPL-CARE-TO-SHARE',
            category_es: 'Energía y agua',
            name_official: 'FPL Care To Share',
            summary_es: 'Ayuda de emergencia para factura eléctrica.',
            review_status: 'BORRADOR',
          },
          {
            program_id: 'FL-RX-CONNECTS',
            category_es: 'Medicamentos y salud',
            name_official: 'Florida Rx Connects – Prescription Drug Donation Repository Program',
            summary_es: 'Acceso a medicamentos recetados donados.',
            review_status: 'BORRADOR',
          },
          {
            program_id: 'REJECTED_SAMPLE',
            category_es: 'Alimentación',
            name_official: 'Rejected Item',
            review_status: 'RECHAZADO',
          },
        ],
      },
      'preview'
    );
    expect(out.programs.find((p) => p.programId === 'FL-FPL-CARE-TO-SHARE')?.categorySlug).toBe(
      'servicios-basicos'
    );
    expect(out.programs.find((p) => p.programId === 'FL-RX-CONNECTS')?.categorySlug).toBe(
      'medicamentos-vision-dental'
    );

    const prod = normalizeRuta55PayloadWithDiagnostics(
      {
        Programs: [
          {
            program_id: 'REJECTED_SAMPLE',
            category_es: 'Alimentación',
            name_official: 'Rejected Item',
            review_status: 'RECHAZADO',
          },
        ],
      },
      'production'
    );
    expect(prod.programs).toHaveLength(0);
  });

  it('humanizes "Hogar" age guide cleanly instead of showing raw internal text', () => {
    expect(humanizeAgeGuide('Hogar', 'es')).toBe('Todas las edades (según reglas del hogar)');
    expect(humanizeAgeGuide('Hogar', 'en')).toBe('All ages (based on household rules)');
  });

  it('benchmarks normalization, filtering, sorting, and category counts at 50, 100, 500, and 1,000 programs', () => {
    for (const size of [50, 100, 500, 1000]) {
      const raw = buildSyntheticSheetPayload(size);
      const t0 = performance.now();
      const { programs } = normalizeRuta55PayloadWithDiagnostics(raw, 'production');
      const filtered = filterAndSortPrograms(
        programs,
        { ...DEFAULT_QUICK_FILTERS, jurisdiction: 'FL', keyword: 'asistencia' },
        'production',
        'es'
      );
      const counts = countProgramsByCategory(programs, 'production');
      const elapsedMs = performance.now() - t0;

      expect(programs.length).toBe(Math.round(size * 0.8));
      expect(filtered.length).toBeGreaterThan(0);
      expect(Object.values(counts).reduce((a, b) => a + b, 0)).toBe(programs.length);
      expect(elapsedMs).toBeLessThan(1500);
    }
  });

  it('validates intake forms, blocks spam honeypot, enforces consent, and respects privacy gate', async () => {
    const spamRes = await handleRuta55IntakeRequest(
      new Request('https://example.com/api/ruta55/intake', {
        method: 'POST',
        body: JSON.stringify({ kind: 'missing_help', message: 'test', honeypot: 'bot' }),
      }),
      {}
    );
    expect(((await spamRes.json()) as { accepted?: boolean }).accepted).toBe(false);

    const noConsentRes = await handleRuta55IntakeRequest(
      new Request('https://example.com/api/ruta55/intake', {
        method: 'POST',
        body: JSON.stringify({
          kind: 'alert_subscription',
          email: 'test@example.com',
          consentGranted: false,
        }),
      }),
      {}
    );
    expect(noConsentRes.status).toBe(400);

    const validRes = await handleRuta55IntakeRequest(
      new Request('https://example.com/api/ruta55/intake', {
        method: 'POST',
        body: JSON.stringify({
          kind: 'alert_subscription',
          email: 'test@example.com',
          jurisdiction: 'FL',
          consentGranted: true,
        }),
      }),
      { RUTA55_FORMS_ENABLED: 'false' }
    );
    const validJson = (await validRes.json()) as { stored: boolean; status: string };
    expect(validRes.status).toBe(200);
    expect(validJson.stored).toBe(false);
    expect(validJson.status).toBe('pending_privacy_approval');
  });

  it('protects private stats endpoint against anonymous public access and generates clean sitemap.xml', async () => {
    const anonStats = await handleRuta55StatsRequest(
      new Request('https://tu-ruta-comprar-casa-2027.pages.dev/api/ruta55/stats'),
      { RUTA55_CF_ACCESS_ENABLED: 'true' }
    );
    expect(anonStats.status).toBe(403);

    const sitemapRes = await handleSitemapXml(
      new Request('https://tu-ruta-comprar-casa-2027.pages.dev/sitemap.xml'),
      { RUTA55_PUBLICATION_ENABLED: 'false' }
    );
    expect(sitemapRes.status).toBe(200);
    const xml = await sitemapRes.text();
    expect(xml).toContain('/tu-ruta-55');
    expect(xml).not.toContain('/tu-ruta-55/admin');
    expect(xml).not.toContain('/tu-ruta-55/programa/');
  });
});
