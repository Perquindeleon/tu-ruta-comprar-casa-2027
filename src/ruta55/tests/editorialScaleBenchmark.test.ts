import { describe, expect, it } from 'vitest';
import { handleRuta55IntakeRequest } from '../../../functions/api/ruta55/intake';
import { handleRuta55StatsRequest } from '../../../functions/api/ruta55/stats';
import { normalizeRuta55PayloadWithDiagnostics } from '../../../functions/lib/ruta55/normalizer';
import { handleSitemapXml } from '../../../functions/sitemap.xml';
import { DEFAULT_QUICK_FILTERS, RUTA55_CONFIG } from '../data/config';
import simulationPayload from '../data/editorialLaunchSimulation.json';
import { buildCleanProgramShareUrl } from '../utils/share';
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

  it('proves only 2 of 9 candidate programs pass production filter without public_observation_es column', () => {
    const nineIdsWithoutObservationCols = [
      { program_id: 'SHIP', review_status: 'APROBADO', name_official: 'SHIP', summary_es: 'Orientación', start_url: 'https://www.shiphelp.org' },
      { program_id: 'RET', review_status: 'APROBADO', name_official: 'RET', summary_es: 'Jubilación', start_url: 'https://www.ssa.gov' },
      { program_id: 'SNAP', review_status: 'APROBADO_CON_OBSERVACIONES', name_official: 'SNAP', summary_es: 'Alimentos', start_url: 'https://myaccess.myflfamilies.com' },
      { program_id: 'OAA_MEALS', review_status: 'APROBADO_CON_OBSERVACIONES', name_official: 'OAA_MEALS', summary_es: 'Comidas', start_url: 'https://osceolagenerations.org' },
      { program_id: 'SSDI', review_status: 'APROBADO_CON_OBSERVACIONES', name_official: 'SSDI', summary_es: 'Incapacidad', start_url: 'https://www.ssa.gov/disability' },
      { program_id: 'LIFE', review_status: 'APROBADO_CON_OBSERVACIONES', name_official: 'LIFE', summary_es: 'Lifeline', start_url: 'https://www.lifelinesupport.org' },
      { program_id: 'PASS', review_status: 'APROBADO_CON_OBSERVACIONES', name_official: 'PASS', summary_es: 'Senior Pass', start_url: 'https://www.nps.gov' },
      { program_id: 'SURV', review_status: 'APROBADO_CON_OBSERVACIONES', name_official: 'SURV', summary_es: 'Sobrevivientes', start_url: 'https://www.ssa.gov/survivor' },
      { program_id: 'MEDICARE', review_status: 'APROBADO_CON_OBSERVACIONES', name_official: 'MEDICARE', summary_es: 'Medicare', start_url: 'https://www.medicare.gov' },
    ];
    const nineLocations = nineIdsWithoutObservationCols.map((p) => ({
      program_id: p.program_id,
      jurisdiction: 'FL',
      scope: 'Estatal',
      applications: 'Abiertas',
    }));
    const withoutCols = normalizeRuta55PayloadWithDiagnostics(
      { Programs: nineIdsWithoutObservationCols, Locations: nineLocations },
      'production'
    );
    expect(withoutCols.programs.map((p) => p.programId)).toEqual(['SHIP', 'RET']);

    const withCols = normalizeRuta55PayloadWithDiagnostics(
      {
        Programs: nineIdsWithoutObservationCols.map((r) => ({
          ...r,
          public_observation_es: 'Sujeto a verificación oficial',
          public_observation_en: 'Subject to official verification',
        })),
        Locations: nineLocations,
      },
      'production'
    );
    expect(withCols.programs).toHaveLength(9);
    expect(withCols.programs.find((p) => p.programId === 'SNAP')?.publicObservationEn).toBe(
      'Subject to official verification'
    );
  });

  it('handles >1,000 rows per table (1,200 rows) without truncating relations', () => {
    const count = 1200;
    const Programs = Array.from({ length: count }, (_, i) => ({
      program_id: `ROW_${i + 1}`,
      category_es: 'Energía y agua',
      name_official: `Program ${i + 1}`,
      summary_es: `Resumen ${i + 1}`,
      source_ids: `SRC_${i + 1}`,
      review_status: 'APROBADO',
    }));
    const Locations = Array.from({ length: count }, (_, i) => ({
      program_id: `ROW_${i + 1}`,
      jurisdiction: 'FL',
      scope: 'Estatal',
      applications: 'Abiertas',
    }));
    const Sources = Array.from({ length: count }, (_, i) => ({
      source_id: `SRC_${i + 1}`,
      source_url: `https://example.gov/${i + 1}`,
      title: `Source ${i + 1}`,
    }));
    const Program_Guides = Array.from({ length: count }, (_, i) => ({
      program_id: `ROW_${i + 1}`,
      jurisdiction: 'FL',
      section_key: '01_BENEFIT',
      title_es: 'Beneficio',
      body_es: 'Detalle',
      section_review: 'APROBADO',
    }));

    const out = normalizeRuta55PayloadWithDiagnostics(
      { Programs, Locations, Sources, Program_Guides },
      'production'
    );
    expect(out.programs).toHaveLength(1200);
    expect(out.programs[1199]?.locations).toHaveLength(1);
    expect(out.programs[1199]?.sources).toHaveLength(1);
    expect(out.programs[1199]?.guideSections).toHaveLength(1);
  });

  it('requires real RUTA55_DB and AES-GCM encryption when forms are enabled, and records real D1 stats', async () => {
    // Missing DB must return 503, NEVER stored:true
    const noDbRes = await handleRuta55IntakeRequest(
      new Request('https://example.com/api/ruta55/intake', {
        method: 'POST',
        body: JSON.stringify({ kind: 'missing_help', message: 'Ayuda dental en Tampa' }),
      }),
      { RUTA55_FORMS_ENABLED: 'true' }
    );
    expect(noDbRes.status).toBe(503);

    const writtenRows: Array<{ sql: string; args: unknown[] }> = [];
    const statsRows: Array<{ stat_date: string; metric_type: string; metric_key: string; count: number }> = [];
    const mockDb = {
      prepare: (sql: string) => ({
        bind: (...args: unknown[]) => ({
          run: async () => {
            writtenRows.push({ sql, args });
            if (sql.includes('ruta55_stats_daily')) {
              statsRows.push({
                stat_date: String(args[0]),
                metric_type: String(args[1]),
                metric_key: String(args[2]),
                count: 1,
              });
            }
            return { success: true, meta: { changes: 1 } };
          },
          first: async <T,>() => null as T | null,
          all: async <T,>() => ({ results: statsRows as unknown as T[] }),
        }),
      }),
    };

    const alertRes = await handleRuta55IntakeRequest(
      new Request('https://example.com/api/ruta55/intake', {
        method: 'POST',
        body: JSON.stringify({
          kind: 'alert_subscription',
          email: 'usuario@ejemplo.com',
          jurisdiction: 'FL',
          consentGranted: true,
        }),
      }),
      {
        RUTA55_FORMS_ENABLED: 'true',
        RUTA55_EMAIL_ENCRYPTION_KEY: 'test-encryption-secret-32-bytes-key!',
        RUTA55_DB: mockDb,
      }
    );
    expect(alertRes.status).toBe(201);
    const alertInsert = writtenRows.find((r) => r.sql.includes('ruta55_alert_subscribers'));
    expect(alertInsert).toBeDefined();
    // Email stored in email_encrypted must be AES-GCM v1:..., never plaintext
    expect(String(alertInsert?.args[2])).toMatch(/^v1:/);
    expect(String(alertInsert?.args[2])).not.toContain('usuario@ejemplo.com');

    const postStat = await handleRuta55StatsRequest(
      new Request('http://127.0.0.1/api/ruta55/stats', {
        method: 'POST',
        body: JSON.stringify({ metricType: 'pdf_download', metricKey: 'SNAP', statDate: '2026-12-15' }),
      }),
      { RUTA55_STATS_ENABLED: 'true', RUTA55_DB: mockDb }
    );
    expect(postStat.status).toBe(201);

    const getStats = await handleRuta55StatsRequest(
      new Request('http://127.0.0.1/api/ruta55/stats?period=week&from=2026-12-10&to=2026-12-15'),
      { RUTA55_STATS_ENABLED: 'true', RUTA55_DB: mockDb }
    );
    const statsJson = (await getStats.json()) as {
      collectionActive: boolean;
      metrics: { pdfDownloads: number };
    };
    expect(statsJson.collectionActive).toBe(true);
    expect(statsJson.metrics.pdfDownloads).toBe(1);
  });

  it('passes all 9 candidates using real Google Sheets O/P columns and prioritizes FL territorial SNAP fields', () => {
    const out = normalizeRuta55PayloadWithDiagnostics(
      simulationPayload as unknown as Parameters<typeof normalizeRuta55PayloadWithDiagnostics>[0],
      'production'
    );
    expect(out.programs).toHaveLength(9);

    const snap = out.programs.find((p) => p.programId === 'SNAP')!;
    expect(snap).toBeDefined();
    expect(snap.firstStepEs.toLowerCase()).toContain('myaccess');
    expect(snap.firstStepEs.toLowerCase()).not.toContain('puerto rico');
    expect(snap.startUrl).toContain('myflfamilies.com');
    expect(buildCleanProgramShareUrl('SNAP')).toBe(`${RUTA55_CONFIG.publicOrigin}/tu-ruta-55/programa/SNAP`);
  });
});
