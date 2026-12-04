import fs from 'node:fs';
import { expect, test } from '@playwright/test';
import {
  getAdminProjectApi,
  getProposalByTokenApi,
  getProposalPdfApi,
  listAdminProjectsApi,
  loginAdminApi,
  postProposalPdfRawApi,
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
  EMPTY_REELS_JSON,
  extractRequestCode,
  fillVisibleIntakeStepFields,
  INVALID_JSON_SYNTAX,
  loginAdminViaUi,
  makeIntakePayload,
  makeProposalJson,
  makeProposalV2Json,
  MISSING_FEES_JSON,
  openProjectInPanel,
  replaceProposalPdfInPanelViaUi,
  SAMPLE_BUYER_STATE,
  STORAGE_KEY,
  WRONG_COLORS_COUNT_JSON,
} from './helpers/fixtures.ts';
import {
  assertPdfPageByPageIntegrity,
  generateFakeNonPdf,
  generateNearLimitPdf,
  generateOversizedPdf,
  generateValidProposalPdf,
} from './helpers/pdf-inspector.ts';

function replacePdfBase64InEnvelope(obj: unknown, newBase64: string): unknown {
  if (typeof obj !== 'object' || obj === null) {
    return obj;
  }
  const clone = structuredClone(obj) as Record<string, unknown>;
  for (const [k, v] of Object.entries(clone)) {
    if (typeof v === 'string' && (v.startsWith('JVBERi') || /pdf.*base64|base64/i.test(k))) {
      clone[k] = newBase64;
    } else if (typeof v === 'object' && v !== null) {
      clone[k] = replacePdfBase64InEnvelope(v, newBase64);
    }
  }
  return clone;
}

function replaceProposalContentInEnvelope(obj: unknown, invalidContent: unknown): unknown {
  if (typeof obj !== 'object' || obj === null) {
    return invalidContent;
  }
  const clone = structuredClone(obj) as Record<string, unknown>;
  if ('content' in clone) {
    clone.content = invalidContent;
    return clone;
  }
  if ('proposal' in clone) {
    clone.proposal = invalidContent;
    return clone;
  }
  if ('structuredContent' in clone) {
    clone.structuredContent = invalidContent;
    return clone;
  }
  return invalidContent;
}

test.describe('Tier 2 — Portal Boundaries & Corner Cases (F1–F8) @portal', () => {
  // ─── F1 Boundaries ─────────────────────────────────────────────────────
  test('T2-F1-01: Duplicate submission differing only in email case/whitespace and WhatsApp punctuation deduplicates', async ({
    playwright,
  }) => {
    const api = await playwright.request.newContext();
    try {
      const uid = Date.now();
      const first = makeIntakePayload({
        clientSubmissionId: `dedup-a-${uid}`,
        email: `realtor.case.${uid}@sdq.do`,
        whatsapp: '18095550199',
        answers: {
          marca: `Marca Élite ${uid}`,
          ofertaPrioritaria: `Apartamentos Naco ${uid}`,
        },
      });
      const second = makeIntakePayload({
        clientSubmissionId: `dedup-b-${uid}`,
        email: `  REALTOR.CASE.${uid}@SDQ.DO  `,
        whatsapp: '+1 (809) 555-0199',
        answers: {
          marca: `  marca élite ${uid} `,
          ofertaPrioritaria: `apartamentos naco ${uid}`,
        },
      });

      const r1 = await submitIntakeApi(api, first);
      expect(r1.status()).toBe(201);
      const b1 = (await r1.json()) as { project: { id: string }; deduplicated: boolean };
      expect(b1.deduplicated).toBe(false);

      const r2 = await submitIntakeApi(api, second);
      expect(r2.status()).toBe(200);
      const b2 = (await r2.json()) as { project: { id: string }; deduplicated: boolean };
      expect(b2.deduplicated).toBe(true);
      expect(b2.project.id).toBe(b1.project.id);
    } finally {
      await api.dispose();
    }
  });

  test('T2-F1-02: Same realtor with different ofertaPrioritaria or after in_production creates distinct project', async ({
    page,
    playwright,
  }) => {
    const guards = attachRuntimeGuards(page);
    const api = await playwright.request.newContext();
    try {
      const base = makeIntakePayload();
      const r1 = await submitIntakeApi(api, base);
      expect(r1.status()).toBe(201);
      const b1 = (await r1.json()) as {
        project: { id: string; request_code?: string; requestCode?: string };
      };

      const diffOffer = makeIntakePayload({
        email: base.email,
        whatsapp: base.whatsapp,
        answers: {
          ...base.answers,
          ofertaPrioritaria: `Villas de lujo en Punta Cana ${Date.now()}`,
        },
      });
      const r2 = await submitIntakeApi(api, diffOffer);
      expect(r2.status()).toBe(201);
      const b2 = (await r2.json()) as { project: { id: string }; deduplicated: boolean };
      expect(b2.deduplicated).toBe(false);
      expect(b2.project.id).not.toBe(b1.project.id);

      await loginAdminViaUi(page);
      await openProjectInPanel(page, extractRequestCode(b1.project));
      const v1 = await createProposalInPanelViaUi(page, {
        jsonText: JSON.stringify(makeProposalJson(), null, 2),
      });
      await submitFeedbackApi(api, v1.token, {
        decision: 'approved',
        approverName: 'Laura Méndez',
        comments: 'Aprobado.',
      });
      await loginAdminApi(api, ADMIN_PASSWORD);
      expect((await startProductionApi(api, b1.project.id)).status()).toBe(200);

      const sameOfferAfterProd = makeIntakePayload({
        email: base.email,
        whatsapp: base.whatsapp,
        answers: { ...base.answers },
      });
      const r3 = await submitIntakeApi(api, sameOfferAfterProd);
      expect(r3.status()).toBe(201);
      const b3 = (await r3.json()) as { project: { id: string }; deduplicated: boolean };
      expect(b3.deduplicated).toBe(false);
      expect(b3.project.id).not.toBe(b1.project.id);
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T2-F1-03: Concurrent double-submit race with identical clientSubmissionId yields single DB row', async ({
    playwright,
  }) => {
    const api = await playwright.request.newContext();
    try {
      const payload = makeIntakePayload();
      const [r1, r2] = await Promise.all([
        submitIntakeApi(api, payload),
        submitIntakeApi(api, payload),
      ]);
      expect([200, 201]).toContain(r1.status());
      expect([200, 201]).toContain(r2.status());
      const b1 = (await r1.json()) as { project: { id: string } };
      const b2 = (await r2.json()) as { project: { id: string } };
      expect(b1.project.id).toBe(b2.project.id);

      await loginAdminApi(api, ADMIN_PASSWORD);
      const list = (await (await listAdminProjectsApi(api)).json()) as {
        projects: Array<{ id: string }>;
      };
      expect(list.projects.filter((p) => p.id === b1.project.id).length).toBe(1);
    } finally {
      await api.dispose();
    }
  });

  test('T2-F1-04: Extremely long 2000-char text in guide fields persists and renders without truncation or 500', async ({
    page,
    playwright,
  }) => {
    const guards = attachRuntimeGuards(page);
    const api = await playwright.request.newContext();
    try {
      const markerTail = 'FINAL_MARKER_2000_CHARS';
      const longText = `${'Material autorizado en Drive para proyecto inmobiliario. '.repeat(35)}${markerTail}`;
      expect(longText.length).toBeGreaterThan(1900);

      const intake = makeIntakePayload({
        answers: {
          materiales: longText,
          ofertaPrioritaria: `${'Apartamentos en torre moderna '.repeat(55)}${markerTail}`,
        },
      });
      const res = await submitIntakeApi(api, intake);
      expect(res.status()).toBe(201);
      const created = (await res.json()) as {
        project: { id: string; request_code?: string; requestCode?: string };
      };

      await loginAdminViaUi(page);
      await openProjectInPanel(page, extractRequestCode(created.project));
      await expect(page.getByText(markerTail).first()).toBeVisible();
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T2-F1-05: Special characters, Spanish accents, emojis, quotes, and script tags round-trip safely without XSS', async ({
    page,
    playwright,
  }) => {
    const guards = attachRuntimeGuards(page);
    const api = await playwright.request.newContext();
    let dialogTriggered = false;
    page.on('dialog', () => {
      dialogTriggered = true;
    });

    try {
      const specialBrand = `"Casa Quisqueya — Élite & Sol" 🏡 <script>window.__xss=1</script>`;
      const intake = makeIntakePayload({
        answers: { marca: specialBrand },
      });
      const created = (await (await submitIntakeApi(api, intake)).json()) as {
        project: { id: string; request_code?: string; requestCode?: string };
      };

      await loginAdminViaUi(page);
      await openProjectInPanel(page, extractRequestCode(created.project));
      await expect(page.getByText(specialBrand).first()).toBeVisible();
      expect(dialogTriggered).toBe(false);
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  // ─── F2 Boundaries ─────────────────────────────────────────────────────
  test('T2-F2-01: Unauthenticated GET /api/admin/projects returns 401', async ({ playwright }) => {
    const api = await playwright.request.newContext();
    try {
      const res = await listAdminProjectsApi(api);
      expect(res.status()).toBe(401);
    } finally {
      await api.dispose();
    }
  });

  test('T2-F2-02: Unauthenticated admin mutation endpoints all return 401', async ({
    playwright,
  }) => {
    const api = await playwright.request.newContext();
    try {
      const intake = makeIntakePayload();
      const created = (await (await submitIntakeApi(api, intake)).json()) as {
        project: { id: string };
      };

      const rProp = await postProposalRawApi(api, created.project.id, {});
      expect(rProp.status()).toBe(401);

      const rPdf = await postProposalPdfRawApi(api, created.project.id, 1, {});
      expect(rPdf.status()).toBe(401);

      const rProd = await startProductionApi(api, created.project.id);
      expect(rProd.status()).toBe(401);
    } finally {
      await api.dispose();
    }
  });

  test('T2-F2-03: External visitor opening /panel sees login gate only with zero project data leaked', async ({
    page,
    playwright,
  }) => {
    const guards = attachRuntimeGuards(page);
    const api = await playwright.request.newContext();
    try {
      const secretMarker = `SecretBrand_${Date.now()}`;
      const intake = makeIntakePayload({ answers: { marca: secretMarker } });
      await submitIntakeApi(api, intake);

      await page.goto('/panel');
      await expect(page.locator('input[type="password"]').first()).toBeVisible();
      await expect(page.getByText(secretMarker)).toHaveCount(0);
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T2-F2-04: Wrong password or tampered cookie returns 401 and sets no valid session', async ({
    playwright,
  }) => {
    const api = await playwright.request.newContext();
    try {
      const badLogin = await loginAdminApi(api, 'wrong-password-999');
      expect(badLogin.status()).toBe(401);

      const tampered = await api.get('/api/admin/projects', {
        headers: { Cookie: 'perquin_admin_session=tampered.invalid.signature' },
      });
      expect(tampered.status()).toBe(401);
    } finally {
      await api.dispose();
    }
  });

  test('T2-F2-05: Premature start-production in received, under_review, and changes_requested returns 409', async ({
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
      await loginAdminApi(api, ADMIN_PASSWORD);

      expect((await startProductionApi(api, created.project.id)).status()).toBe(409);

      await loginAdminViaUi(page);
      await openProjectInPanel(page, extractRequestCode(created.project));
      const prodBtn = page.getByRole('button', { name: /iniciar producción/i }).first();
      await expect(prodBtn).toBeDisabled();
      await expect(page.getByText(/bloqueado hasta que la clienta apruebe/i).first()).toBeVisible();

      const v1 = await createProposalInPanelViaUi(page, {
        jsonText: JSON.stringify(makeProposalJson(), null, 2),
      });

      await expect(prodBtn).toBeDisabled();
      expect((await startProductionApi(api, created.project.id)).status()).toBe(409);

      await submitFeedbackApi(api, v1.token, {
        decision: 'changes_requested',
        approverName: 'Laura Méndez',
        comments: 'Cambiar sección de oferta.',
      });
      expect((await startProductionApi(api, created.project.id)).status()).toBe(409);

      await page.reload();
      await openProjectInPanel(page, extractRequestCode(created.project));
      await expect(
        page.getByRole('button', { name: /iniciar producción/i }).first(),
      ).toBeDisabled();

      const detail = (await (await getAdminProjectApi(api, created.project.id)).json()) as {
        project: { status: string };
      };
      expect(detail.project.status).toBe('changes_requested');
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  // ─── F3 Boundaries ─────────────────────────────────────────────────────
  test('T2-F3-01: Uploading PDF > 5 MB is rejected (400/413) on proposal creation and API', async ({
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
      const validPdf = generateValidProposalPdf({
        title: 'Base Valid',
        version: 'v1',
        brand: intake.answers.marca,
      });
      const oversizedPdf = generateOversizedPdf();

      await loginAdminViaUi(page);
      await openProjectInPanel(page, code);
      const captured = await captureProposalRequestShape(page, {
        jsonText: JSON.stringify(makeProposalJson(), null, 2),
        pdfBuffer: validPdf,
      });
      expect([200, 201]).toContain(captured.status);

      await loginAdminApi(api, ADMIN_PASSWORD);
      const mutatedPayload = replacePdfBase64InEnvelope(
        captured.postData,
        oversizedPdf.toString('base64'),
      );
      const apiReject = await postProposalRawApi(api, created.project.id, mutatedPayload);
      expect([400, 413]).toContain(apiReject.status());

      const fileInput = page.locator('input[type="file"]').first();
      await fileInput.setInputFiles({
        name: 'oversized.pdf',
        mimeType: 'application/pdf',
        buffer: oversizedPdf,
      });
      await expect(
        page.locator('[role="alert"]').filter({ hasText: /5\s*MB|demasiado grande|excede|tamaño/i }).first(),
      ).toBeVisible();
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T2-F3-02: Uploading non-PDF magic bytes disguised as .pdf is rejected (400)', async ({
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
      const validPdf = generateValidProposalPdf({
        title: 'Base Valid',
        version: 'v1',
        brand: intake.answers.marca,
      });
      const fakePdf = generateFakeNonPdf();

      await loginAdminViaUi(page);
      await openProjectInPanel(page, code);
      const captured = await captureProposalRequestShape(page, {
        jsonText: JSON.stringify(makeProposalJson(), null, 2),
        pdfBuffer: validPdf,
      });

      await loginAdminApi(api, ADMIN_PASSWORD);
      const mutated = replacePdfBase64InEnvelope(captured.postData, fakePdf.toString('base64'));
      const apiReject = await postProposalRawApi(api, created.project.id, mutated);
      expect(apiReject.status()).toBe(400);
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T2-F3-03: Uploading valid PDF near 5 MB limit (~4.6–4.9 MB) succeeds and serves exact binary payload', async ({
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
      const nearLimitPdf = generateNearLimitPdf(4_800_000);

      await loginAdminViaUi(page);
      await openProjectInPanel(page, extractRequestCode(created.project));
      const prop = await createProposalInPanelViaUi(page, {
        jsonText: JSON.stringify(makeProposalJson(), null, 2),
        pdfBuffer: nearLimitPdf,
        pdfFilename: 'near-limit.pdf',
      });
      expect([200, 201]).toContain(prop.status);

      const served = await getProposalPdfApi(api, prop.token);
      expect(served.status()).toBe(200);
      expect(Buffer.compare(await served.body(), nearLimitPdf)).toBe(0);
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T2-F3-04: GET /api/proposals/:token/pdf when no PDF attached or unknown token returns 404', async ({
    page,
    playwright,
  }) => {
    const guards = attachRuntimeGuards(page);
    const api = await playwright.request.newContext();
    try {
      const unknownRes = await getProposalPdfApi(api, 'non-existent-pdf-token-xyz');
      expect(unknownRes.status()).toBe(404);

      const intake = makeIntakePayload();
      const created = (await (await submitIntakeApi(api, intake)).json()) as {
        project: { id: string; request_code?: string; requestCode?: string };
      };
      await loginAdminViaUi(page);
      await openProjectInPanel(page, extractRequestCode(created.project));
      const noPdfProp = await createProposalInPanelViaUi(page, {
        jsonText: JSON.stringify(makeProposalJson(), null, 2),
      });

      const noPdfRes = await getProposalPdfApi(api, noPdfProp.token);
      expect(noPdfRes.status()).toBe(404);
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T2-F3-05: Malformed email addresses are rejected at /formulario UI and POST /api/projects (400)', async ({
    page,
    playwright,
  }) => {
    const guards = attachRuntimeGuards(page);
    const api = await playwright.request.newContext();
    try {
      for (const badEmail of ['sin-arroba', 'a@b', '']) {
        const res = await submitIntakeApi(api, makeIntakePayload({ email: badEmail }));
        expect(res.status()).toBe(400);
      }

      await page.goto('/formulario');
      const emailInput = page.getByLabel(/correo|email/i).first();
      await emailInput.fill('sin-arroba');
      const nextBtn = page.getByRole('button', { name: /siguiente|continuar|enviar/i }).first();
      await nextBtn.click();
      await expect(page.getByText(/correo|email|válido/i).first()).toBeVisible();
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  // ─── F4 Boundaries ─────────────────────────────────────────────────────
  test('T2-F4-01: Unknown token /propuesta/non-existent-token-xyz displays graceful Spanish error state', async ({
    page,
  }) => {
    const guards = attachRuntimeGuards(page);
    await page.goto('/propuesta/non-existent-token-xyz');
    await expect(page.getByText(/no encontrad|inválid|no existe|disponible/i).first()).toBeVisible();
    guards.assertClean();
  });

  test('T2-F4-02: Navigating /incentivos-florida -> /formulario -> Back restores cleanly without leaking Florida state', async ({
    page,
  }) => {
    const guards = attachRuntimeGuards(page);
    await page.goto('/incentivos-florida');
    await page.goto('/formulario');
    await expect(page.locator('form')).toBeVisible();
    const inputs = page.locator('form input, form textarea');
    const count = await inputs.count();
    for (let i = 0; i < count; i += 1) {
      expect(await inputs.nth(i).inputValue()).not.toContain('Florida');
    }
    await page.goBack();
    await expect(page).toHaveURL(/incentivos-florida/);
    guards.assertClean();
  });

  test('T2-F4-03: Populated tu_ruta_2027_data remains intact after visiting /formulario and /privacidad', async ({
    page,
  }) => {
    const guards = attachRuntimeGuards(page);
    await page.goto('/');
    await page.evaluate(
      ({ key, val }) => window.localStorage.setItem(key, JSON.stringify(val)),
      { key: STORAGE_KEY, val: SAMPLE_BUYER_STATE },
    );

    await page.goto('/formulario');
    await page.goto('/privacidad');

    const storedAfter = await page.evaluate((k) => window.localStorage.getItem(k), STORAGE_KEY);
    expect(JSON.parse(storedAfter!)).toEqual(SAMPLE_BUYER_STATE);
    guards.assertClean();
  });

  test('T2-F4-04: Fresh incognito context opens /formulario and /propuesta/[token] without cookies or localStorage', async ({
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

      const incognito = await page.context().browser()!.newContext();
      const incPage = await incognito.newPage();
      const incGuards = attachRuntimeGuards(incPage);

      await incPage.goto('/formulario');
      await expect(incPage.getByText(/Paso 1 de 4/i)).toBeVisible();

      await incPage.goto(prop.proposalUrl);
      await expect(incPage.getByText(/Propuesta|Miniweb/i).first()).toBeVisible();

      incGuards.assertClean();
      await incognito.close();
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T2-F4-05: /privacidad renders cleanly on mobile 390px with zero horizontal overflow', async ({
    page,
  }) => {
    const guards = attachRuntimeGuards(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/privacidad');

    await expect(page.getByText(/Perquin/i).first()).toBeVisible();
    const fits = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    );
    expect(fits).toBe(true);
    guards.assertClean();
  });

  // ─── F5 Boundaries ─────────────────────────────────────────────────────
  test('T2-F5-01: Advancing steps with missing required fields blocks progression with Spanish validation', async ({
    page,
  }) => {
    const guards = attachRuntimeGuards(page);
    await page.goto('/formulario');

    await page.getByRole('button', { name: /siguiente|continuar/i }).first().click();
    await expect(page.getByText(/Paso 1 de 4/i)).toBeVisible();
    await expect(page.getByText(/obligatorio|requerido|completa|válido/i).first()).toBeVisible();
    guards.assertClean();
  });

  test('T2-F5-02: Invalid WhatsApp or malformed email blocks /formulario submission', async ({
    page,
  }) => {
    const guards = attachRuntimeGuards(page);
    await page.goto('/formulario');

    const nameInput = page.getByLabel(/nombre completo|tu nombre|^nombre/i).first();
    await nameInput.fill('Laura Méndez');
    await page.getByLabel(/correo|email/i).first().fill('laura@caribe.do');
    await page.getByLabel(/whatsapp|teléfono/i).first().fill('abc');

    await page.getByRole('button', { name: /siguiente|continuar/i }).first().click();
    await expect(page.getByText(/Paso 1 de 4/i)).toBeVisible();
    await expect(page.getByText(/whatsapp|teléfono|dígitos|válido/i).first()).toBeVisible();
    guards.assertClean();
  });

  test('T2-F5-03: Mobile viewport 390x844 renders all 4 /formulario steps with zero horizontal overflow', async ({
    page,
  }) => {
    const guards = attachRuntimeGuards(page);
    await page.setViewportSize({ width: 390, height: 844 });
    const payload = makeIntakePayload();
    await page.goto('/formulario');

    const filledKeys = new Set<string>();
    for (let step = 1; step <= 4; step += 1) {
      await fillVisibleIntakeStepFields(page, payload, filledKeys);
      const fits = await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      );
      expect(fits, `Step ${step} overflowed horizontally on 390px`).toBe(true);

      const submitBtn = page
        .getByRole('button', {
          name: /enviar cuestionario|enviar solicitud|enviar respuestas|solicitar propuesta|^enviar$/i,
        })
        .first();
      if ((await submitBtn.count()) > 0 && (await submitBtn.isVisible())) {
        break;
      }
      await page.getByRole('button', { name: /siguiente|continuar/i }).first().click();
    }
    guards.assertClean();
  });

  test('T2-F5-04: Rapid double-click on final submit button produces a single project record', async ({
    page,
    playwright,
  }) => {
    const guards = attachRuntimeGuards(page);
    const payload = makeIntakePayload();
    await page.goto('/formulario');
    await expect(page.locator('form')).toBeVisible();

    const filledKeys = new Set<string>();
    for (let step = 1; step <= 4; step += 1) {
      await fillVisibleIntakeStepFields(page, payload, filledKeys);
      const submitBtn = page
        .getByRole('button', {
          name: /enviar cuestionario|enviar solicitud|enviar respuestas|solicitar propuesta|^enviar$/i,
        })
        .first();
      if ((await submitBtn.count()) > 0 && (await submitBtn.isVisible())) {
        const resPromise = page.waitForResponse(
          (res) => res.url().includes('/api/projects') && res.request().method() === 'POST',
        );
        await submitBtn.dblclick();
        const res = await resPromise;
        expect([200, 201]).toContain(res.status());
        break;
      }
      await page.getByRole('button', { name: /siguiente|continuar/i }).first().click();
    }

    await expect(page.getByText(/PRQ-|cuestionario recibido|solicitud recibida/i).first()).toBeVisible();

    const api = await playwright.request.newContext();
    try {
      await loginAdminApi(api, ADMIN_PASSWORD);
      const list = (await (await listAdminProjectsApi(api)).json()) as {
        projects: Array<{ email: string }>;
      };
      const matches = list.projects.filter(
        (p) => p.email.toLowerCase() === payload.email.toLowerCase(),
      );
      expect(matches.length).toBe(1);
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T2-F5-05: Entering "por definir" in guide fields (per Guide §2) is accepted cleanly', async ({
    page,
  }) => {
    const guards = attachRuntimeGuards(page);
    const payload = makeIntakePayload({
      answers: {
        pruebaConfianza: 'por definir',
        materiales: 'por definir',
        presupuestoProyecto: 'por definir',
      },
    });
    await page.goto('/formulario');
    const filledKeys = new Set<string>();
    for (let step = 1; step <= 4; step += 1) {
      await fillVisibleIntakeStepFields(page, payload, filledKeys);
      const submitBtn = page
        .getByRole('button', {
          name: /enviar cuestionario|enviar solicitud|enviar respuestas|solicitar propuesta|^enviar$/i,
        })
        .first();
      if ((await submitBtn.count()) > 0 && (await submitBtn.isVisible())) {
        const resPromise = page.waitForResponse(
          (res) => res.url().includes('/api/projects') && res.request().method() === 'POST',
        );
        await submitBtn.click();
        const res = await resPromise;
        expect(res.status()).toBe(201);
        break;
      }
      await page.getByRole('button', { name: /siguiente|continuar/i }).first().click();
    }
    guards.assertClean();
  });

  // ─── F6 Boundaries ─────────────────────────────────────────────────────
  test('T2-F6-01: Pasting syntactically invalid JSON into /panel shows validation error and blocks saving', async ({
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

      const labeledJson = page.getByLabel(/json|propuesta estructurada|pegar/i).first();
      const jsonInput =
        (await labeledJson.count()) > 0
          ? labeledJson
          : page.locator('textarea:not([readonly])').last();
      await jsonInput.fill(INVALID_JSON_SYNTAX);

      const saveBtn = page
        .getByRole('button', {
          name: /guardar propuesta|crear propuesta|publicar propuesta|emitir propuesta|guardar versión/i,
        })
        .first();
      if (await saveBtn.isEnabled()) {
        await saveBtn.click();
      } else {
        await expect(saveBtn).toBeDisabled();
      }
      await expect(
        page.locator('[role="alert"]').filter({ hasText: /json|sintaxis|inválid|error/i }).first(),
      ).toBeVisible();
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T2-F6-02: Pasting JSON missing required keys (fees/exclusions/etc.) is rejected client-side and server-side (400)', async ({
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
      await openProjectInPanel(page, code);
      const captured = await captureProposalRequestShape(page, {
        jsonText: JSON.stringify(makeProposalJson(), null, 2),
      });
      expect([200, 201]).toContain(captured.status);

      const labeledJson = page.getByLabel(/json|propuesta estructurada|pegar/i).first();
      const jsonInput =
        (await labeledJson.count()) > 0
          ? labeledJson
          : page.locator('textarea:not([readonly])').last();
      await jsonInput.fill(MISSING_FEES_JSON);
      const saveBtn = page
        .getByRole('button', {
          name: /guardar propuesta|crear propuesta|publicar propuesta|emitir propuesta|guardar versión/i,
        })
        .first();
      if (await saveBtn.isEnabled()) {
        await saveBtn.click();
      } else {
        await expect(saveBtn).toBeDisabled();
      }
      await expect(
        page.locator('[role="alert"]').filter({ hasText: /fees|requerid|falta|inválid|honorarios/i }).first(),
      ).toBeVisible();

      await loginAdminApi(api, ADMIN_PASSWORD);
      const badContent = JSON.parse(MISSING_FEES_JSON) as unknown;
      const badEnvelope = replaceProposalContentInEnvelope(captured.postData, badContent);
      const apiRes = await postProposalRawApi(api, created.project.id, badEnvelope);
      expect(apiRes.status()).toBe(400);
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T2-F6-03: Pasting JSON with colors array length != 3 is rejected client-side and server-side (400)', async ({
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

      const labeledJson = page.getByLabel(/json|propuesta estructurada|pegar/i).first();
      const jsonInput =
        (await labeledJson.count()) > 0
          ? labeledJson
          : page.locator('textarea:not([readonly])').last();
      await jsonInput.fill(WRONG_COLORS_COUNT_JSON);
      const saveBtn = page
        .getByRole('button', {
          name: /guardar propuesta|crear propuesta|publicar propuesta|emitir propuesta|guardar versión/i,
        })
        .first();
      if (await saveBtn.isEnabled()) {
        await saveBtn.click();
      } else {
        await expect(saveBtn).toBeDisabled();
      }

      await expect(
        page.locator('[role="alert"]').filter({ hasText: /color|3|tres|inválid/i }).first(),
      ).toBeVisible();

      const captured = await captureProposalRequestShape(page, {
        jsonText: JSON.stringify(makeProposalJson(), null, 2),
      });
      expect([200, 201]).toContain(captured.status);

      await loginAdminApi(api, ADMIN_PASSWORD);
      const badContent = JSON.parse(WRONG_COLORS_COUNT_JSON) as unknown;
      const badEnvelope = replaceProposalContentInEnvelope(captured.postData, badContent);
      const apiRes = await postProposalRawApi(api, created.project.id, badEnvelope);
      expect(apiRes.status()).toBe(400);
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T2-F6-04: Pasting JSON with empty reels array is rejected client-side and server-side (400)', async ({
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

      const labeledJson = page.getByLabel(/json|propuesta estructurada|pegar/i).first();
      const jsonInput =
        (await labeledJson.count()) > 0
          ? labeledJson
          : page.locator('textarea:not([readonly])').last();
      await jsonInput.fill(EMPTY_REELS_JSON);
      const saveBtn = page
        .getByRole('button', {
          name: /guardar propuesta|crear propuesta|publicar propuesta|emitir propuesta|guardar versión/i,
        })
        .first();
      if (await saveBtn.isEnabled()) {
        await saveBtn.click();
      } else {
        await expect(saveBtn).toBeDisabled();
      }

      await expect(
        page.locator('[role="alert"]').filter({ hasText: /reel|vacío|al menos|inválid/i }).first(),
      ).toBeVisible();

      const missingHookProposal = makeProposalJson();
      missingHookProposal.reels = [
        {
          title: missingHookProposal.reels[0].title,
          hook: '   ',
          description: missingHookProposal.reels[0].description,
        },
      ];
      const missingHookJson = JSON.stringify(missingHookProposal, null, 2);
      await jsonInput.fill(missingHookJson);
      await expect(
        page.locator('[role="alert"]').filter({ hasText: /reel|hook|requiere|inválid/i }).first(),
      ).toBeVisible();

      const captured = await captureProposalRequestShape(page, {
        jsonText: JSON.stringify(makeProposalJson(), null, 2),
      });
      expect([200, 201]).toContain(captured.status);

      await loginAdminApi(api, ADMIN_PASSWORD);
      const badContent = JSON.parse(EMPTY_REELS_JSON) as unknown;
      const badEnvelope = replaceProposalContentInEnvelope(captured.postData, badContent);
      const apiRes = await postProposalRawApi(api, created.project.id, badEnvelope);
      expect(apiRes.status()).toBe(400);

      const missingHookEnvelope = replaceProposalContentInEnvelope(
        captured.postData,
        missingHookProposal,
      );
      const missingHookApiRes = await postProposalRawApi(
        api,
        created.project.id,
        missingHookEnvelope,
      );
      expect(missingHookApiRes.status()).toBe(400);
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T2-F6-05: Requesting non-existent project ID returns 404 cleanly', async ({
    playwright,
  }) => {
    const api = await playwright.request.newContext();
    try {
      await loginAdminApi(api, ADMIN_PASSWORD);
      const res = await getAdminProjectApi(api, 'does-not-exist-9999');
      expect(res.status()).toBe(404);
    } finally {
      await api.dispose();
    }
  });

  // ─── F7 Boundaries ─────────────────────────────────────────────────────
  test('T2-F7-01: Long multi-paragraph sampleScript, 6+ pageOutline sections, and 4 reels produce multi-page app PDF without clipping', async ({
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
      const baseProposal = makeProposalJson();
      const proposal = makeProposalJson({
        sections: {
          ...baseProposal.sections,
          sampleScript: Array.from({ length: 14 }, (_, idx) =>
            `Bloque ${idx + 1}: Explicación detallada para compradores de apartamentos en Piantini y Naco sobre inicial, reserva y cierre transparente.`,
          ).join(' '),
        },
      });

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
      await expect(downloadBtn).toBeEnabled();

      const downloadPromise = page.waitForEvent('download');
      await downloadBtn.click();
      const download = await downloadPromise;
      const pdfBytes = fs.readFileSync((await download.path())!);

      assertPdfPageByPageIntegrity(pdfBytes, {
        minPages: 2,
        expectedSubstrings: [
          proposal.title,
          'Bloque 14',
          'Portada',
          'Contacto',
          proposal.reels[0].title,
          proposal.fees.pilotPrice,
        ],
      });
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T2-F7-02: Client-side UI file input blocks attaching a non-PDF or >5 MB file with clear Spanish error', async ({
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

      const fileInput = page.locator('input[type="file"]').first();
      await fileInput.setInputFiles({
        name: 'not-a-pdf.pdf',
        mimeType: 'application/pdf',
        buffer: generateFakeNonPdf(),
      });
      await expect(
        page.locator('[role="alert"]').filter({ hasText: /%PDF|encabezado binario|pdf válido|inválido/i }).first(),
      ).toBeVisible();

      await fileInput.setInputFiles({
        name: 'oversized-file.pdf',
        mimeType: 'application/pdf',
        buffer: generateOversizedPdf(),
      });
      await expect(
        page.locator('[role="alert"]').filter({ hasText: /5\s*MB|excede|límite máximo/i }).first(),
      ).toBeVisible();
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T2-F7-03: Replacing v1 PDF updates v1 served PDF without affecting another project', async ({
    page,
    playwright,
  }) => {
    const guards = attachRuntimeGuards(page);
    const api = await playwright.request.newContext();
    try {
      const intakeA = makeIntakePayload();
      const intakeB = makeIntakePayload();
      const projA = (await (await submitIntakeApi(api, intakeA)).json()) as {
        project: { id: string; request_code?: string; requestCode?: string };
      };
      const projB = (await (await submitIntakeApi(api, intakeB)).json()) as {
        project: { id: string; request_code?: string; requestCode?: string };
      };

      const pdfA1 = generateValidProposalPdf({ title: 'A1', version: 'v1', brand: intakeA.answers.marca });
      const pdfA2 = generateValidProposalPdf({ title: 'A1 Updated', version: 'v1', brand: intakeA.answers.marca });
      const pdfB1 = generateValidProposalPdf({ title: 'B1 Intact', version: 'v1', brand: intakeB.answers.marca });

      await loginAdminViaUi(page);
      await openProjectInPanel(page, extractRequestCode(projA.project));
      const propA = await createProposalInPanelViaUi(page, {
        jsonText: JSON.stringify(makeProposalJson(), null, 2),
        pdfBuffer: pdfA1,
      });

      await page.reload();
      await openProjectInPanel(page, extractRequestCode(projB.project));
      const propB = await createProposalInPanelViaUi(page, {
        jsonText: JSON.stringify(makeProposalJson(), null, 2),
        pdfBuffer: pdfB1,
      });

      await page.reload();
      await openProjectInPanel(page, extractRequestCode(projA.project));
      expect(await replaceProposalPdfInPanelViaUi(page, 1, pdfA2)).toBe(200);

      expect(Buffer.compare(await (await getProposalPdfApi(api, propA.token)).body(), pdfA2)).toBe(0);
      expect(Buffer.compare(await (await getProposalPdfApi(api, propB.token)).body(), pdfB1)).toBe(0);
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T2-F7-04: Proposal created without optional reviewed PDF still renders web preview and print view cleanly', async ({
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

      await page.goto(prop.proposalUrl);
      await expect(page.getByText(proposal.title)).toBeVisible();
      await expect(page.locator('iframe[src*="/pdf"]')).toHaveCount(0);

      await page.emulateMedia({ media: 'print' });
      await expect(page.getByText(proposal.title)).toBeVisible();
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T2-F7-05: Special Spanish characters (á, é, í, ó, ú, ñ, ¿, ¡, —) render cleanly in app-downloaded PDF without replacement glyphs', async ({
    page,
    playwright,
  }) => {
    const guards = attachRuntimeGuards(page);
    const api = await playwright.request.newContext();
    try {
      const intake = makeIntakePayload({
        answers: { marca: 'Inmobiliaria Élite Ñandú RD' },
      });
      const created = (await (await submitIntakeApi(api, intake)).json()) as {
        project: { id: string; request_code?: string; requestCode?: string };
      };
      const baseProposal = makeProposalJson();
      const spanishProposal = makeProposalJson({
        title: 'Propuesta Español Íntegro — Ñandú',
        headline: '¿Cómo diseñar una miniweb en español? ¡Éxito y precisión!',
        summary:
          'Diagnóstico inmobiliario en Santo Domingo: á, é, í, ó, ú, ñ, ¿, ¡ y guion largo — sin reemplazos.',
        sections: {
          ...baseProposal.sections,
          sampleScript:
            'Diagnóstico inmobiliario: ¿Cómo diseñar una miniweb en español? ¡Éxito y precisión en Piantini — Ñandú!',
        },
      });

      await loginAdminViaUi(page);
      await openProjectInPanel(page, extractRequestCode(created.project));

      const labeledJson = page.getByLabel(/json|propuesta estructurada|pegar/i).first();
      const jsonInput =
        (await labeledJson.count()) > 0
          ? labeledJson
          : page.locator('textarea:not([readonly])').last();
      await jsonInput.fill(JSON.stringify(spanishProposal, null, 2));

      const downloadBtn = page
        .getByRole('button', { name: /descargar pdf|generar pdf|exportar pdf/i })
        .first();
      await expect(downloadBtn).toBeEnabled();

      const downloadPromise = page.waitForEvent('download');
      await downloadBtn.click();
      const download = await downloadPromise;
      const pdfBytes = fs.readFileSync((await download.path())!);

      const inspected = assertPdfPageByPageIntegrity(pdfBytes, {
        minPages: 1,
        expectedSubstrings: [
          'Diagnóstico inmobiliario',
          'español',
          'Éxito',
          'precisión',
          'Ñandú',
        ],
      });
      for (const glyph of ['á', 'é', 'í', 'ó', 'ú', 'ñ', '¿', '¡', '—']) {
        expect(inspected.fullText, `Missing glyph ${glyph} in app PDF`).toContain(glyph);
      }
      expect(inspected.fullText.includes('\uFFFD')).toBe(false);
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  // ─── F8 Boundaries ─────────────────────────────────────────────────────
  test('T2-F8-01: Submitting approved on superseded v1 after v2 exists returns 409 and UI blocks approval', async ({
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
        comments: 'Cambios para v2.',
      });

      await page.reload();
      await openProjectInPanel(page, code);
      await createProposalInPanelViaUi(page, {
        jsonText: JSON.stringify(makeProposalV2Json(v1Json), null, 2),
      });

      const staleApprove = await submitFeedbackApi(api, v1.token, {
        decision: 'approved',
        approverName: 'Laura Méndez',
        comments: 'Intento tardío en v1.',
      });
      expect(staleApprove.status()).toBe(409);

      await page.goto(`/propuesta/${v1.token}`);
      await expect(page.getByText(/nueva versión|desactualizada|no vigente|v2/i).first()).toBeVisible();
      await expect(page.getByRole('button', { name: /aprobar propuesta|aprobar/i })).toHaveCount(0);
      await expect(page.getByRole('button', { name: /solicitar cambios/i })).toHaveCount(0);
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T2-F8-02: Submitting changes_requested on superseded v1 after v2 exists returns 409', async ({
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
        comments: 'Primer cambio.',
      });

      await page.reload();
      await openProjectInPanel(page, code);
      await createProposalInPanelViaUi(page, {
        jsonText: JSON.stringify(makeProposalV2Json(v1Json), null, 2),
      });

      const staleChanges = await submitFeedbackApi(api, v1.token, {
        decision: 'changes_requested',
        approverName: 'Laura Méndez',
        comments: 'Otro cambio sobre v1 vieja.',
      });
      expect(staleChanges.status()).toBe(409);
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T2-F8-03: Submitting feedback without approverName or empty comments on changes_requested returns 400', async ({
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
      const v1 = await createProposalInPanelViaUi(page, {
        jsonText: JSON.stringify(makeProposalJson(), null, 2),
      });

      const missingName = await submitFeedbackApi(api, v1.token, {
        decision: 'approved',
        approverName: '   ',
        comments: 'Aprobado.',
      });
      expect(missingName.status()).toBe(400);

      const missingComments = await submitFeedbackApi(api, v1.token, {
        decision: 'changes_requested',
        approverName: 'Laura Méndez',
        comments: '  ',
      });
      expect(missingComments.status()).toBe(400);
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T2-F8-04: Submitting new feedback once project is in_production returns 409 Conflict', async ({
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
      const v1 = await createProposalInPanelViaUi(page, {
        jsonText: JSON.stringify(makeProposalJson(), null, 2),
      });

      expect(
        (
          await submitFeedbackApi(api, v1.token, {
            decision: 'approved',
            approverName: 'Laura Méndez',
            comments: 'Aprobado.',
          })
        ).status(),
      ).toBe(200);

      await loginAdminApi(api, ADMIN_PASSWORD);
      expect((await startProductionApi(api, created.project.id)).status()).toBe(200);

      const postProdFeedback = await submitFeedbackApi(api, v1.token, {
        decision: 'changes_requested',
        approverName: 'Laura Méndez',
        comments: 'Intento después de iniciar producción.',
      });
      expect(postProdFeedback.status()).toBe(409);
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T2-F8-05: Creating v2 after v1 change request leaves v1 content_json and v1 PDF completely unchanged', async ({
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
        title: v1Json.title,
        version: 'v1',
        brand: intake.answers.marca,
      });

      await loginAdminViaUi(page);
      await openProjectInPanel(page, code);
      const v1 = await createProposalInPanelViaUi(page, {
        jsonText: JSON.stringify(v1Json, null, 2),
        pdfBuffer: v1Pdf,
      });

      const v1Before = await (await getProposalByTokenApi(api, v1.token)).json();

      await submitFeedbackApi(api, v1.token, {
        decision: 'changes_requested',
        approverName: 'Laura Méndez',
        comments: 'Crear v2 sin alterar v1.',
      });

      const v2Json = makeProposalV2Json(v1Json);
      const v2Pdf = generateValidProposalPdf({
        title: v2Json.title,
        version: 'v2',
        brand: intake.answers.marca,
      });

      await page.reload();
      await openProjectInPanel(page, code);
      await createProposalInPanelViaUi(page, {
        jsonText: JSON.stringify(v2Json, null, 2),
        pdfBuffer: v2Pdf,
      });

      const v1After = (await (await getProposalByTokenApi(api, v1.token)).json()) as {
        proposal: { content_json?: string; content?: unknown };
      };
      const beforeContent = JSON.stringify(
        (v1Before as { proposal: { content?: unknown; content_json?: string } }).proposal.content ??
          JSON.parse(
            (v1Before as { proposal: { content_json?: string } }).proposal.content_json ?? '{}',
          ),
      );
      const afterContent = JSON.stringify(
        v1After.proposal.content ?? JSON.parse(v1After.proposal.content_json ?? '{}'),
      );
      expect(afterContent).toBe(beforeContent);

      const v1PdfAfter = await (await getProposalPdfApi(api, v1.token)).body();
      expect(Buffer.compare(v1PdfAfter, v1Pdf)).toBe(0);
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });
});
