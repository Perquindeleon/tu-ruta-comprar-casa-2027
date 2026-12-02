import fs from 'node:fs';
import { expect, test } from '@playwright/test';
import {
  getAdminProjectApi,
  getAdminSessionApi,
  getProposalByTokenApi,
  getProposalPdfApi,
  listAdminProjectsApi,
  loginAdminApi,
  logoutAdminApi,
  sendLegacyPdfApi,
  startProductionApi,
  submitFeedbackApi,
  submitIntakeApi,
} from './helpers/api-client.ts';
import {
  ADMIN_PASSWORD,
  attachRuntimeGuards,
  createProposalInPanelViaUi,
  escapeRegex,
  extractRequestCode,
  fillAndSubmitFormulario,
  loginAdminViaUi,
  makeIntakePayload,
  makeProposalJson,
  makeProposalV2Json,
  openProjectInPanel,
  replaceProposalPdfInPanelViaUi,
  SAMPLE_BUYER_STATE,
  SECTION_9_PROMPT,
  STORAGE_KEY,
  submitClientFeedbackViaUi,
} from './helpers/fixtures.ts';
import {
  assertPdfPageByPageIntegrity,
  generateValidProposalPdf,
} from './helpers/pdf-inspector.ts';

test.describe('Tier 1 — Portal Features (F1–F8) @portal', () => {
  // ─── F1: D1 Persistence, State Machine & Deduplication ─────────────────
  test('T1-F1-01: POST /api/projects creates project with unique request_code, status received, current_version 0', async ({
    playwright,
  }) => {
    const api = await playwright.request.newContext();
    try {
      const p1 = makeIntakePayload();
      const p2 = makeIntakePayload();

      const r1 = await submitIntakeApi(api, p1);
      expect(r1.status()).toBe(201);
      const b1 = (await r1.json()) as {
        project: { id: string; request_code?: string; requestCode?: string; status: string; current_version?: number; currentVersion?: number };
        deduplicated: boolean;
      };
      expect(b1.deduplicated).toBe(false);
      expect(b1.project.status).toBe('received');
      expect(b1.project.current_version ?? b1.project.currentVersion).toBe(0);
      const code1 = extractRequestCode(b1.project);
      expect(code1.length).toBeGreaterThan(0);

      const r2 = await submitIntakeApi(api, p2);
      expect(r2.status()).toBe(201);
      const b2 = (await r2.json()) as typeof b1;
      expect(extractRequestCode(b2.project)).not.toBe(code1);
    } finally {
      await api.dispose();
    }
  });

  test('T1-F1-02: Creating proposal v1 transitions project status to under_review and current_version = 1', async ({
    page,
    playwright,
  }) => {
    const guards = attachRuntimeGuards(page);
    const api = await playwright.request.newContext();
    try {
      const intake = makeIntakePayload();
      const createdRes = await submitIntakeApi(api, intake);
      expect(createdRes.status()).toBe(201);
      const created = (await createdRes.json()) as {
        project: { id: string; request_code?: string; requestCode?: string };
      };
      const code = extractRequestCode(created.project);

      await loginAdminViaUi(page);
      await openProjectInPanel(page, code);

      const proposal = makeProposalJson();
      const createdProposal = await createProposalInPanelViaUi(page, {
        jsonText: JSON.stringify(proposal, null, 2),
      });
      expect([200, 201]).toContain(createdProposal.status);
      expect(createdProposal.token.length).toBeGreaterThan(0);

      await loginAdminApi(api, ADMIN_PASSWORD);
      const detailRes = await getAdminProjectApi(api, created.project.id);
      expect(detailRes.status()).toBe(200);
      const detail = (await detailRes.json()) as {
        project: { status: string; current_version?: number; currentVersion?: number };
        proposals: Array<{ version: number; token: string }>;
      };
      expect(detail.project.status).toBe('under_review');
      expect(detail.project.current_version ?? detail.project.currentVersion).toBe(1);
      expect(detail.proposals.some((p) => p.version === 1)).toBe(true);
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T1-F1-03: Client feedback changes_requested transitions status to changes_requested linked to exact v1 proposal', async ({
    page,
    playwright,
  }) => {
    const guards = attachRuntimeGuards(page);
    const api = await playwright.request.newContext();
    try {
      const intake = makeIntakePayload();
      const createdRes = await submitIntakeApi(api, intake);
      const created = (await createdRes.json()) as {
        project: { id: string; request_code?: string; requestCode?: string };
      };
      const code = extractRequestCode(created.project);

      await loginAdminViaUi(page);
      await openProjectInPanel(page, code);
      const v1 = await createProposalInPanelViaUi(page, {
        jsonText: JSON.stringify(makeProposalJson(), null, 2),
      });

      const fbRes = await submitFeedbackApi(api, v1.token, {
        decision: 'changes_requested',
        approverName: 'Laura Méndez',
        comments: 'Cambiar gancho del Reel 3 y adelantar fecha de entrega.',
      });
      expect(fbRes.status()).toBe(200);

      await loginAdminApi(api, ADMIN_PASSWORD);
      const detailRes = await getAdminProjectApi(api, created.project.id);
      const detail = (await detailRes.json()) as {
        project: { status: string };
        proposals: Array<{ id: string; version: number }>;
        feedback: Array<{
          proposal_id?: string;
          proposalId?: string;
          version: number;
          decision: string;
          comments: string;
        }>;
      };
      expect(detail.project.status).toBe('changes_requested');
      const v1Proposal = detail.proposals.find((p) => p.version === 1)!;
      const recorded = detail.feedback.find((f) => f.decision === 'changes_requested')!;
      expect(recorded.version).toBe(1);
      expect(recorded.proposal_id ?? recorded.proposalId).toBe(v1Proposal.id);
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T1-F1-04: Client feedback approved on active version transitions status to approved and preserves metadata', async ({
    page,
    playwright,
  }) => {
    const guards = attachRuntimeGuards(page);
    const api = await playwright.request.newContext();
    try {
      const intake = makeIntakePayload();
      const createdRes = await submitIntakeApi(api, intake);
      const created = (await createdRes.json()) as {
        project: { id: string; request_code?: string; requestCode?: string };
      };
      const code = extractRequestCode(created.project);

      await loginAdminViaUi(page);
      await openProjectInPanel(page, code);
      const v1 = await createProposalInPanelViaUi(page, {
        jsonText: JSON.stringify(makeProposalJson(), null, 2),
      });

      const fbRes = await submitFeedbackApi(api, v1.token, {
        decision: 'approved',
        approverName: 'Laura Méndez',
        comments: 'Apruebo la propuesta v1 con los entregables y costos acordados.',
      });
      expect(fbRes.status()).toBe(200);

      await loginAdminApi(api, ADMIN_PASSWORD);
      const detailRes = await getAdminProjectApi(api, created.project.id);
      const detail = (await detailRes.json()) as {
        project: { status: string };
        feedback: Array<{
          decision: string;
          approver_name?: string;
          approverName?: string;
          comments: string;
          created_at?: string;
          createdAt?: string;
        }>;
      };
      expect(detail.project.status).toBe('approved');
      const approvedRow = detail.feedback.find((f) => f.decision === 'approved')!;
      expect(approvedRow.approver_name ?? approvedRow.approverName).toBe('Laura Méndez');
      expect(approvedRow.comments).toContain('Apruebo la propuesta v1');
      expect((approvedRow.created_at ?? approvedRow.createdAt ?? '').length).toBeGreaterThan(0);
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T1-F1-05: Admin start-production after active version approval transitions to in_production and persists', async ({
    page,
    playwright,
  }) => {
    const guards = attachRuntimeGuards(page);
    const api = await playwright.request.newContext();
    try {
      const intake = makeIntakePayload();
      const createdRes = await submitIntakeApi(api, intake);
      const created = (await createdRes.json()) as {
        project: { id: string; request_code?: string; requestCode?: string };
      };
      const code = extractRequestCode(created.project);

      await loginAdminViaUi(page);
      await openProjectInPanel(page, code);
      const v1 = await createProposalInPanelViaUi(page, {
        jsonText: JSON.stringify(makeProposalJson(), null, 2),
      });

      const prodBtnBeforeApproval = page.getByRole('button', { name: /iniciar producción/i }).first();
      await expect(prodBtnBeforeApproval).toBeDisabled();

      await submitFeedbackApi(api, v1.token, {
        decision: 'approved',
        approverName: 'Laura Méndez',
        comments: 'Autorizo iniciar producción.',
      });

      await page.reload();
      await openProjectInPanel(page, code);
      const prodBtn = page.getByRole('button', { name: /iniciar producción/i }).first();
      await expect(prodBtn).toBeEnabled();
      const prodPromise = page.waitForResponse(
        (res) =>
          /\/api\/admin\/projects\/[^/]+\/start-production$/.test(new URL(res.url()).pathname) &&
          res.request().method() === 'POST',
      );
      await prodBtn.click();
      const prodRes = await prodPromise;
      expect(prodRes.status()).toBe(200);

      await loginAdminApi(api, ADMIN_PASSWORD);
      const reQuery = await getAdminProjectApi(api, created.project.id);
      const reQueryBody = (await reQuery.json()) as { project: { status: string } };
      expect(reQueryBody.project.status).toBe('in_production');

      await page.reload();
      await openProjectInPanel(page, code);
      await expect(page.getByText(/en producción|in_production/i).first()).toBeVisible();
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  // ─── F2: Server-Side Admin Auth & Production Lock ──────────────────────
  test('T1-F2-01: GET /api/admin/session returns { authenticated: false } without cookie', async ({
    playwright,
  }) => {
    const api = await playwright.request.newContext();
    try {
      const res = await getAdminSessionApi(api);
      expect(res.status()).toBe(200);
      const body = (await res.json()) as { authenticated: boolean };
      expect(body.authenticated).toBe(false);
    } finally {
      await api.dispose();
    }
  });

  test('T1-F2-02: POST /api/admin/login sets HttpOnly SameSite=Lax cookie and authenticates session', async ({
    playwright,
  }) => {
    const api = await playwright.request.newContext();
    try {
      const loginRes = await loginAdminApi(api, ADMIN_PASSWORD);
      expect(loginRes.status()).toBe(200);
      const setCookie = loginRes.headers()['set-cookie'] ?? '';
      expect(setCookie.toLowerCase()).toContain('httponly');
      expect(setCookie.toLowerCase()).toContain('samesite=lax');

      const sessionRes = await getAdminSessionApi(api);
      expect(sessionRes.status()).toBe(200);
      const sessionBody = (await sessionRes.json()) as { authenticated: boolean };
      expect(sessionBody.authenticated).toBe(true);
    } finally {
      await api.dispose();
    }
  });

  test('T1-F2-03: Authenticated GET /api/admin/projects and /:id return full project/proposal/feedback records', async ({
    page,
    playwright,
  }) => {
    const guards = attachRuntimeGuards(page);
    const api = await playwright.request.newContext();
    try {
      const intake = makeIntakePayload();
      const createdRes = await submitIntakeApi(api, intake);
      const created = (await createdRes.json()) as {
        project: { id: string; request_code?: string; requestCode?: string };
      };
      const code = extractRequestCode(created.project);

      await loginAdminViaUi(page);
      await openProjectInPanel(page, code);
      await createProposalInPanelViaUi(page, {
        jsonText: JSON.stringify(makeProposalJson(), null, 2),
      });

      await loginAdminApi(api, ADMIN_PASSWORD);
      const listRes = await listAdminProjectsApi(api);
      expect(listRes.status()).toBe(200);
      const listBody = (await listRes.json()) as {
        projects: Array<{ id: string }>;
      };
      expect(listBody.projects.some((p) => p.id === created.project.id)).toBe(true);

      const detailRes = await getAdminProjectApi(api, created.project.id);
      expect(detailRes.status()).toBe(200);
      const detailBody = (await detailRes.json()) as {
        project: { id: string; email: string };
        proposals: unknown[];
        feedback: unknown[];
      };
      expect(detailBody.project.id).toBe(created.project.id);
      expect(detailBody.project.email).toBe(intake.email);
      expect(detailBody.proposals.length).toBe(1);
      expect(Array.isArray(detailBody.feedback)).toBe(true);
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T1-F2-04: POST /api/admin/logout clears session cookie and session returns authenticated: false', async ({
    playwright,
  }) => {
    const api = await playwright.request.newContext();
    try {
      await loginAdminApi(api, ADMIN_PASSWORD);
      const before = (await (await getAdminSessionApi(api)).json()) as { authenticated: boolean };
      expect(before.authenticated).toBe(true);

      const logoutRes = await logoutAdminApi(api);
      expect(logoutRes.status()).toBe(200);

      const after = (await (await getAdminSessionApi(api)).json()) as { authenticated: boolean };
      expect(after.authenticated).toBe(false);
    } finally {
      await api.dispose();
    }
  });

  test('T1-F2-05: start-production succeeds exclusively when status === approved for current_version', async ({
    page,
    playwright,
  }) => {
    const guards = attachRuntimeGuards(page);
    const api = await playwright.request.newContext();
    try {
      const intake = makeIntakePayload();
      const createdRes = await submitIntakeApi(api, intake);
      const created = (await createdRes.json()) as {
        project: { id: string; request_code?: string; requestCode?: string };
      };
      const code = extractRequestCode(created.project);

      await loginAdminApi(api, ADMIN_PASSWORD);
      const beforeProposal = await startProductionApi(api, created.project.id);
      expect(beforeProposal.status()).toBe(409);

      await loginAdminViaUi(page);
      await openProjectInPanel(page, code);
      const v1 = await createProposalInPanelViaUi(page, {
        jsonText: JSON.stringify(makeProposalJson(), null, 2),
      });

      const whileUnderReview = await startProductionApi(api, created.project.id);
      expect(whileUnderReview.status()).toBe(409);

      await submitFeedbackApi(api, v1.token, {
        decision: 'approved',
        approverName: 'Laura Méndez',
        comments: 'Aprobada.',
      });

      const afterApproval = await startProductionApi(api, created.project.id);
      expect(afterApproval.status()).toBe(200);
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  // ─── F3: PDF & Payload Validation & Serving ────────────────────────────
  test('T1-F3-01: Creating proposal with valid <= 5 MB %PDF stores pdf metadata and hasPdf: true', async ({
    page,
    playwright,
  }) => {
    const guards = attachRuntimeGuards(page);
    const api = await playwright.request.newContext();
    try {
      const intake = makeIntakePayload();
      const created = (await (await submitIntakeApi(api, intake)).json()) as {
        project: { id: string; request_code?: string; requestCode?: string };
      };
      const code = extractRequestCode(created.project);
      const pdfBytes = generateValidProposalPdf({
        title: 'Propuesta Piloto RD',
        version: 'v1',
        brand: intake.answers.marca,
      });

      await loginAdminViaUi(page);
      await openProjectInPanel(page, code);
      const createdProp = await createProposalInPanelViaUi(page, {
        jsonText: JSON.stringify(makeProposalJson(), null, 2),
        pdfBuffer: pdfBytes,
        pdfFilename: 'propuesta-v1.pdf',
      });
      expect([200, 201]).toContain(createdProp.status);

      const publicRes = await getProposalByTokenApi(api, createdProp.token);
      expect(publicRes.status()).toBe(200);
      const publicBody = (await publicRes.json()) as {
        hasPdf: boolean;
        proposal: { pdf_filename?: string; pdfFilename?: string; pdf_size_bytes?: number; pdfSizeBytes?: number };
      };
      expect(publicBody.hasPdf).toBe(true);
      const size = publicBody.proposal.pdf_size_bytes ?? publicBody.proposal.pdfSizeBytes ?? 0;
      expect(size).toBe(pdfBytes.length);
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T1-F3-02: GET /api/proposals/:token/pdf streams binary application/pdf matching uploaded bytes', async ({
    page,
    playwright,
  }) => {
    const guards = attachRuntimeGuards(page);
    const api = await playwright.request.newContext();
    try {
      const intake = makeIntakePayload();
      const created = (await (await submitIntakeApi(api, intake)).json()) as {
        project: { id: string; request_code?: string; requestCode?: string };
      };
      const pdfBytes = generateValidProposalPdf({
        title: 'Propuesta Binaria Exacta',
        version: 'v1',
        brand: intake.answers.marca,
      });

      await loginAdminViaUi(page);
      await openProjectInPanel(page, extractRequestCode(created.project));
      const prop = await createProposalInPanelViaUi(page, {
        jsonText: JSON.stringify(makeProposalJson(), null, 2),
        pdfBuffer: pdfBytes,
      });

      const pdfRes = await getProposalPdfApi(api, prop.token);
      expect(pdfRes.status()).toBe(200);
      expect(pdfRes.headers()['content-type']).toContain('application/pdf');
      const served = await pdfRes.body();
      expect(Buffer.compare(served, pdfBytes)).toBe(0);
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T1-F3-03: POST /api/admin/projects/:id/proposals/:version/pdf attaches/replaces reviewed PDF on existing version', async ({
    page,
    playwright,
  }) => {
    const guards = attachRuntimeGuards(page);
    const api = await playwright.request.newContext();
    try {
      const intake = makeIntakePayload();
      const created = (await (await submitIntakeApi(api, intake)).json()) as {
        project: { id: string; request_code?: string; requestCode?: string };
      };
      const pdfInitial = generateValidProposalPdf({
        title: 'Borrador Inicial',
        version: 'v1',
        brand: intake.answers.marca,
      });
      const pdfReviewed = generateValidProposalPdf({
        title: 'Propuesta Revisada Final',
        version: 'v1-revisada',
        brand: intake.answers.marca,
      });

      await loginAdminViaUi(page);
      await openProjectInPanel(page, extractRequestCode(created.project));
      const prop = await createProposalInPanelViaUi(page, {
        jsonText: JSON.stringify(makeProposalJson(), null, 2),
        pdfBuffer: pdfInitial,
      });

      const replaceStatus = await replaceProposalPdfInPanelViaUi(page, 1, pdfReviewed);
      expect(replaceStatus).toBe(200);

      const servedRes = await getProposalPdfApi(api, prop.token);
      expect(servedRes.status()).toBe(200);
      const servedBuf = await servedRes.body();
      expect(Buffer.compare(servedBuf, pdfReviewed)).toBe(0);
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T1-F3-04: Valid contact email formats (dot and plus tag) pass intake validation', async ({
    playwright,
  }) => {
    const api = await playwright.request.newContext();
    try {
      const p1 = makeIntakePayload({ email: `realtor.sdq.${Date.now()}@example.com` });
      const p2 = makeIntakePayload({ email: `maria+piloto.${Date.now()}@inmobiliaria.do` });

      const r1 = await submitIntakeApi(api, p1);
      expect(r1.status()).toBe(201);
      const r2 = await submitIntakeApi(api, p2);
      expect(r2.status()).toBe(201);
    } finally {
      await api.dispose();
    }
  });

  test('T1-F3-05: Existing POST /api/send-pdf preserves payload validation (valid %PDF <= 5MB passes validation; malformed fails 400)', async ({
    playwright,
  }) => {
    const api = await playwright.request.newContext();
    try {
      const badRes = await sendLegacyPdfApi(api, {
        email: 'correo-invalido',
        pdfBase64: 'not-a-pdf',
        fileName: 'plan.pdf',
      });
      expect(badRes.status()).toBe(400);

      const validPdf = generateValidProposalPdf({
        title: 'Plan Comprador 2027',
        version: 'v1',
        brand: 'Tu Ruta',
      });
      const validRes = await sendLegacyPdfApi(api, {
        email: 'comprador.valido@example.com',
        pdfBase64: validPdf.toString('base64'),
        fileName: 'plan.pdf',
      });
      expect(validRes.status()).not.toBe(400);
      expect(validRes.status()).toBeLessThan(500);
    } finally {
      await api.dispose();
    }
  });

  // ─── F4: Route Isolation & /privacidad ─────────────────────────────────
  test('T1-F4-01: Direct navigation to /formulario renders Spanish intake isolated from buyer chrome', async ({
    page,
  }) => {
    const guards = attachRuntimeGuards(page);
    await page.goto('/formulario');

    await expect(page.locator('#diagnostico')).toHaveCount(0);
    await expect(page.locator('#calculadora')).toHaveCount(0);
    await expect(
      page.getByRole('button', { name: /Abrir Asistente Virtual|Open Virtual Assistant/i }),
    ).toHaveCount(0);
    await expect(page.locator('form')).toBeVisible();
    await expect(page.getByText(/Paso 1 de 4/i)).toBeVisible();
    guards.assertClean();
  });

  test('T1-F4-02: Direct navigation to /panel renders Spanish admin gate isolated from buyer UI', async ({
    page,
  }) => {
    const guards = attachRuntimeGuards(page);
    await page.goto('/panel');

    await expect(page.locator('#diagnostico')).toHaveCount(0);
    await expect(page.locator('#calculadora')).toHaveCount(0);
    await expect(page.locator('input[type="password"]').first()).toBeVisible();
    await expect(page.getByText(/Perquin|Panel/i).first()).toBeVisible();
    guards.assertClean();
  });

  test('T1-F4-03: Direct navigation to /propuesta/[token] renders Spanish client proposal review isolated from buyer UI', async ({
    page,
    playwright,
  }) => {
    const guards = attachRuntimeGuards(page);
    const api = await playwright.request.newContext();
    try {
      const intake = makeIntakePayload();
      const created = (await (await submitIntakeApi(api, intake)).json()) as {
        project: { id: string; request_code?: string; requestCode?: string };
      };
      await loginAdminViaUi(page);
      await openProjectInPanel(page, extractRequestCode(created.project));
      const prop = await createProposalInPanelViaUi(page, {
        jsonText: JSON.stringify(makeProposalJson(), null, 2),
      });

      const anonContext = await page.context().browser()!.newContext();
      const anonPage = await anonContext.newPage();
      const anonGuards = attachRuntimeGuards(anonPage);
      await anonPage.goto(prop.proposalUrl);

      await expect(anonPage.locator('#diagnostico')).toHaveCount(0);
      await expect(anonPage.locator('#calculadora')).toHaveCount(0);
      await expect(anonPage.getByText(/Propuesta|Miniweb|Reels/i).first()).toBeVisible();
      anonGuards.assertClean();
      await anonContext.close();
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T1-F4-04: Direct navigation to /privacidad renders Spanish privacy notice stating /formulario sends responses to Perquin', async ({
    page,
  }) => {
    const guards = attachRuntimeGuards(page);
    await page.goto('/privacidad');

    const main = page.locator('main');
    await expect(main.getByRole('heading', { name: /Política de privacidad/i })).toBeVisible();
    await expect(main.getByText(/\/formulario.*envía tus respuestas a Perquin/i)).toBeVisible();
    await expect(main.getByText(/se envía al servidor y se almacena.*Perquin/i)).toBeVisible();
    guards.assertClean();
  });

  test('T1-F4-05: Populated buyer localStorage[tu_ruta_2027_data] never pre-fills /formulario fields', async ({
    page,
  }) => {
    const guards = attachRuntimeGuards(page);
    await page.addInitScript(
      ({ key, val }) => {
        window.localStorage.setItem(key, JSON.stringify(val));
      },
      { key: STORAGE_KEY, val: SAMPLE_BUYER_STATE },
    );

    await page.goto('/formulario');
    await expect(page.locator('form')).toBeVisible();
    const inputs = page.locator('form input, form textarea');
    const count = await inputs.count();
    expect(count).toBeGreaterThan(0);
    for (let i = 0; i < count; i += 1) {
      const value = await inputs.nth(i).inputValue();
      expect(value).not.toContain('Miami');
      expect(value).not.toContain('380000');
      expect(value).not.toContain('680-739');
      expect(value).toBe('');
    }
    guards.assertClean();
  });

  // ─── F5: /formulario 4-Step Spanish Intake ─────────────────────────────
  test('T1-F5-01: Step 1 renders in Spanish with Paso 1 de 4 indicator', async ({ page }) => {
    const guards = attachRuntimeGuards(page);
    await page.goto('/formulario');

    await expect(page.getByText(/Paso 1 de 4/i)).toBeVisible();
    await expect(page.locator('form')).toBeVisible();
    await expect(page.getByRole('button', { name: /siguiente|continuar/i }).first()).toBeVisible();
    guards.assertClean();
  });

  test('T1-F5-02: Completing Steps 1–4 captures all 3 contact fields and all 12 guide fields', async ({
    page,
    playwright,
  }) => {
    const guards = attachRuntimeGuards(page);
    const payload = makeIntakePayload();
    const submitted = await fillAndSubmitFormulario(page, payload);
    expect(submitted.status).toBe(201);

    const api = await playwright.request.newContext();
    try {
      await loginAdminApi(api, ADMIN_PASSWORD);
      const detailRes = await getAdminProjectApi(api, submitted.project.id);
      expect(detailRes.status()).toBe(200);
      const detail = (await detailRes.json()) as {
        project: {
          name: string;
          email: string;
          whatsapp: string;
          answers_json?: string;
          answers?: Record<string, string>;
        };
      };
      expect(detail.project.name).toBe(payload.name);
      expect(detail.project.email).toBe(payload.email);
      const answers =
        detail.project.answers ??
        (JSON.parse(detail.project.answers_json ?? '{}') as Record<string, string>);
      for (const [k, v] of Object.entries(payload.answers)) {
        expect(answers[k]).toBe(v);
      }
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T1-F5-03: Navigating Back/Next across 4 steps preserves entered values before final submit', async ({
    page,
  }) => {
    const guards = attachRuntimeGuards(page);
    const payload = makeIntakePayload();
    await page.goto('/formulario');

    const nameInput = page.getByLabel(/nombre completo|tu nombre|^nombre/i).first();
    await nameInput.fill(payload.name);
    const emailInput = page.getByLabel(/correo|email/i).first();
    await emailInput.fill(payload.email);
    const waInput = page.getByLabel(/whatsapp|teléfono/i).first();
    await waInput.fill(payload.whatsapp);
    const marcaInput = page.getByLabel(/marca/i).first();
    if ((await marcaInput.count()) > 0 && (await marcaInput.isVisible())) {
      await marcaInput.fill(payload.answers.marca);
    }

    await page.getByRole('button', { name: /siguiente|continuar/i }).first().click();
    await expect(page.getByText(/Paso 2 de 4/i)).toBeVisible();

    await page.getByRole('button', { name: /anterior|atrás|volver/i }).first().click();
    await expect(page.getByText(/Paso 1 de 4/i)).toBeVisible();
    await expect(nameInput).toHaveValue(payload.name);
    await expect(emailInput).toHaveValue(payload.email);
    guards.assertClean();
  });

  test('T1-F5-04: Submitting /formulario displays Spanish confirmation with unique request_code and privacy assurance', async ({
    page,
  }) => {
    const guards = attachRuntimeGuards(page);
    const payload = makeIntakePayload();
    const submitted = await fillAndSubmitFormulario(page, payload);
    const code = extractRequestCode(submitted.project);

    await expect(page.getByText(new RegExp(escapeRegex(code), 'i')).first()).toBeVisible();
    await expect(page.getByText(/recibid|enviad|solicitud|Perquin/i).first()).toBeVisible();
    guards.assertClean();
  });

  test('T1-F5-05: Re-submitting identical intake deduplicates to a single entry in /panel', async ({
    page,
    playwright,
  }) => {
    const guards = attachRuntimeGuards(page);
    const payload = makeIntakePayload();

    const first = await fillAndSubmitFormulario(page, payload);
    expect(first.deduplicated).toBe(false);

    const second = await fillAndSubmitFormulario(page, payload);
    expect(second.deduplicated).toBe(true);
    expect(second.project.id).toBe(first.project.id);

    const api = await playwright.request.newContext();
    try {
      await loginAdminApi(api, ADMIN_PASSWORD);
      const list = (await (await listAdminProjectsApi(api)).json()) as {
        projects: Array<{ id: string }>;
      };
      expect(list.projects.filter((p) => p.id === first.project.id).length).toBe(1);
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  // ─── F6: /panel Admin Workspace, Prompt & Proposal JSON ────────────────
  test('T1-F6-01: Authenticated /panel lists requests with name, marca, status badge, version, and request_code', async ({
    page,
    playwright,
  }) => {
    const guards = attachRuntimeGuards(page);
    const api = await playwright.request.newContext();
    try {
      const intake = makeIntakePayload();
      const created = (await (await submitIntakeApi(api, intake)).json()) as {
        project: { id: string; request_code?: string; requestCode?: string };
      };
      const code = extractRequestCode(created.project);

      await loginAdminViaUi(page);
      await expect(page.getByText(new RegExp(escapeRegex(code), 'i')).first()).toBeVisible();
      await expect(page.getByText(new RegExp(escapeRegex(intake.answers.marca), 'i')).first()).toBeVisible();
      await expect(page.getByText(new RegExp(escapeRegex(intake.name), 'i')).first()).toBeVisible();
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T1-F6-02: Opening project in /panel displays all 12 guide answers plus contact details', async ({
    page,
    playwright,
  }) => {
    const guards = attachRuntimeGuards(page);
    const api = await playwright.request.newContext();
    try {
      const intake = makeIntakePayload();
      const created = (await (await submitIntakeApi(api, intake)).json()) as {
        project: { id: string; request_code?: string; requestCode?: string };
      };

      await loginAdminViaUi(page);
      await openProjectInPanel(page, extractRequestCode(created.project));

      await expect(page.getByText(intake.email)).toBeVisible();
      for (const value of Object.values(intake.answers)) {
        await expect(page.getByText(value, { exact: false }).first()).toBeVisible();
      }
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T1-F6-03: Copy-prompt control outputs answered questionnaire alongside verbatim Section 9 instruction', async ({
    page,
    playwright,
  }) => {
    const guards = attachRuntimeGuards(page);
    const api = await playwright.request.newContext();
    try {
      const intake = makeIntakePayload();
      const created = (await (await submitIntakeApi(api, intake)).json()) as {
        project: { id: string; request_code?: string; requestCode?: string };
      };

      await loginAdminViaUi(page);
      await openProjectInPanel(page, extractRequestCode(created.project));

      const copyBtn = page
        .getByRole('button', { name: /copiar.*chatgpt|copiar.*instrucci|copiar.*prompt/i })
        .first();
      await expect(copyBtn).toBeVisible();
      await copyBtn.click();

      const copied = await page.evaluate(() => navigator.clipboard.readText());
      for (const paragraph of SECTION_9_PROMPT.split('\n\n')) {
        expect(copied).toContain(paragraph);
      }
      expect(copied).toContain(intake.answers.marca);
      expect(copied).toContain(intake.answers.ofertaPrioritaria);
      expect(copied).toContain(intake.answers.aprobador);
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T1-F6-04: Pasting valid ProposalStructuredContent JSON validates and renders complete Spanish preview', async ({
    page,
    playwright,
  }) => {
    const guards = attachRuntimeGuards(page);
    const api = await playwright.request.newContext();
    try {
      const intake = makeIntakePayload();
      const created = (await (await submitIntakeApi(api, intake)).json()) as {
        project: { id: string; request_code?: string; requestCode?: string };
      };
      const proposal = makeProposalJson();

      await loginAdminViaUi(page);
      await openProjectInPanel(page, extractRequestCode(created.project));

      const labeledJson = page.getByLabel(/json|propuesta estructurada|pegar/i).first();
      const jsonInput =
        (await labeledJson.count()) > 0
          ? labeledJson
          : page.locator('textarea:not([readonly])').last();
      await jsonInput.fill(JSON.stringify(proposal, null, 2));

      const previewBtn = page
        .getByRole('button', { name: /previsualizar|vista previa|validar/i })
        .first();
      if ((await previewBtn.count()) > 0 && (await previewBtn.isVisible())) {
        await previewBtn.click();
      }

      const preview = page.getByRole('article', { name: /Vista previa/i }).or(page.locator('article')).first();
      await expect(preview.getByText(proposal.title)).toBeVisible();
      await expect(preview.getByText(proposal.headline)).toBeVisible();
      await expect(preview.getByText(proposal.summary)).toBeVisible();
      await expect(preview.getByText(proposal.audience)).toBeVisible();
      await expect(preview.getByText(proposal.positioning)).toBeVisible();
      for (const color of proposal.colors) {
        await expect(preview.getByText(color)).toBeVisible();
      }
      await expect(preview.getByText(proposal.sections.facts[0])).toBeVisible();
      await expect(preview.getByText(proposal.sections.pending[0])).toBeVisible();
      await expect(preview.getByText(proposal.sections.pageOutline[0].section)).toBeVisible();
      await expect(preview.getByText(proposal.sections.pageOutline[0].purpose)).toBeVisible();
      await expect(preview.getByText(proposal.sections.sampleScript)).toBeVisible();
      await expect(preview.getByText(proposal.sections.sampleCaption)).toBeVisible();
      await expect(preview.getByText(proposal.reels[0].title)).toBeVisible();
      await expect(preview.getByText(proposal.reels[0].hook)).toBeVisible();
      await expect(preview.getByText(proposal.reels[0].description)).toBeVisible();
      await expect(preview.getByText(proposal.scope[0])).toBeVisible();
      await expect(preview.getByText(proposal.schedule.startCondition)).toBeVisible();
      await expect(preview.getByText(proposal.schedule.milestones[0].name)).toBeVisible();
      await expect(preview.getByText(proposal.schedule.milestones[0].timing)).toBeVisible();
      await expect(preview.getByText(proposal.exclusions[0])).toBeVisible();
      await expect(preview.getByText(proposal.responsibilities.client[0])).toBeVisible();
      await expect(preview.getByText(proposal.responsibilities.perquin[0])).toBeVisible();
      await expect(preview.getByText(proposal.revisions)).toBeVisible();
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T1-F6-05: fees block displays separately from realtor stated presupuestoProyecto', async ({
    page,
    playwright,
  }) => {
    const guards = attachRuntimeGuards(page);
    const api = await playwright.request.newContext();
    try {
      const intake = makeIntakePayload({
        answers: { presupuestoProyecto: 'USD $450 (presupuesto clienta)' },
      });
      const created = (await (await submitIntakeApi(api, intake)).json()) as {
        project: { id: string; request_code?: string; requestCode?: string };
      };
      const proposal = makeProposalJson({
        fees: {
          pilotPrice: 'USD $650',
          currency: 'USD',
          externalCosts: 'Dominio y anuncios aparte',
          paymentTerms: '50% inicio, 50% entrega',
          note: 'Tarifa profesional Perquin separada del presupuesto declarado.',
        },
      });

      await loginAdminViaUi(page);
      await openProjectInPanel(page, extractRequestCode(created.project));
      await expect(page.getByText('USD $450 (presupuesto clienta)').first()).toBeVisible();
      const prop = await createProposalInPanelViaUi(page, {
        jsonText: JSON.stringify(proposal, null, 2),
      });

      await expect(page.getByRole('article').getByText('USD $650')).toBeVisible();
      await page.goto(prop.proposalUrl);
      await expect(page.getByText('USD $650').first()).toBeVisible();
      await expect(page.getByText('Tarifa profesional Perquin separada').first()).toBeVisible();
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  // ─── F7: Proposal PDF Generation, Print, Upload & Page Inspection ──────
  test('T1-F7-01: Admin can generate/download proposal PDF directly from /panel containing structured sections', async ({
    page,
    playwright,
  }) => {
    const guards = attachRuntimeGuards(page);
    const api = await playwright.request.newContext();
    try {
      const intake = makeIntakePayload();
      const created = (await (await submitIntakeApi(api, intake)).json()) as {
        project: { id: string; request_code?: string; requestCode?: string };
      };
      const proposal = makeProposalJson();

      await loginAdminViaUi(page);
      await openProjectInPanel(page, extractRequestCode(created.project));

      const labeledJson = page.getByLabel(/json|propuesta estructurada|pegar/i).first();
      const jsonInput =
        (await labeledJson.count()) > 0
          ? labeledJson
          : page.locator('textarea:not([readonly])').last();
      await jsonInput.fill(JSON.stringify(proposal, null, 2));

      const downloadBtn = page
        .getByRole('button', { name: /descargar pdf|generar pdf|exportar pdf/i })
        .first();
      await expect(downloadBtn).toBeVisible();

      const downloadPromise = page.waitForEvent('download');
      await downloadBtn.click();
      const download = await downloadPromise;
      const downloadPath = await download.path();
      expect(downloadPath).toBeTruthy();
      const pdfBytes = fs.readFileSync(downloadPath!);

      assertPdfPageByPageIntegrity(pdfBytes, {
        minPages: 1,
        expectedSubstrings: [proposal.title, proposal.headline, proposal.fees.pilotPrice],
      });
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T1-F7-02: @media print view on /panel and /propuesta/[token] hides .no-print controls and preserves proposal content', async ({
    page,
    playwright,
  }) => {
    const guards = attachRuntimeGuards(page);
    const api = await playwright.request.newContext();
    try {
      const intake = makeIntakePayload();
      const created = (await (await submitIntakeApi(api, intake)).json()) as {
        project: { id: string; request_code?: string; requestCode?: string };
      };
      const proposal = makeProposalJson();

      await loginAdminViaUi(page);
      await openProjectInPanel(page, extractRequestCode(created.project));
      const prop = await createProposalInPanelViaUi(page, {
        jsonText: JSON.stringify(proposal, null, 2),
      });

      await page.emulateMedia({ media: 'print' });
      const panelOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      );
      expect(panelOverflow).toBe(true);
      await expect(
        page.getByRole('article', { name: /Vista previa/i }).or(page.locator('article')).first().getByText(proposal.title),
      ).toBeVisible();

      await page.emulateMedia({ media: 'screen' });
      await page.goto(prop.proposalUrl);
      await page.emulateMedia({ media: 'print' });

      const noPrintCount = await page.locator('.no-print').count();
      for (let i = 0; i < noPrintCount; i += 1) {
        await expect(page.locator('.no-print').nth(i)).toBeHidden();
      }
      await expect(page.getByText(proposal.title)).toBeVisible();
      const propOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      );
      expect(propOverflow).toBe(true);
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T1-F7-03: Admin can attach reviewed PDF <= 5MB when saving proposal and see metadata in /panel', async ({
    page,
    playwright,
  }) => {
    const guards = attachRuntimeGuards(page);
    const api = await playwright.request.newContext();
    try {
      const intake = makeIntakePayload();
      const created = (await (await submitIntakeApi(api, intake)).json()) as {
        project: { id: string; request_code?: string; requestCode?: string };
      };
      const pdfBytes = generateValidProposalPdf({
        title: 'Propuesta Adjunta Revisada',
        version: 'v1',
        brand: intake.answers.marca,
      });

      await loginAdminViaUi(page);
      await openProjectInPanel(page, extractRequestCode(created.project));
      const prop = await createProposalInPanelViaUi(page, {
        jsonText: JSON.stringify(makeProposalJson(), null, 2),
        pdfBuffer: pdfBytes,
        pdfFilename: 'piloto-revisado-v1.pdf',
      });
      expect([200, 201]).toContain(prop.status);

      await expect(page.getByText(/piloto-revisado-v1\.pdf|PDF adjunto/i).first()).toBeVisible();
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T1-F7-04: Saving proposal creates shareable per-version link /propuesta/[token] displayed in /panel', async ({
    page,
    playwright,
  }) => {
    const guards = attachRuntimeGuards(page);
    const api = await playwright.request.newContext();
    try {
      const intake = makeIntakePayload();
      const created = (await (await submitIntakeApi(api, intake)).json()) as {
        project: { id: string; request_code?: string; requestCode?: string };
      };

      await loginAdminViaUi(page);
      await openProjectInPanel(page, extractRequestCode(created.project));
      const prop = await createProposalInPanelViaUi(page, {
        jsonText: JSON.stringify(makeProposalJson(), null, 2),
      });

      await expect(
        page.getByText(new RegExp(escapeRegex(`/propuesta/${prop.token}`))).first(),
      ).toBeVisible();
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T1-F7-05: Page-by-page PDF inspection confirms legible text, valid margins, and zero clipped content', async ({
    page,
    playwright,
  }) => {
    const guards = attachRuntimeGuards(page);
    const api = await playwright.request.newContext();
    try {
      const intake = makeIntakePayload();
      const created = (await (await submitIntakeApi(api, intake)).json()) as {
        project: { id: string; request_code?: string; requestCode?: string };
      };
      const proposal = makeProposalJson();
      const pdfBytes = generateValidProposalPdf({
        title: proposal.title,
        version: 'v1',
        brand: intake.answers.marca,
        headline: proposal.headline,
        bodyLines: [
          `Público objetivo: ${proposal.audience}`,
          `Posicionamiento: ${proposal.positioning}`,
          `Guion de muestra: ${proposal.sections.sampleScript}`,
          `Honorarios: ${proposal.fees.pilotPrice} (${proposal.fees.paymentTerms})`,
          `Revisiones: ${proposal.revisions}`,
        ],
        minPages: 2,
      });

      await loginAdminViaUi(page);
      await openProjectInPanel(page, extractRequestCode(created.project));
      const prop = await createProposalInPanelViaUi(page, {
        jsonText: JSON.stringify(proposal, null, 2),
        pdfBuffer: pdfBytes,
      });

      const fetched = await getProposalPdfApi(api, prop.token);
      expect(fetched.status()).toBe(200);
      assertPdfPageByPageIntegrity(await fetched.body(), {
        minPages: 2,
        expectedSubstrings: [proposal.title, proposal.headline, proposal.fees.pilotPrice],
      });
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  // ─── F8: /propuesta/[token] Client Review, Versioning & Approval ───────
  test('T1-F8-01: Public visitor without admin session opens /propuesta/[token] and views proposal + attached PDF', async ({
    page,
    playwright,
  }) => {
    const guards = attachRuntimeGuards(page);
    const api = await playwright.request.newContext();
    try {
      const intake = makeIntakePayload();
      const created = (await (await submitIntakeApi(api, intake)).json()) as {
        project: { id: string; request_code?: string; requestCode?: string };
      };
      const proposal = makeProposalJson();
      const pdfBytes = generateValidProposalPdf({
        title: proposal.title,
        version: 'v1',
        brand: intake.answers.marca,
      });

      await loginAdminViaUi(page);
      await openProjectInPanel(page, extractRequestCode(created.project));
      const prop = await createProposalInPanelViaUi(page, {
        jsonText: JSON.stringify(proposal, null, 2),
        pdfBuffer: pdfBytes,
      });

      const clientCtx = await page.context().browser()!.newContext();
      const clientPage = await clientCtx.newPage();
      const clientGuards = attachRuntimeGuards(clientPage);
      await clientPage.goto(prop.proposalUrl);

      await expect(clientPage.getByText(proposal.title)).toBeVisible();
      await expect(clientPage.getByText(proposal.headline)).toBeVisible();
      await expect(
        clientPage.getByRole('link', { name: /pdf|descargar/i }).or(clientPage.locator('iframe[src*="/pdf"]')).first(),
      ).toBeVisible();
      clientGuards.assertClean();
      await clientCtx.close();
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T1-F8-02: Client submits concrete change request; status updates to changes_requested and feedback persists', async ({
    page,
    playwright,
  }) => {
    const guards = attachRuntimeGuards(page);
    const api = await playwright.request.newContext();
    try {
      const intake = makeIntakePayload();
      const created = (await (await submitIntakeApi(api, intake)).json()) as {
        project: { id: string; request_code?: string; requestCode?: string };
      };

      await loginAdminViaUi(page);
      await openProjectInPanel(page, extractRequestCode(created.project));
      const prop = await createProposalInPanelViaUi(page, {
        jsonText: JSON.stringify(makeProposalJson(), null, 2),
      });

      const clientCtx = await page.context().browser()!.newContext();
      const clientPage = await clientCtx.newPage();
      const clientGuards = attachRuntimeGuards(clientPage);
      await clientPage.goto(prop.proposalUrl);

      const fb = await submitClientFeedbackViaUi(clientPage, {
        decision: 'changes_requested',
        approverName: 'Laura Méndez',
        comments: 'Por favor ajustar el Reel 3 y adelantar la entrega al Día 4.',
      });
      expect(fb.status).toBe(200);

      await clientPage.reload();
      await expect(clientPage.getByText(/Por favor ajustar el Reel 3/i)).toBeVisible();
      clientGuards.assertClean();
      await clientCtx.close();
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T1-F8-03: Admin creates v2 after change request; v1 stays intact with own token/PDF and v2 gets distinct token', async ({
    page,
    playwright,
  }) => {
    const guards = attachRuntimeGuards(page);
    const api = await playwright.request.newContext();
    try {
      const intake = makeIntakePayload();
      const created = (await (await submitIntakeApi(api, intake)).json()) as {
        project: { id: string; request_code?: string; requestCode?: string };
      };
      const v1Json = makeProposalJson();
      const v1Pdf = generateValidProposalPdf({
        title: v1Json.title,
        version: 'v1',
        brand: intake.answers.marca,
      });

      await loginAdminViaUi(page);
      await openProjectInPanel(page, extractRequestCode(created.project));
      const v1 = await createProposalInPanelViaUi(page, {
        jsonText: JSON.stringify(v1Json, null, 2),
        pdfBuffer: v1Pdf,
      });

      await submitFeedbackApi(api, v1.token, {
        decision: 'changes_requested',
        approverName: 'Laura Méndez',
        comments: 'Actualizar Reel 3 en v2.',
      });

      const v2Json = makeProposalV2Json(v1Json);
      const v2Pdf = generateValidProposalPdf({
        title: v2Json.title,
        version: 'v2',
        brand: intake.answers.marca,
      });

      await page.reload();
      await openProjectInPanel(page, extractRequestCode(created.project));
      const v2 = await createProposalInPanelViaUi(page, {
        jsonText: JSON.stringify(v2Json, null, 2),
        pdfBuffer: v2Pdf,
      });

      expect(v2.token).not.toBe(v1.token);

      const v1Public = (await (await getProposalByTokenApi(api, v1.token)).json()) as {
        isCurrentVersion: boolean;
        proposal: { version: number };
      };
      expect(v1Public.isCurrentVersion).toBe(false);
      expect(v1Public.proposal.version).toBe(1);

      const v1PdfServed = await (await getProposalPdfApi(api, v1.token)).body();
      expect(Buffer.compare(v1PdfServed, v1Pdf)).toBe(0);

      const v2PdfServed = await (await getProposalPdfApi(api, v2.token)).body();
      expect(Buffer.compare(v2PdfServed, v2Pdf)).toBe(0);
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T1-F8-04: Client approves v2 with approver name and comments; UI displays confirmation with name, date, v2, comments', async ({
    page,
    playwright,
  }) => {
    const guards = attachRuntimeGuards(page);
    const api = await playwright.request.newContext();
    try {
      const intake = makeIntakePayload();
      const created = (await (await submitIntakeApi(api, intake)).json()) as {
        project: { id: string; request_code?: string; requestCode?: string };
      };
      const v1Json = makeProposalJson();

      await loginAdminViaUi(page);
      await openProjectInPanel(page, extractRequestCode(created.project));
      const v1 = await createProposalInPanelViaUi(page, {
        jsonText: JSON.stringify(v1Json, null, 2),
      });
      await submitFeedbackApi(api, v1.token, {
        decision: 'changes_requested',
        approverName: 'Laura Méndez',
        comments: 'Emitir v2.',
      });

      await page.reload();
      await openProjectInPanel(page, extractRequestCode(created.project));
      const v2 = await createProposalInPanelViaUi(page, {
        jsonText: JSON.stringify(makeProposalV2Json(v1Json), null, 2),
      });

      const clientCtx = await page.context().browser()!.newContext();
      const clientPage = await clientCtx.newPage();
      const clientGuards = attachRuntimeGuards(clientPage);
      await clientPage.goto(v2.proposalUrl);

      const approval = await submitClientFeedbackViaUi(clientPage, {
        decision: 'approved',
        approverName: 'Laura Méndez',
        comments: 'Apruebo la propuesta v2 completa para iniciar producción.',
      });
      expect(approval.status).toBe(200);

      await expect(clientPage.getByText(/Laura Méndez/).first()).toBeVisible();
      await expect(clientPage.getByText(/v2|versión 2/i).first()).toBeVisible();
      await expect(clientPage.getByText(/Apruebo la propuesta v2 completa/i)).toBeVisible();
      await expect(
        clientPage.getByText(/Registrado el (?:.*\d{1,2}.*20\d{2}|.*20\d{2}.*\d{1,2})/i).first(),
      ).toBeVisible();
      clientGuards.assertClean();
      await clientCtx.close();
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T1-F8-05: Reloading /propuesta/[v2_token] and /panel after v2 approval retains approver, date, version, comments, and v2 PDF', async ({
    page,
    playwright,
  }) => {
    const guards = attachRuntimeGuards(page);
    const api = await playwright.request.newContext();
    try {
      const intake = makeIntakePayload();
      const created = (await (await submitIntakeApi(api, intake)).json()) as {
        project: { id: string; request_code?: string; requestCode?: string };
      };
      const code = extractRequestCode(created.project);
      const v1Json = makeProposalJson();

      await loginAdminViaUi(page);
      await openProjectInPanel(page, code);
      const v1 = await createProposalInPanelViaUi(page, {
        jsonText: JSON.stringify(v1Json, null, 2),
      });
      await submitFeedbackApi(api, v1.token, {
        decision: 'changes_requested',
        approverName: 'Laura Méndez',
        comments: 'Ajuste v2.',
      });

      const v2Json = makeProposalV2Json(v1Json);
      const v2Pdf = generateValidProposalPdf({
        title: v2Json.title,
        version: 'v2',
        brand: intake.answers.marca,
      });

      await page.reload();
      await openProjectInPanel(page, code);
      const v2 = await createProposalInPanelViaUi(page, {
        jsonText: JSON.stringify(v2Json, null, 2),
        pdfBuffer: v2Pdf,
      });

      const clientCtx = await page.context().browser()!.newContext();
      const clientPage = await clientCtx.newPage();
      const clientGuards = attachRuntimeGuards(clientPage);
      await clientPage.goto(v2.proposalUrl);
      await submitClientFeedbackViaUi(clientPage, {
        decision: 'approved',
        approverName: 'Laura Méndez',
        comments: 'Confirmación final v2 persistente.',
      });

      await clientPage.reload();
      await expect(clientPage.getByText('Laura Méndez').first()).toBeVisible();
      await expect(clientPage.getByText(/Confirmación final v2 persistente/i)).toBeVisible();
      await expect(clientPage.getByText(/v2|versión 2/i).first()).toBeVisible();
      await expect(
        clientPage.getByText(/Registrado el (?:.*\d{1,2}.*20\d{2}|.*20\d{2}.*\d{1,2})/i).first(),
      ).toBeVisible();
      await expect(clientPage.getByRole('link', { name: /pdf|descargar/i }).first()).toBeVisible();

      const pdfRes = await getProposalPdfApi(api, v2.token);
      expect(pdfRes.status()).toBe(200);
      expect(Buffer.compare(await pdfRes.body(), v2Pdf)).toBe(0);

      await page.reload();
      await openProjectInPanel(page, code);
      await expect(page.getByText('Laura Méndez').first()).toBeVisible();
      await expect(page.getByText(/Confirmación final v2 persistente/i)).toBeVisible();
      clientGuards.assertClean();
      await clientCtx.close();
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });
});
