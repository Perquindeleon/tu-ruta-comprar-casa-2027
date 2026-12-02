import { beforeEach, describe, expect, it } from 'vitest';
import type {
  AdminProjectDetailResponse,
  AdminProjectsListResponse,
  AdminSessionResponse,
  CreateProjectResponse,
  CreateProposalResponse,
  IntakeFormPayload,
  ProposalStructuredContent,
  PublicProposalResponse,
  StartProductionResponse,
  SubmitFeedbackResponse,
} from '../portal/types.ts';
import { createAdminSessionToken } from '../../functions/lib/auth.ts';
import { createPortalRepository, createSqliteExecutor } from '../../functions/lib/db.ts';
import type { PortalEnv } from '../../functions/lib/env.ts';
import { MAX_INTAKE_ANSWER_LENGTH } from '../../functions/lib/validation.ts';
import { onRequest as catchallHandler } from '../../functions/api/[[catchall]].ts';
import { onRequestPost as loginHandler } from '../../functions/api/admin/login.ts';
import { onRequestPost as logoutHandler } from '../../functions/api/admin/logout.ts';
import {
  onRequest as projectsAdminFallback,
  onRequestGet as listProjectsHandler,
} from '../../functions/api/admin/projects.ts';
import { onRequestGet as getProjectDetailHandler } from '../../functions/api/admin/projects/[id].ts';
import { onRequestPost as createProposalHandler } from '../../functions/api/admin/projects/[id]/proposals.ts';
import { onRequestPost as attachPdfHandler } from '../../functions/api/admin/projects/[id]/proposals/[version]/pdf.ts';
import { onRequestPost as startProductionHandler } from '../../functions/api/admin/projects/[id]/start-production.ts';
import {
  onRequest as sessionFallback,
  onRequestGet as sessionHandler,
} from '../../functions/api/admin/session.ts';
import {
  onRequest as projectsFallback,
  onRequestPost as createProjectHandler,
} from '../../functions/api/projects.ts';
import { onRequestGet as getPublicProposalHandler } from '../../functions/api/proposals/[token].ts';
import { onRequestPost as submitFeedbackHandler } from '../../functions/api/proposals/[token]/feedback.ts';
import { onRequestGet as getProposalPdfHandler } from '../../functions/api/proposals/[token]/pdf.ts';
import { onRequestPost as sendPdfHandler } from '../../functions/api/send-pdf.ts';
import { createInMemoryD1, createPagesContext } from './helpers/d1TestHelper.ts';

const TEST_PASSWORD = 'perquin-pilot-password-2027';
const TEST_SECRET = 'super-secret-hmac-key-for-local-tests-32bytes';

function makeValidIntakePayload(overrides?: Partial<IntakeFormPayload>): IntakeFormPayload {
  return {
    clientSubmissionId: 'sub-initial-001',
    name: 'Camila Duarte',
    email: 'camila.duarte@realtysd.do',
    whatsapp: '+1 (809) 555-0199',
    answers: {
      marca: 'Duarte Living SD',
      ofertaPrioritaria: 'Apartamentos en Piantini y Naco desde USD 185,000',
      publico: 'Familias jóvenes y compradores dominicanos en el exterior',
      zona: 'Piantini, Naco y Evaristo Morales, Santo Domingo',
      presupuestoComprador: 'USD 185,000 - USD 320,000',
      pruebaConfianza: '42 cierres exitosos en Polígono Central desde 2021',
      tono: 'Cercano, claro, elegante y sin promesas exageradas',
      materiales: 'Fotos de 3 proyectos listos, logo SVG y 5 testimonios en video',
      accionPrincipal: 'Agendar llamada de calificación por WhatsApp',
      atencionContactos: 'Camila responde directo de 9am a 7pm',
      presupuestoProyecto: 'USD 400 - USD 600',
      aprobador: 'Camila Duarte (Directora Comercial)',
    },
    ...overrides,
  };
}

function makeValidProposalContent(versionLabel = 'v1'): ProposalStructuredContent {
  return {
    title: `Propuesta Piloto Web y Contenido — ${versionLabel}`,
    summary: `Estrategia digital enfocada en captar compradores calificados en Piantini y Naco (${versionLabel}).`,
    audience: 'Compradores de primera o segunda vivienda con ingreso familiar >= USD 4,500/mes.',
    positioning: 'Asesoría inmobiliaria transparente con números reales antes de reservar.',
    headline: 'Invierte en Piantini y Naco con claridad financiera desde el día uno',
    colors: ['#102C46', '#2B7A55', '#F8FAFC'],
    sections: {
      facts: [
        'Inventario prioritario en Piantini y Naco desde USD 185,000',
        '42 cierres verificados en Polígono Central',
      ],
      pending: ['Confirmar enlace final de WhatsApp Business'],
      pageOutline: [
        { section: 'Hero', purpose: 'Propuesta de valor y CTA principal a WhatsApp' },
        { section: 'Proyectos seleccionados', purpose: 'Mostrar rango de precios y zonas', notes: '3 fichas iniciales' },
        { section: 'Prueba social', purpose: 'Testimonios y cierres reales' },
      ],
      sampleScript: 'Si estás evaluando comprar en Piantini este año, revisa estos 3 números antes de separar.',
      sampleCaption: 'Guía rápida para separar con seguridad en Santo Domingo. Escríbenos por WhatsApp.',
    },
    reels: [
      {
        title: '3 errores al separar en plano en Naco',
        hook: 'Antes de transferir tu separación en Santo Domingo, mira esto.',
        description: 'Reel educativo de 45 segundos con checklist de verificación.',
      },
    ],
    scope: [
      'Landing page móvil enfocada en captación por WhatsApp',
      '3 guiones y captions de Reels adaptados al tono de la marca',
    ],
    schedule: {
      startCondition: 'Inicio al aprobar esta versión y recibir materiales base.',
      milestones: [
        { name: 'Arquitectura y copy', timing: 'Días 1-3' },
        { name: 'Entrega y ajustes finales', timing: 'Días 4-7' },
      ],
    },
    fees: {
      pilotPrice: 'USD 550',
      currency: 'USD',
      externalCosts: 'Dominio y pauta pagada corren por cuenta del cliente.',
      paymentTerms: '50% al aprobar la propuesta, 50% contra entrega final.',
      note: 'Tarifa estándar del piloto independiente del presupuesto de referencia del cuestionario.',
    },
    exclusions: ['Gestión diaria de pauta en Meta Ads', 'Fotografía presencial'],
    responsibilities: {
      client: ['Entregar fotos y logos aprobados', 'Responder revisiones en 48 horas'],
      perquin: ['Diseño y desarrollo de landing', 'Guiones iniciales y entrega lista para publicar'],
    },
    revisions: 'Incluye una ronda estructurada de ajustes sobre esta propuesta.',
  };
}

function makeSamplePdfBase64(label = 'Perquin Pilot PDF'): string {
  const rawPdf = `%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n% ${label}\n%%EOF\n`;
  return Buffer.from(rawPdf, 'utf8').toString('base64');
}

function extractCookiePair(setCookieHeader: string | null): string {
  expect(setCookieHeader).toBeTruthy();
  return (setCookieHeader as string).split(';')[0];
}

describe('M1 Portal API, Persistence & Auth Integration', () => {
  let db: D1Database;
  let sqlite: ReturnType<typeof createInMemoryD1>['sqlite'];
  let env: PortalEnv;

  beforeEach(() => {
    const setup = createInMemoryD1();
    db = setup.db;
    sqlite = setup.sqlite;
    env = {
      DB: db,
      ADMIN_PASSWORD: TEST_PASSWORD,
      ADMIN_SESSION_SECRET: TEST_SECRET,
    };
  });

  async function loginAsAdmin(url = 'http://127.0.0.1:8788/api/admin/login'): Promise<{
    res: Response;
    cookie: string;
  }> {
    const req = new Request(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: TEST_PASSWORD }),
    });
    const res = await loginHandler(createPagesContext(req, env));
    const cookie = extractCookiePair(res.headers.get('Set-Cookie'));
    return { res, cookie };
  }

  it('fails closed with 503 when ADMIN_PASSWORD or ADMIN_SESSION_SECRET is missing or blank', async () => {
    const unconfiguredEnvs: PortalEnv[] = [
      { DB: db },
      { DB: db, ADMIN_PASSWORD: '   ', ADMIN_SESSION_SECRET: TEST_SECRET },
      { DB: db, ADMIN_PASSWORD: TEST_PASSWORD, ADMIN_SESSION_SECRET: '' },
    ];

    for (const badEnv of unconfiguredEnvs) {
      const sessionRes = await sessionHandler(
        createPagesContext(new Request('http://127.0.0.1:8788/api/admin/session'), badEnv)
      );
      expect(sessionRes.status).toBe(503);
      const sessionJson = (await sessionRes.json()) as AdminSessionResponse;
      expect(sessionJson.authenticated).toBe(false);
      expect(sessionJson.configured).toBe(false);

      const loginRes = await loginHandler(
        createPagesContext(
          new Request('http://127.0.0.1:8788/api/admin/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ password: TEST_PASSWORD }),
          }),
          badEnv
        )
      );
      expect(loginRes.status).toBe(503);

      const listRes = await listProjectsHandler(
        createPagesContext(new Request('http://127.0.0.1:8788/api/admin/projects'), badEnv)
      );
      expect(listRes.status).toBe(503);

      const prodRes = await startProductionHandler(
        createPagesContext(
          new Request('http://127.0.0.1:8788/api/admin/projects/abc/start-production', {
            method: 'POST',
          }),
          badEnv,
          { id: 'abc' }
        )
      );
      expect(prodRes.status).toBe(503);
    }
  });

  it('enforces HMAC-SHA256 cookies, rejects bad/tampered/expired auth with 401, and omits wildcard CORS', async () => {
    // Unauthenticated admin list -> 401 and no wildcard CORS
    const unauthRes = await listProjectsHandler(
      createPagesContext(new Request('http://127.0.0.1:8788/api/admin/projects'), env)
    );
    expect(unauthRes.status).toBe(401);
    expect(unauthRes.headers.get('Access-Control-Allow-Origin')).toBeNull();

    // Wrong password -> 401
    const badLoginRes = await loginHandler(
      createPagesContext(
        new Request('http://127.0.0.1:8788/api/admin/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ password: 'wrong-password' }),
        }),
        env
      )
    );
    expect(badLoginRes.status).toBe(401);
    expect(badLoginRes.headers.get('Access-Control-Allow-Origin')).toBeNull();

    // HTTP login -> HttpOnly; SameSite=Lax; Path=/ WITHOUT Secure
    const { res: httpLoginRes, cookie } = await loginAsAdmin('http://127.0.0.1:8788/api/admin/login');
    expect(httpLoginRes.status).toBe(200);
    expect(httpLoginRes.headers.get('Access-Control-Allow-Origin')).toBeNull();
    const httpSetCookie = httpLoginRes.headers.get('Set-Cookie') ?? '';
    expect(httpSetCookie).toContain('HttpOnly');
    expect(httpSetCookie).toContain('SameSite=Lax');
    expect(httpSetCookie).toContain('Path=/');
    expect(httpSetCookie).not.toContain('Secure');

    // HTTPS login -> includes Secure
    const { res: httpsLoginRes } = await loginAsAdmin('https://perquin.example/api/admin/login');
    expect(httpsLoginRes.status).toBe(200);
    expect(httpsLoginRes.headers.get('Set-Cookie')).toContain('; Secure');

    // Valid cookie works for /api/admin/session and /api/admin/projects
    const sessionOk = await sessionHandler(
      createPagesContext(
        new Request('http://127.0.0.1:8788/api/admin/session', {
          headers: { Cookie: cookie },
        }),
        env
      )
    );
    expect(sessionOk.status).toBe(200);
    expect(((await sessionOk.json()) as AdminSessionResponse).authenticated).toBe(true);
    expect(sessionOk.headers.get('Access-Control-Allow-Origin')).toBeNull();

    // Tampered cookie -> 401
    const tamperedCookie = `${cookie.slice(0, -4)}XXXX`;
    const tamperedRes = await listProjectsHandler(
      createPagesContext(
        new Request('http://127.0.0.1:8788/api/admin/projects', {
          headers: { Cookie: tamperedCookie },
        }),
        env
      )
    );
    expect(tamperedRes.status).toBe(401);

    // Expired cookie -> 401
    const expiredToken = await createAdminSessionToken(
      TEST_SECRET,
      Math.floor(Date.now() / 1000) - 60 * 60 * 24
    );
    const expiredRes = await listProjectsHandler(
      createPagesContext(
        new Request('http://127.0.0.1:8788/api/admin/projects', {
          headers: { Cookie: `perquin_admin_session=${encodeURIComponent(expiredToken)}` },
        }),
        env
      )
    );
    expect(expiredRes.status).toBe(401);

    // Logout clears cookie
    const logoutRes = await logoutHandler(
      createPagesContext(
        new Request('http://127.0.0.1:8788/api/admin/logout', { method: 'POST' }),
        env
      )
    );
    expect(logoutRes.status).toBe(200);
    expect(logoutRes.headers.get('Set-Cookie')).toContain('Max-Age=0');
  });

  it('validates intake payloads and deduplicates repeated submissions without creating duplicates', async () => {
    // Reject invalid email, short WhatsApp, and missing guide field
    const invalidRes = await createProjectHandler(
      createPagesContext(
        new Request('http://127.0.0.1:8788/api/projects', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: 'C',
            email: 'invalid-email',
            whatsapp: '123',
            answers: { marca: 'Solo marca' },
          }),
        }),
        env
      )
    );
    expect(invalidRes.status).toBe(400);
    const invalidJson = (await invalidRes.json()) as { fieldErrors?: Record<string, string> };
    expect(invalidJson.fieldErrors?.email).toBeTruthy();
    expect(invalidJson.fieldErrors?.whatsapp).toBeTruthy();
    expect(invalidJson.fieldErrors?.['answers.aprobador']).toBeTruthy();

    // First valid submission -> 201 deduplicated: false
    const firstRes = await createProjectHandler(
      createPagesContext(
        new Request('http://127.0.0.1:8788/api/projects', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(makeValidIntakePayload()),
        }),
        env
      )
    );
    expect(firstRes.status).toBe(201);
    const firstBody = (await firstRes.json()) as CreateProjectResponse;
    expect(firstBody.deduplicated).toBe(false);
    expect(firstBody.project.status).toBe('received');
    expect(firstBody.project.currentVersion).toBe(0);

    // Repeat with same clientSubmissionId -> 200 deduplicated: true
    const repeatByClientId = await createProjectHandler(
      createPagesContext(
        new Request('http://127.0.0.1:8788/api/projects', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(makeValidIntakePayload()),
        }),
        env
      )
    );
    expect(repeatByClientId.status).toBe(200);
    const repeatBody1 = (await repeatByClientId.json()) as CreateProjectResponse;
    expect(repeatBody1.deduplicated).toBe(true);
    expect(repeatBody1.project.id).toBe(firstBody.project.id);

    // Repeat with different clientSubmissionId + different WhatsApp formatting & case -> 200 deduplicated: true
    const repeatByNormalizedFields = await createProjectHandler(
      createPagesContext(
        new Request('http://127.0.0.1:8788/api/projects', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(
            makeValidIntakePayload({
              clientSubmissionId: 'sub-different-session-999',
              email: '  CAMILA.DUARTE@REALTYSD.DO ',
              whatsapp: '18095550199',
              answers: {
                ...makeValidIntakePayload().answers,
                marca: '  duarte living sd ',
                ofertaPrioritaria: 'APARTAMENTOS EN PIANTINI Y NACO DESDE USD 185,000',
              },
            })
          ),
        }),
        env
      )
    );
    expect(repeatByNormalizedFields.status).toBe(200);
    const repeatBody2 = (await repeatByNormalizedFields.json()) as CreateProjectResponse;
    expect(repeatBody2.deduplicated).toBe(true);
    expect(repeatBody2.project.id).toBe(firstBody.project.id);

    // Admin sees exactly 1 project
    const { cookie } = await loginAsAdmin();
    const listRes = await listProjectsHandler(
      createPagesContext(
        new Request('http://127.0.0.1:8788/api/admin/projects', {
          headers: { Cookie: cookie },
        }),
        env
      )
    );
    expect(listRes.status).toBe(200);
    const listBody = (await listRes.json()) as AdminProjectsListResponse;
    expect(listBody.projects).toHaveLength(1);
  });

  it('persists long 2500+ and 10000-char guide answers intact and returns explicit length error above 10000 chars', async () => {
    const materialesTail = 'TAIL_MARKER_MATERIALES_2500_PLUS';
    const ofertaTail = 'TAIL_MARKER_OFERTA_2500_PLUS';
    const longMateriales = `${'Material autorizado en Drive con fichas y fotos reales. '.repeat(46)}${materialesTail}`;
    const longOferta = `${'Apartamentos familiares en Piantini y Naco listos. '.repeat(50)}${ofertaTail}`;
    expect(longMateriales.length).toBeGreaterThan(2500);
    expect(longOferta.length).toBeGreaterThan(2500);

    const createLongRes = await createProjectHandler(
      createPagesContext(
        new Request('http://127.0.0.1:8788/api/projects', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(
            makeValidIntakePayload({
              clientSubmissionId: 'sub-long-2500',
              answers: {
                ...makeValidIntakePayload().answers,
                materiales: longMateriales,
                ofertaPrioritaria: longOferta,
              },
            })
          ),
        }),
        env
      )
    );
    expect(createLongRes.status).toBe(201);
    const createdLong = (await createLongRes.json()) as CreateProjectResponse;

    const { cookie } = await loginAsAdmin();
    const detailRes = await getProjectDetailHandler(
      createPagesContext(
        new Request(`http://127.0.0.1:8788/api/admin/projects/${createdLong.project.id}`, {
          headers: { Cookie: cookie },
        }),
        env,
        { id: createdLong.project.id }
      )
    );
    expect(detailRes.status).toBe(200);
    const detailJson = (await detailRes.json()) as AdminProjectDetailResponse;
    expect(detailJson.project.answers.materiales).toBe(longMateriales);
    expect(detailJson.project.answers.materiales.endsWith(materialesTail)).toBe(true);
    expect(detailJson.project.answers.ofertaPrioritaria).toBe(longOferta);
    expect(detailJson.project.answers.ofertaPrioritaria.endsWith(ofertaTail)).toBe(true);

    // Exact MAX_INTAKE_ANSWER_LENGTH (10000 chars) succeeds (201)
    const exactMaxText = `${'X'.repeat(MAX_INTAKE_ANSWER_LENGTH - 12)}TAIL_EXACT10`;
    expect(exactMaxText).toHaveLength(MAX_INTAKE_ANSWER_LENGTH);
    const exactMaxRes = await createProjectHandler(
      createPagesContext(
        new Request('http://127.0.0.1:8788/api/projects', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(
            makeValidIntakePayload({
              clientSubmissionId: 'sub-exact-10000',
              email: 'exact10000@realtysd.do',
              answers: {
                ...makeValidIntakePayload().answers,
                materiales: exactMaxText,
              },
            })
          ),
        }),
        env
      )
    );
    expect(exactMaxRes.status).toBe(201);

    // 10001 chars -> 400 with explicit length error containing '10000' and NOT 'Este campo es obligatorio.'
    const overMaxRes = await createProjectHandler(
      createPagesContext(
        new Request('http://127.0.0.1:8788/api/projects', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(
            makeValidIntakePayload({
              clientSubmissionId: 'sub-over-10000',
              email: 'over10000@realtysd.do',
              answers: {
                ...makeValidIntakePayload().answers,
                materiales: 'M'.repeat(MAX_INTAKE_ANSWER_LENGTH + 1),
              },
            })
          ),
        }),
        env
      )
    );
    expect(overMaxRes.status).toBe(400);
    const overMaxJson = (await overMaxRes.json()) as {
      error?: string;
      fieldErrors?: Record<string, string>;
    };
    expect(overMaxJson.fieldErrors?.['answers.materiales']).toContain('10000');
    expect(overMaxJson.fieldErrors?.['answers.materiales']).not.toBe(
      'Este campo es obligatorio.'
    );
  });

  it('enforces full lifecycle: v1 -> changes_requested -> v2 (invalidating v1) -> PDF upload/stream -> approve v2 -> start_production -> post-prod lock & new project allowed', async () => {
    const { cookie } = await loginAsAdmin();

    // Create project
    const createProjRes = await createProjectHandler(
      createPagesContext(
        new Request('http://127.0.0.1:8788/api/projects', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(makeValidIntakePayload()),
        }),
        env
      )
    );
    const { project } = (await createProjRes.json()) as CreateProjectResponse;

    // Reject invalid structured proposal JSON (e.g. colors length != 3, missing fees)
    const badProposalContent = makeValidProposalContent('bad') as unknown as Record<string, unknown>;
    badProposalContent.colors = ['#102C46', '#2B7A55'];
    delete badProposalContent.fees;
    const badPropRes = await createProposalHandler(
      createPagesContext(
        new Request(`http://127.0.0.1:8788/api/admin/projects/${project.id}/proposals`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: cookie },
          body: JSON.stringify({ content: badProposalContent }),
        }),
        env,
        { id: project.id }
      )
    );
    expect(badPropRes.status).toBe(400);

    // Create v1 (without PDF yet)
    const v1Res = await createProposalHandler(
      createPagesContext(
        new Request(`http://127.0.0.1:8788/api/admin/projects/${project.id}/proposals`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: cookie },
          body: JSON.stringify({ content: makeValidProposalContent('v1') }),
        }),
        env,
        { id: project.id }
      )
    );
    expect(v1Res.status).toBe(201);
    const v1Body = (await v1Res.json()) as CreateProposalResponse;
    expect(v1Body.proposal.version).toBe(1);
    expect(v1Body.project.status).toBe('under_review');
    expect(v1Body.project.currentVersion).toBe(1);
    const tokenV1 = v1Body.proposal.token;

    // Public GET v1 omits private email/whatsapp
    const publicV1Res = await getPublicProposalHandler(
      createPagesContext(
        new Request(`http://127.0.0.1:8788/api/proposals/${tokenV1}`),
        env,
        { token: tokenV1 }
      )
    );
    expect(publicV1Res.status).toBe(200);
    const publicV1 = (await publicV1Res.json()) as PublicProposalResponse;
    expect(publicV1.isCurrentVersion).toBe(true);
    expect(publicV1.hasPdf).toBe(false);
    expect(publicV1.pdfUrl).toBeNull();
    expect((publicV1.projectSummary as unknown as Record<string, unknown>).email).toBeUndefined();
    expect((publicV1.projectSummary as unknown as Record<string, unknown>).whatsapp).toBeUndefined();

    // Missing PDF -> 404
    const missingPdfRes = await getProposalPdfHandler(
      createPagesContext(
        new Request(`http://127.0.0.1:8788/api/proposals/${tokenV1}/pdf`),
        env,
        { token: tokenV1 }
      )
    );
    expect(missingPdfRes.status).toBe(404);

    // Premature start-production while under_review -> 409
    const earlyProd1 = await startProductionHandler(
      createPagesContext(
        new Request(`http://127.0.0.1:8788/api/admin/projects/${project.id}/start-production`, {
          method: 'POST',
          headers: { Cookie: cookie },
        }),
        env,
        { id: project.id }
      )
    );
    expect(earlyProd1.status).toBe(409);

    // Client requests changes on v1
    const changesRes = await submitFeedbackHandler(
      createPagesContext(
        new Request(`http://127.0.0.1:8788/api/proposals/${tokenV1}/feedback`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            decision: 'changes_requested',
            approverName: 'Camila Duarte',
            comments: 'Ajustar el gancho del Reel 1 para mencionar Piantini.',
          }),
        }),
        env,
        { token: tokenV1 }
      )
    );
    expect(changesRes.status).toBe(200);
    const changesBody = (await changesRes.json()) as SubmitFeedbackResponse;
    expect(changesBody.project.status).toBe('changes_requested');
    expect(changesBody.feedback.version).toBe(1);

    // Premature start-production while changes_requested -> 409
    const earlyProd2 = await startProductionHandler(
      createPagesContext(
        new Request(`http://127.0.0.1:8788/api/admin/projects/${project.id}/start-production`, {
          method: 'POST',
          headers: { Cookie: cookie },
        }),
        env,
        { id: project.id }
      )
    );
    expect(earlyProd2.status).toBe(409);

    // Admin creates v2 (keeping v1 intact)
    const v2Res = await createProposalHandler(
      createPagesContext(
        new Request(`http://127.0.0.1:8788/api/admin/projects/${project.id}/proposals`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: cookie },
          body: JSON.stringify({ content: makeValidProposalContent('v2') }),
        }),
        env,
        { id: project.id }
      )
    );
    expect(v2Res.status).toBe(201);
    const v2Body = (await v2Res.json()) as CreateProposalResponse;
    expect(v2Body.proposal.version).toBe(2);
    expect(v2Body.project.currentVersion).toBe(2);
    expect(v2Body.project.status).toBe('under_review');
    const tokenV2 = v2Body.proposal.token;

    // v1 link now reports isCurrentVersion: false and rejects approval with 409
    const staleV1Get = await getPublicProposalHandler(
      createPagesContext(
        new Request(`http://127.0.0.1:8788/api/proposals/${tokenV1}`),
        env,
        { token: tokenV1 }
      )
    );
    expect(staleV1Get.status).toBe(200);
    const staleV1Json = (await staleV1Get.json()) as PublicProposalResponse;
    expect(staleV1Json.isCurrentVersion).toBe(false);
    expect(staleV1Json.currentVersion).toBe(2);

    const staleV1Approve = await submitFeedbackHandler(
      createPagesContext(
        new Request(`http://127.0.0.1:8788/api/proposals/${tokenV1}/feedback`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            decision: 'approved',
            approverName: 'Camila Duarte',
            comments: 'Intentando aprobar v1 obsoleta',
          }),
        }),
        env,
        { token: tokenV1 }
      )
    );
    expect(staleV1Approve.status).toBe(409);

    // Reject non-PDF base64 and > 5 MB PDF upload
    const nonPdfUpload = await attachPdfHandler(
      createPagesContext(
        new Request(`http://127.0.0.1:8788/api/admin/projects/${project.id}/proposals/2/pdf`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: cookie },
          body: JSON.stringify({ pdfBase64: 'SGVsbG8gV29ybGQ=', pdfFilename: 'fake.pdf' }),
        }),
        env,
        { id: project.id, version: '2' }
      )
    );
    expect(nonPdfUpload.status).toBe(400);

    const oversizedBase64 = 'JVBERi' + 'A'.repeat(7_000_005);
    const oversizedUpload = await attachPdfHandler(
      createPagesContext(
        new Request(`http://127.0.0.1:8788/api/admin/projects/${project.id}/proposals/2/pdf`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: cookie },
          body: JSON.stringify({ pdfBase64: oversizedBase64, pdfFilename: 'huge.pdf' }),
        }),
        env,
        { id: project.id, version: '2' }
      )
    );
    expect(oversizedUpload.status).toBe(400);

    // Attach initial PDF to v2, then replace it and verify single PDF row + binary stream
    const firstPdfRes = await attachPdfHandler(
      createPagesContext(
        new Request(`http://127.0.0.1:8788/api/admin/projects/${project.id}/proposals/2/pdf`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: cookie },
          body: JSON.stringify({
            pdfBase64: makeSamplePdfBase64('First Draft'),
            pdfFilename: 'Propuesta Inicial.pdf',
          }),
        }),
        env,
        { id: project.id, version: '2' }
      )
    );
    expect(firstPdfRes.status).toBe(200);

    const replacedPdfRes = await attachPdfHandler(
      createPagesContext(
        new Request(`http://127.0.0.1:8788/api/admin/projects/${project.id}/proposals/2/pdf`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: cookie },
          body: JSON.stringify({
            pdfBase64: `data:application/pdf;base64,${makeSamplePdfBase64('Final Reviewed v2')}`,
            pdfFilename: 'Propuesta Final v2.pdf',
          }),
        }),
        env,
        { id: project.id, version: '2' }
      )
    );
    expect(replacedPdfRes.status).toBe(200);

    const pdfRowCount = sqlite
      .prepare('SELECT COUNT(*) AS cnt FROM proposal_pdfs WHERE proposal_id = ?')
      .get(v2Body.proposal.id) as { cnt: number };
    expect(pdfRowCount.cnt).toBe(1);

    // Public PDF download streams binary application/pdf
    const streamPdfRes = await getProposalPdfHandler(
      createPagesContext(
        new Request(`http://127.0.0.1:8788/api/proposals/${tokenV2}/pdf`),
        env,
        { token: tokenV2 }
      )
    );
    expect(streamPdfRes.status).toBe(200);
    expect(streamPdfRes.headers.get('Content-Type')).toBe('application/pdf');
    expect(streamPdfRes.headers.get('Content-Disposition')).toContain('Propuesta-Final-v2.pdf');
    const pdfBytes = new Uint8Array(await streamPdfRes.arrayBuffer());
    expect(Array.from(pdfBytes.subarray(0, 4))).toEqual([0x25, 0x50, 0x44, 0x46]); // %PDF
    expect(new TextDecoder().decode(pdfBytes)).toContain('Final Reviewed v2');

    // Approve v2
    const approveV2Res = await submitFeedbackHandler(
      createPagesContext(
        new Request(`http://127.0.0.1:8788/api/proposals/${tokenV2}/feedback`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            decision: 'approved',
            approverName: 'Camila Duarte',
            comments: 'Aprobado el alcance y el guion actualizado de v2.',
          }),
        }),
        env,
        { token: tokenV2 }
      )
    );
    expect(approveV2Res.status).toBe(200);
    const approveBody = (await approveV2Res.json()) as SubmitFeedbackResponse;
    expect(approveBody.project.status).toBe('approved');

    // Verify admin detail preserves both v1 and v2 plus feedback history
    const detailRes = await getProjectDetailHandler(
      createPagesContext(
        new Request(`http://127.0.0.1:8788/api/admin/projects/${project.id}`, {
          headers: { Cookie: cookie },
        }),
        env,
        { id: project.id }
      )
    );
    expect(detailRes.status).toBe(200);
    const detailJson = (await detailRes.json()) as AdminProjectDetailResponse;
    expect(detailJson.proposals.map((p) => p.version)).toEqual([2, 1]);
    expect(detailJson.feedback).toHaveLength(2);

    // Start production succeeds -> 200 in_production
    const startProdRes = await startProductionHandler(
      createPagesContext(
        new Request(`http://127.0.0.1:8788/api/admin/projects/${project.id}/start-production`, {
          method: 'POST',
          headers: { Cookie: cookie },
        }),
        env,
        { id: project.id }
      )
    );
    expect(startProdRes.status).toBe(200);
    const prodBody = (await startProdRes.json()) as StartProductionResponse;
    expect(prodBody.project.status).toBe('in_production');

    // Post-production lock: feedback on v2 and creating v3 both return 409
    const postProdFeedback = await submitFeedbackHandler(
      createPagesContext(
        new Request(`http://127.0.0.1:8788/api/proposals/${tokenV2}/feedback`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            decision: 'changes_requested',
            approverName: 'Camila Duarte',
            comments: 'Cambio tardío',
          }),
        }),
        env,
        { token: tokenV2 }
      )
    );
    expect(postProdFeedback.status).toBe(409);

    const postProdNewVersion = await createProposalHandler(
      createPagesContext(
        new Request(`http://127.0.0.1:8788/api/admin/projects/${project.id}/proposals`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: cookie },
          body: JSON.stringify({ content: makeValidProposalContent('v3') }),
        }),
        env,
        { id: project.id }
      )
    );
    expect(postProdNewVersion.status).toBe(409);

    // Once previous project is in_production, the same realtor can submit a brand-new project
    const newProjectRes = await createProjectHandler(
      createPagesContext(
        new Request('http://127.0.0.1:8788/api/projects', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(makeValidIntakePayload({ clientSubmissionId: 'sub-second-cycle' })),
        }),
        env
      )
    );
    expect(newProjectRes.status).toBe(201);
    const newProjectBody = (await newProjectRes.json()) as CreateProjectResponse;
    expect(newProjectBody.deduplicated).toBe(false);
    expect(newProjectBody.project.id).not.toBe(project.id);
  });

  it('rejects start-production with 409 if DB status is approved without a matching approved feedback row on current_version', async () => {
    const repo = createPortalRepository(createSqliteExecutor(sqlite));
    const { project } = await repo.createOrDeduplicateProject(
      makeValidIntakePayload(),
      '18095550199'
    );
    await repo.createProposal(project.id, makeValidProposalContent('v1'));

    // Tamper DB status directly to 'approved' without recording an 'approved' feedback row
    sqlite
      .prepare("UPDATE projects SET status = 'approved' WHERE id = ?")
      .run(project.id);

    const { cookie } = await loginAsAdmin();
    const prodRes = await startProductionHandler(
      createPagesContext(
        new Request(`http://127.0.0.1:8788/api/admin/projects/${project.id}/start-production`, {
          method: 'POST',
          headers: { Cookie: cookie },
        }),
        env,
        { id: project.id }
      )
    );
    expect(prodRes.status).toBe(409);
  });

  it('returns 404 JSON on unmatched /api/* paths and 405 JSON on unsupported HTTP methods', async () => {
    const catchallRes = await catchallHandler(
      createPagesContext(new Request('http://127.0.0.1:8788/api/admin/does-not-exist'), env)
    );
    expect(catchallRes.status).toBe(404);
    expect(catchallRes.headers.get('Content-Type')).toContain('application/json');

    const methodRes1 = await projectsFallback(
      createPagesContext(new Request('http://127.0.0.1:8788/api/projects', { method: 'GET' }), env)
    );
    expect(methodRes1.status).toBe(405);
    expect(methodRes1.headers.get('Allow')).toBe('POST');

    const methodRes2 = await sessionFallback(
      createPagesContext(new Request('http://127.0.0.1:8788/api/admin/session', { method: 'POST' }), env)
    );
    expect(methodRes2.status).toBe(405);
    expect(methodRes2.headers.get('Allow')).toBe('GET');

    const methodRes3 = await projectsAdminFallback(
      createPagesContext(new Request('http://127.0.0.1:8788/api/admin/projects', { method: 'DELETE' }), env)
    );
    expect(methodRes3.status).toBe(405);
  });

  it('preserves existing functions/api/send-pdf.ts behavior intact', async () => {
    // 1. Honeypot -> 400
    const honeypotRes = await sendPdfHandler(
      createPagesContext(
        new Request('http://127.0.0.1:8788/api/send-pdf', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: 'comprador@gmail.com',
            pdfBase64: makeSamplePdfBase64('Buyer Plan'),
            honeypot: 'bot-filled',
          }),
        }),
        env
      )
    );
    expect(honeypotRes.status).toBe(400);

    // 2. Non-PDF magic header -> 400
    const badHeaderRes = await sendPdfHandler(
      createPagesContext(
        new Request('http://127.0.0.1:8788/api/send-pdf', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: 'comprador@gmail.com',
            pdfBase64: 'SGVsbG8=',
          }),
        }),
        env
      )
    );
    expect(badHeaderRes.status).toBe(400);

    // 3. Valid PDF without RESEND_API_KEY -> 200 { success: false, configured: false }
    const unconfiguredRes = await sendPdfHandler(
      createPagesContext(
        new Request('http://127.0.0.1:8788/api/send-pdf', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: 'comprador@gmail.com',
            pdfBase64: makeSamplePdfBase64('Buyer Plan'),
          }),
        }),
        env
      )
    );
    expect(unconfiguredRes.status).toBe(200);
    const json = (await unconfiguredRes.json()) as { success: boolean; configured: boolean };
    expect(json.success).toBe(false);
    expect(json.configured).toBe(false);
  });
});
