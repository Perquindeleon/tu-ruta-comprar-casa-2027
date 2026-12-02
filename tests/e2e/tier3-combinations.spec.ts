import { expect, test } from '@playwright/test';
import {
  getAdminProjectApi,
  getProposalPdfApi,
  listAdminProjectsApi,
  loginAdminApi,
  postProposalRawApi,
  startProductionApi,
  submitFeedbackApi,
  submitIntakeApi,
} from './helpers/api-client.ts';
import {
  ADMIN_PASSWORD,
  attachRuntimeGuards,
  captureProposalRequestShape,
  createProposalInPanelViaUi,
  escapeRegex,
  extractRequestCode,
  fillAndSubmitFormulario,
  loginAdminViaUi,
  makeIntakePayload,
  makeProposalJson,
  makeProposalV2Json,
  openProjectInPanel,
  SAMPLE_BUYER_STATE,
  SECTION_9_PROMPT,
  STORAGE_KEY,
} from './helpers/fixtures.ts';
import {
  assertPdfPageByPageIntegrity,
  generateFakeNonPdf,
  generateOversizedPdf,
  generateValidProposalPdf,
} from './helpers/pdf-inspector.ts';

function replacePdfInEnvelope(obj: unknown, newBase64: string): unknown {
  if (typeof obj !== 'object' || obj === null) {
    return obj;
  }
  const clone = structuredClone(obj) as Record<string, unknown>;
  for (const [k, v] of Object.entries(clone)) {
    if (typeof v === 'string' && (v.startsWith('JVBERi') || /pdf.*base64|base64/i.test(k))) {
      clone[k] = newBase64;
    } else if (typeof v === 'object' && v !== null) {
      clone[k] = replacePdfInEnvelope(v, newBase64);
    }
  }
  return clone;
}

test.describe('Tier 3 — Cross-Feature Pairwise Combinations', () => {
  test('T3-01 (F4 x F5): Buyer calculator data stays isolated when visiting and submitting /formulario @portal', async ({
    page,
    playwright,
  }) => {
    const guards = attachRuntimeGuards(page);
    await page.goto('/');
    await page.evaluate(
      ({ key, val }) => window.localStorage.setItem(key, JSON.stringify(val)),
      { key: STORAGE_KEY, val: SAMPLE_BUYER_STATE },
    );

    const payload = makeIntakePayload();
    const submitted = await fillAndSubmitFormulario(page, payload);
    expect(submitted.status).toBe(201);

    const storedAfter = await page.evaluate((k) => window.localStorage.getItem(k), STORAGE_KEY);
    expect(JSON.parse(storedAfter!)).toEqual(SAMPLE_BUYER_STATE);

    const api = await playwright.request.newContext();
    try {
      await loginAdminApi(api, ADMIN_PASSWORD);
      const detail = (await (await getAdminProjectApi(api, submitted.project.id)).json()) as {
        project: { answers_json?: string; answers?: Record<string, string> };
      };
      const serialized = JSON.stringify(detail.project);
      expect(serialized).not.toContain('Miami');
      expect(serialized).not.toContain('380000');
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T3-02 (F5 x F1): Mobile 390x844 /formulario submission plus normalized repeat produces 1 project in /panel @portal', async ({
    page,
    playwright,
  }) => {
    const guards = attachRuntimeGuards(page);
    await page.setViewportSize({ width: 390, height: 844 });

    const base = makeIntakePayload();
    const first = await fillAndSubmitFormulario(page, base);
    expect(first.deduplicated).toBe(false);

    const normalizedRepeat = {
      ...base,
      clientSubmissionId: `mobile-repeat-${Date.now()}`,
      email: `  ${base.email.toUpperCase()}  `,
      whatsapp: base.whatsapp.replace(/[^\d]/g, ''),
    };
    const second = await fillAndSubmitFormulario(page, normalizedRepeat);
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

  test('T3-03 (F1 x F6): Project created via /formulario serializes all 12 answers into Section 9 ChatGPT prompt @portal', async ({
    page,
  }) => {
    const guards = attachRuntimeGuards(page);
    const intake = makeIntakePayload();
    const submitted = await fillAndSubmitFormulario(page, intake);
    const code = extractRequestCode(submitted.project);

    await loginAdminViaUi(page);
    await openProjectInPanel(page, code);

    const copyBtn = page
      .getByRole('button', { name: /copiar.*chatgpt|copiar.*instrucci|copiar.*prompt/i })
      .first();
    await copyBtn.click();
    await expect(page.getByText(/copiados al portapapeles/i).first()).toBeVisible();

    const copied = await page.evaluate(() => navigator.clipboard.readText());
    for (const para of SECTION_9_PROMPT.split('\n\n')) {
      expect(copied).toContain(para);
    }
    for (const answerVal of Object.values(intake.answers)) {
      expect(copied).toContain(answerVal);
    }
    guards.assertClean();
  });

  test('T3-04 (F6 x F3 x F7): Admin saves JSON + reviewed PDF v1 -> /propuesta/[v1_token] renders preview and streams exact PDF @portal', async ({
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
      });

      await loginAdminViaUi(page);
      await openProjectInPanel(page, extractRequestCode(created.project));
      const v1 = await createProposalInPanelViaUi(page, {
        jsonText: JSON.stringify(proposal, null, 2),
        pdfBuffer: pdfBytes,
      });

      await page.goto(v1.proposalUrl);
      await expect(page.getByText(proposal.title)).toBeVisible();
      await expect(page.getByText(proposal.headline)).toBeVisible();

      const pdfRes = await getProposalPdfApi(api, v1.token);
      expect(pdfRes.status()).toBe(200);
      const served = await pdfRes.body();
      expect(Buffer.compare(served, pdfBytes)).toBe(0);
      assertPdfPageByPageIntegrity(served, { expectedSubstrings: [proposal.title] });
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T3-05 (F2 x F6): Unauthenticated /panel & proposal API blocked (401); after login workflow succeeds @portal', async ({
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

      await page.goto('/panel');
      await expect(page.locator('input[type="password"]').first()).toBeVisible();
      await expect(page.getByText(intake.answers.marca)).toHaveCount(0);

      const unauthCreate = await postProposalRawApi(api, created.project.id, {});
      expect(unauthCreate.status()).toBe(401);

      await loginAdminViaUi(page);
      await openProjectInPanel(page, extractRequestCode(created.project));
      const v1 = await createProposalInPanelViaUi(page, {
        jsonText: JSON.stringify(makeProposalJson(), null, 2),
      });
      expect([200, 201]).toContain(v1.status);
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T3-06 (F8 x F1 x F2): v1 changes -> v2 under_review -> premature prod 409 -> v1 approve 409 -> v2 approve -> start-production 200 @portal', async ({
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
        comments: 'Cambiar gancho Reel 3.',
      });

      await page.reload();
      await openProjectInPanel(page, code);
      const v2 = await createProposalInPanelViaUi(page, {
        jsonText: JSON.stringify(makeProposalV2Json(v1Json), null, 2),
      });

      await loginAdminApi(api, ADMIN_PASSWORD);
      expect((await startProductionApi(api, created.project.id)).status()).toBe(409);

      expect(
        (
          await submitFeedbackApi(api, v1.token, {
            decision: 'approved',
            approverName: 'Laura Méndez',
            comments: 'Intento v1.',
          })
        ).status(),
      ).toBe(409);

      expect(
        (
          await submitFeedbackApi(api, v2.token, {
            decision: 'approved',
            approverName: 'Laura Méndez',
            comments: 'Aprobación v2.',
          })
        ).status(),
      ).toBe(200);

      expect((await startProductionApi(api, created.project.id)).status()).toBe(200);
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T3-07 (F7 x F8): v1 PDF and v2 PDF remain distinct and independently retrievable by token @portal', async ({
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
      const v1Pdf = generateValidProposalPdf({
        title: 'Propuesta v1 Original',
        version: 'v1',
        brand: intake.answers.marca,
      });

      await loginAdminViaUi(page);
      await openProjectInPanel(page, code);
      const v1 = await createProposalInPanelViaUi(page, {
        jsonText: JSON.stringify(v1Json, null, 2),
        pdfBuffer: v1Pdf,
      });

      await submitFeedbackApi(api, v1.token, {
        decision: 'changes_requested',
        approverName: 'Laura Méndez',
        comments: 'Generar v2.',
      });

      const v2Json = makeProposalV2Json(v1Json);
      const v2Pdf = generateValidProposalPdf({
        title: 'Propuesta v2 Actualizada',
        version: 'v2',
        brand: intake.answers.marca,
      });

      await page.reload();
      await openProjectInPanel(page, code);
      const v2 = await createProposalInPanelViaUi(page, {
        jsonText: JSON.stringify(v2Json, null, 2),
        pdfBuffer: v2Pdf,
      });

      const servedV1 = await (await getProposalPdfApi(api, v1.token)).body();
      const servedV2 = await (await getProposalPdfApi(api, v2.token)).body();
      expect(Buffer.compare(servedV1, v1Pdf)).toBe(0);
      expect(Buffer.compare(servedV2, v2Pdf)).toBe(0);
      expect(Buffer.compare(servedV1, servedV2)).not.toBe(0);
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T3-08 (F4 x F8): Public client opens /propuesta/[token] and downloads PDF while admin endpoints return 401 @portal', async ({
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
        title: 'Propuesta Publica',
        version: 'v1',
        brand: intake.answers.marca,
      });

      await loginAdminViaUi(page);
      await openProjectInPanel(page, extractRequestCode(created.project));
      const v1 = await createProposalInPanelViaUi(page, {
        jsonText: JSON.stringify(makeProposalJson(), null, 2),
        pdfBuffer: pdfBytes,
      });

      const clientCtx = await page.context().browser()!.newContext();
      const clientPage = await clientCtx.newPage();
      const clientGuards = attachRuntimeGuards(clientPage);
      await clientPage.goto(v1.proposalUrl);
      await expect(clientPage.getByText(/Propuesta|Miniweb/i).first()).toBeVisible();

      const adminCheckStatus = await clientPage.evaluate(async (pid) => {
        const res = await fetch(`/api/admin/projects/${pid}`);
        return res.status;
      }, created.project.id);
      expect(adminCheckStatus).toBe(401);

      const pdfStatus = await clientPage.evaluate(async (tok) => {
        const res = await fetch(`/api/proposals/${tok}/pdf`);
        return res.status;
      }, v1.token);
      expect(pdfStatus).toBe(200);
      clientGuards.assertClean();
      await clientCtx.close();
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T3-09 (F3 x F7): Invalid >5MB PDF fails during v2 creation without mutating v1 or advancing version @portal', async ({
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
      const v1Pdf = generateValidProposalPdf({
        title: 'v1 Valid',
        version: 'v1',
        brand: intake.answers.marca,
      });

      await loginAdminViaUi(page);
      await openProjectInPanel(page, code);
      const captured = await captureProposalRequestShape(page, {
        jsonText: JSON.stringify(v1Json, null, 2),
        pdfBuffer: v1Pdf,
      });
      expect([200, 201]).toContain(captured.status);

      await submitFeedbackApi(api, captured.token, {
        decision: 'changes_requested',
        approverName: 'Laura Méndez',
        comments: 'Preparar v2.',
      });

      await loginAdminApi(api, ADMIN_PASSWORD);
      const oversizedV2Envelope = replacePdfInEnvelope(
        captured.postData,
        generateOversizedPdf().toString('base64'),
      );
      const v2Fail = await postProposalRawApi(api, created.project.id, oversizedV2Envelope);
      expect([400, 413]).toContain(v2Fail.status());

      const fakeMagicV2Envelope = replacePdfInEnvelope(
        captured.postData,
        generateFakeNonPdf().toString('base64'),
      );
      const v2FakeFail = await postProposalRawApi(api, created.project.id, fakeMagicV2Envelope);
      expect(v2FakeFail.status()).toBe(400);

      const detail = (await (await getAdminProjectApi(api, created.project.id)).json()) as {
        project: { current_version?: number; currentVersion?: number };
        proposals: Array<{ version: number }>;
      };
      expect(detail.project.current_version ?? detail.project.currentVersion).toBe(1);
      expect(detail.proposals.length).toBe(1);
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T3-10 (F10 x F4 x F5): Starting on / in EN -> clicking R5 entry navigates to /formulario keeping buyer data isolated @r5', async ({
    page,
  }) => {
    const guards = attachRuntimeGuards(page);
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/');
    await page.evaluate(
      ({ key, val }) => window.localStorage.setItem(key, JSON.stringify(val)),
      { key: STORAGE_KEY, val: SAMPLE_BUYER_STATE },
    );

    await page.getByRole('button', { name: 'EN', exact: true }).click();
    const r5Link = page
      .locator('nav')
      .getByRole('link', { name: /Realtor/i })
      .or(page.locator('nav').getByRole('button', { name: /Realtor/i }))
      .first();
    await r5Link.click();
    await expect(page).toHaveURL(/\/formulario/);
    await expect(page.locator('form')).toBeVisible();

    const inputs = page.locator('form input, form textarea');
    const count = await inputs.count();
    expect(count).toBeGreaterThan(0);
    for (let i = 0; i < count; i += 1) {
      expect(await inputs.nth(i).inputValue()).toBe('');
    }
    guards.assertClean();
  });

  test('T3-11 (F10 x F4): LegalModal privacy disclosure references /privacidad and aligns with /formulario server transmission @r5', async ({
    page,
  }) => {
    const guards = attachRuntimeGuards(page);
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/');

    const openPrivacy = page
      .locator('footer')
      .getByRole('button', { name: /Política de Privacidad/i })
      .first();
    await openPrivacy.scrollIntoViewIfNeeded();
    await openPrivacy.click();

    await expect(page.getByText(/\/privacidad/i).first()).toBeVisible();
    await expect(page.getByText(/Perquin/i).first()).toBeVisible();

    await page.goto('/privacidad');
    await expect(page.getByText(/Perquin/i).first()).toBeVisible();
    await expect(page.getByText(/\/formulario/i).first()).toBeVisible();
    guards.assertClean();
  });

  test('T3-12 (F10 x F1): Navigating from / Pre-FAQ CTA -> submitting /formulario -> verifying project in /panel @r5', async ({
    page,
  }) => {
    const guards = attachRuntimeGuards(page);
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/');

    const cta = page
      .getByRole('link', { name: /Solicitar mi propuesta/i })
      .or(page.getByRole('button', { name: /Solicitar mi propuesta/i }))
      .first();
    await cta.scrollIntoViewIfNeeded();
    await cta.click();
    await expect(page).toHaveURL(/\/formulario/);

    const intake = makeIntakePayload();
    const submitted = await fillAndSubmitFormulario(page, intake);
    const code = extractRequestCode(submitted.project);

    await loginAdminViaUi(page);
    const sidebarProject = page
      .locator('aside')
      .getByRole('button', { name: new RegExp(escapeRegex(code), 'i') });
    await expect(sidebarProject).toBeVisible();
    await expect(sidebarProject.locator('p').first()).toHaveText(intake.answers.marca);
    await sidebarProject.click();
    await expect(
      page
        .locator('aside + div section')
        .first()
        .getByRole('heading', { name: intake.answers.marca, exact: true }),
    ).toBeVisible();
    guards.assertClean();
  });
});
