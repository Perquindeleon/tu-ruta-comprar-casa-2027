import fs from 'node:fs';
import { expect, test } from '@playwright/test';
import {
  getAdminProjectApi,
  getProposalPdfApi,
  listAdminProjectsApi,
  loginAdminApi,
  logoutAdminApi,
  postProposalRawApi,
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
  SAMPLE_BUYER_STATE,
  SECTION_9_PROMPT,
  STORAGE_KEY,
  submitClientFeedbackViaUi,
} from './helpers/fixtures.ts';
import {
  assertPdfPageByPageIntegrity,
  generateValidProposalPdf,
} from './helpers/pdf-inspector.ts';

test.describe('Tier 4 — Real-World Pilot Scenarios', () => {
  test('T4-01: Full Santo Domingo Realtor Pilot Two-Role End-to-End Lifecycle @portal', async ({
    browser,
    playwright,
  }) => {
    const mobileClientCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const adminCtx = await browser.newContext({
      viewport: { width: 1280, height: 720 },
      permissions: ['clipboard-read', 'clipboard-write'],
    });
    const visitorCtx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const api = await playwright.request.newContext();

    try {
      const mobilePage = await mobileClientCtx.newPage();
      const adminPage = await adminCtx.newPage();
      const visitorPage = await visitorCtx.newPage();

      const mobileGuards = attachRuntimeGuards(mobilePage);
      const adminGuards = attachRuntimeGuards(adminPage);
      const visitorGuards = attachRuntimeGuards(visitorPage);

      // 1. Pre-seed buyer localStorage on / in mobile viewport
      await mobilePage.goto('/');
      await mobilePage.evaluate(
        ({ key, val }) => window.localStorage.setItem(key, JSON.stringify(val)),
        { key: STORAGE_KEY, val: SAMPLE_BUYER_STATE },
      );

      // 2. Navigate to /formulario, verify isolation, complete 4 steps, repeat for dedup
      await mobilePage.goto('/formulario');
      await expect(mobilePage.locator('form')).toBeVisible();
      const preInputs = mobilePage.locator('form input, form textarea');
      const preCount = await preInputs.count();
      expect(preCount).toBeGreaterThan(0);
      for (let i = 0; i < preCount; i += 1) {
        expect(await preInputs.nth(i).inputValue()).toBe('');
      }

      const pilotIntake = makeIntakePayload({
        name: 'Laura Méndez',
        answers: {
          marca: `Caribe Homes RD Piloto ${Date.now()}`,
          ofertaPrioritaria: 'Apartamentos en Piantini y Naco desde USD $185,000',
          presupuestoProyecto: 'USD $450',
          aprobador: 'Laura Méndez',
        },
      });
      const firstSub = await fillAndSubmitFormulario(mobilePage, pilotIntake);
      expect(firstSub.status).toBe(201);
      expect(firstSub.deduplicated).toBe(false);
      const code = extractRequestCode(firstSub.project);

      const repeatSub = await fillAndSubmitFormulario(mobilePage, pilotIntake);
      expect(repeatSub.deduplicated).toBe(true);
      expect(repeatSub.project.id).toBe(firstSub.project.id);

      // 3. External visitor security check
      await visitorPage.goto('/panel');
      await expect(visitorPage.locator('input[type="password"]').first()).toBeVisible();
      await expect(visitorPage.getByText(pilotIntake.answers.marca)).toHaveCount(0);
      expect((await listAdminProjectsApi(api)).status()).toBe(401);
      expect((await startProductionApi(api, firstSub.project.id)).status()).toBe(401);

      // 4. Admin logs into /panel, verifies single dedup row, copies Section 9 prompt, creates v1 + PDF
      await loginAdminViaUi(adminPage);
      await openProjectInPanel(adminPage, code);
      await expect(adminPage.getByText('USD $450').first()).toBeVisible();

      const copyBtn = adminPage
        .getByRole('button', { name: /copiar.*chatgpt|copiar.*instrucci|copiar.*prompt/i })
        .first();
      await copyBtn.click();
      await expect(adminPage.getByText(/copiados al portapapeles/i).first()).toBeVisible();
      const copiedPrompt = await adminPage.evaluate(() => navigator.clipboard.readText());
      for (const para of SECTION_9_PROMPT.split('\n\n')) {
        expect(copiedPrompt).toContain(para);
      }
      expect(copiedPrompt).toContain(pilotIntake.answers.marca);

      const v1Json = makeProposalJson();
      const v1Pdf = generateValidProposalPdf({
        title: v1Json.title,
        version: 'v1',
        brand: pilotIntake.answers.marca,
        headline: v1Json.headline,
      });
      const v1 = await createProposalInPanelViaUi(adminPage, {
        jsonText: JSON.stringify(v1Json, null, 2),
        pdfBuffer: v1Pdf,
      });
      expect([200, 201]).toContain(v1.status);

      // 5. Client opens /propuesta/[v1_token] on mobile without admin session and requests change
      await mobilePage.goto(v1.proposalUrl);
      await expect(mobilePage.getByText(v1Json.title)).toBeVisible();
      const changeFb = await submitClientFeedbackViaUi(mobilePage, {
        decision: 'changes_requested',
        approverName: 'Laura Méndez',
        comments: 'Ajustar el gancho del Reel 3 y adelantar la vista previa al Día 4.',
      });
      expect(changeFb.status).toBe(200);

      // 6. Admin creates v2 preserving v1
      const v2Json = makeProposalV2Json(v1Json);
      const v2Pdf = generateValidProposalPdf({
        title: v2Json.title,
        version: 'v2',
        brand: pilotIntake.answers.marca,
        headline: v2Json.headline,
      });
      await adminPage.reload();
      await openProjectInPanel(adminPage, code);
      const v2 = await createProposalInPanelViaUi(adminPage, {
        jsonText: JSON.stringify(v2Json, null, 2),
        pdfBuffer: v2Pdf,
      });
      expect(v2.token).not.toBe(v1.token);

      // 7. Server & UI enforcement checks: v1 cannot approve, start-production rejected before v2 approval
      await mobilePage.goto(v1.proposalUrl);
      await expect(
        mobilePage.getByText(/nueva versión|no vigente|desactualizada|v2/i).first(),
      ).toBeVisible();
      const v1ApproveBtn = mobilePage.getByRole('button', { name: /aprobar propuesta|aprobar/i });
      if ((await v1ApproveBtn.count()) > 0) {
        await expect(v1ApproveBtn.first()).toBeDisabled();
      }
      expect(
        (
          await submitFeedbackApi(api, v1.token, {
            decision: 'approved',
            approverName: 'Laura Méndez',
            comments: 'Intento v1 inválido.',
          })
        ).status(),
      ).toBe(409);

      const prodBtnBeforeApproval = adminPage
        .getByRole('button', { name: /iniciar producción/i })
        .first();
      await expect(prodBtnBeforeApproval).toBeDisabled();
      await expect(
        adminPage.getByText(/bloqueado hasta que la clienta apruebe/i).first(),
      ).toBeVisible();
      await loginAdminApi(api, ADMIN_PASSWORD);
      expect((await startProductionApi(api, firstSub.project.id)).status()).toBe(409);

      // 8. Client approves v2 on mobile, reloads and verifies persistence
      await mobilePage.goto(v2.proposalUrl);
      const v2Approve = await submitClientFeedbackViaUi(mobilePage, {
        decision: 'approved',
        approverName: 'Laura Méndez',
        comments: 'Apruebo la propuesta v2 con costos, calendario y reels acordados.',
      });
      expect(v2Approve.status).toBe(200);

      await mobilePage.reload();
      await expect(mobilePage.getByText('Laura Méndez').first()).toBeVisible();
      await expect(mobilePage.getByText(/Apruebo la propuesta v2/i)).toBeVisible();
      await expect(mobilePage.getByText(/v2|versión 2/i).first()).toBeVisible();
      await expect(
        mobilePage.getByText(/Registrado el (?:.*\d{1,2}.*20\d{2}|.*20\d{2}.*\d{1,2})/i).first(),
      ).toBeVisible();
      await expect(mobilePage.getByRole('link', { name: /pdf|descargar/i }).first()).toBeVisible();

      // 9. Admin starts production via /panel UI button, verifies reload persistence, and inspects v1 and v2 PDFs page by page
      await adminPage.reload();
      await openProjectInPanel(adminPage, code);
      const prodBtnAfterApproval = adminPage
        .getByRole('button', { name: /iniciar producción/i })
        .first();
      await expect(prodBtnAfterApproval).toBeEnabled();
      const prodPromise = adminPage.waitForResponse(
        (res) =>
          /\/api\/admin\/projects\/[^/]+\/start-production$/.test(new URL(res.url()).pathname) &&
          res.request().method() === 'POST',
      );
      await prodBtnAfterApproval.click();
      const prodRes = await prodPromise;
      expect(prodRes.status()).toBe(200);
      await expect(adminPage.getByText(/en producción|in_production/i).first()).toBeVisible();

      await adminPage.reload();
      await openProjectInPanel(adminPage, code);
      await expect(adminPage.getByText(/en producción|in_production/i).first()).toBeVisible();

      const v1Served = await (await getProposalPdfApi(api, v1.token)).body();
      const v2Served = await (await getProposalPdfApi(api, v2.token)).body();
      assertPdfPageByPageIntegrity(v1Served, { expectedSubstrings: [v1Json.title] });
      assertPdfPageByPageIntegrity(v2Served, { expectedSubstrings: [v2Json.title] });

      mobileGuards.assertClean();
      adminGuards.assertClean();
      visitorGuards.assertClean();
    } finally {
      await api.dispose();
      await mobileClientCtx.close();
      await adminCtx.close();
      await visitorCtx.close();
    }
  });

  test('T4-02: Multi-Project Isolation & Concurrent Realtor Pipeline @portal', async ({
    page,
    playwright,
  }) => {
    const guards = attachRuntimeGuards(page);
    const api = await playwright.request.newContext();
    try {
      const ozama = makeIntakePayload({
        answers: { marca: `Inmobiliaria Ozama ${Date.now()}` },
      });
      const pcLiving = makeIntakePayload({
        answers: { marca: `Punta Cana Living ${Date.now()}` },
      });

      const [rOzama, rPc] = await Promise.all([
        submitIntakeApi(api, ozama),
        submitIntakeApi(api, pcLiving),
      ]);
      expect(rOzama.status()).toBe(201);
      expect(rPc.status()).toBe(201);

      const projOzama = ((await rOzama.json()) as { project: { id: string; request_code?: string; requestCode?: string } }).project;
      const projPc = ((await rPc.json()) as { project: { id: string; request_code?: string; requestCode?: string } }).project;

      const jsonOzama = makeProposalJson({ title: 'Propuesta Ozama Exclusiva' });
      const jsonPc = makeProposalJson({ title: 'Propuesta Punta Cana Living Exclusiva' });
      const pdfOzama = generateValidProposalPdf({
        title: jsonOzama.title,
        version: 'v1',
        brand: ozama.answers.marca,
      });
      const pdfPc = generateValidProposalPdf({
        title: jsonPc.title,
        version: 'v1',
        brand: pcLiving.answers.marca,
      });

      await loginAdminViaUi(page);
      await openProjectInPanel(page, extractRequestCode(projOzama));
      const v1Ozama = await createProposalInPanelViaUi(page, {
        jsonText: JSON.stringify(jsonOzama, null, 2),
        pdfBuffer: pdfOzama,
      });

      await page.reload();
      await openProjectInPanel(page, extractRequestCode(projPc));
      const v1Pc = await createProposalInPanelViaUi(page, {
        jsonText: JSON.stringify(jsonPc, null, 2),
        pdfBuffer: pdfPc,
      });

      expect(v1Ozama.token).not.toBe(v1Pc.token);

      await submitFeedbackApi(api, v1Ozama.token, {
        decision: 'changes_requested',
        approverName: 'Carlos Ozama',
        comments: 'Cambiar oferta Ozama.',
      });
      await submitFeedbackApi(api, v1Pc.token, {
        decision: 'approved',
        approverName: 'Sofía PC',
        comments: 'Aprobar Punta Cana Living.',
      });

      await loginAdminApi(api, ADMIN_PASSWORD);
      const ozamaDetail = (await (await getAdminProjectApi(api, projOzama.id)).json()) as {
        project: { status: string };
      };
      const pcDetail = (await (await getAdminProjectApi(api, projPc.id)).json()) as {
        project: { status: string };
      };
      expect(ozamaDetail.project.status).toBe('changes_requested');
      expect(pcDetail.project.status).toBe('approved');

      expect(Buffer.compare(await (await getProposalPdfApi(api, v1Ozama.token)).body(), pdfOzama)).toBe(0);
      expect(Buffer.compare(await (await getProposalPdfApi(api, v1Pc.token)).body(), pdfPc)).toBe(0);
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T4-03: PDF Stress & Rich Spanish Content Page-by-Page Audit @portal', async ({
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
      const richProposal = makeProposalJson({
        title: '¡Propuesta Integral — Inmobiliaria Águila, Ñandú & Sol RD!',
        headline: '¿Cómo captar compradores calificados en Santo Domingo sin promesas vacías? ¡Éxito!',
        sections: {
          ...makeProposalJson().sections,
          sampleScript: Array.from({ length: 12 }, (_, idx) =>
            `Escena ${idx + 1}: Presentación clara de apartamentos en Naco — inversión, inicial, plazos bancarios y asesoría personalizada en español.`,
          ).join(' '),
        },
      });

      await loginAdminViaUi(page);
      await openProjectInPanel(page, extractRequestCode(created.project));

      const jsonInput = page.locator('#proposal-json-editor');
      await expect(jsonInput).toBeVisible();
      await jsonInput.fill(JSON.stringify(richProposal, null, 2));

      const downloadBtn = page
        .getByRole('button', { name: /descargar pdf|generar pdf|exportar pdf/i })
        .first();
      const downloadPromise = page.waitForEvent('download');
      await downloadBtn.click();
      const download = await downloadPromise;
      const bytes = fs.readFileSync((await download.path())!);

      const inspected = assertPdfPageByPageIntegrity(bytes, {
        minPages: 3,
        expectedSubstrings: [
          richProposal.title,
          richProposal.fees.pilotPrice,
          richProposal.revisions,
          'Escena 12',
          'Portada',
          'Contacto',
          richProposal.reels[0].title,
          richProposal.exclusions[0],
        ],
      });
      expect(inspected.fullText).toContain('ñ');
      expect(inspected.fullText).toContain('¡');

      await page.emulateMedia({ media: 'print' });
      const fitsPrint = await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      );
      expect(fitsPrint).toBe(true);
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T4-04: Client Session Loss, Reload & Token Recovery Workflow @portal', async ({
    browser,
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

      // Session 1: open v1, close tab mid-review, reopen in fresh mobile incognito context
      const ctx1 = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const p1 = await ctx1.newPage();
      const p1Guards = attachRuntimeGuards(p1);
      await p1.goto(v1.proposalUrl);
      await expect(p1.getByText(v1Json.title)).toBeVisible();
      p1Guards.assertClean();
      await ctx1.close();

      const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const p2 = await ctx2.newPage();
      const p2Guards = attachRuntimeGuards(p2);
      await p2.goto(v1.proposalUrl);
      await submitClientFeedbackViaUi(p2, {
        decision: 'changes_requested',
        approverName: 'Laura Méndez',
        comments: 'Cambios solicitados tras reabrir enlace.',
      });
      p2Guards.assertClean();
      await ctx2.close();

      await page.reload();
      await openProjectInPanel(page, code);
      const v2 = await createProposalInPanelViaUi(page, {
        jsonText: JSON.stringify(makeProposalV2Json(v1Json), null, 2),
      });

      const ctx3 = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const p3 = await ctx3.newPage();
      const p3Guards = attachRuntimeGuards(p3);
      await p3.goto(v2.proposalUrl);
      await submitClientFeedbackViaUi(p3, {
        decision: 'approved',
        approverName: 'Laura Méndez',
        comments: 'Aprobación sin dependencia de cookies ni localStorage.',
      });
      await p3.reload();
      await p3.reload();
      await expect(p3.getByText(/Aprobación sin dependencia/i)).toBeVisible();
      p3Guards.assertClean();
      await ctx3.close();
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T4-05: Admin Auth Expiry/Logout & Malicious Tampering Resilience @portal', async ({
    page,
    playwright,
  }) => {
    const guards = attachRuntimeGuards(page);
    const adminApi = await playwright.request.newContext();
    const attackerApi = await playwright.request.newContext();
    try {
      const intake = makeIntakePayload();
      const created = (await (await submitIntakeApi(attackerApi, intake)).json()) as {
        project: { id: string; request_code?: string; requestCode?: string };
      };
      const code = extractRequestCode(created.project);
      const v1Json = makeProposalJson();

      await loginAdminViaUi(page);
      await openProjectInPanel(page, code);
      const v1 = await createProposalInPanelViaUi(page, {
        jsonText: JSON.stringify(v1Json, null, 2),
      });
      await submitFeedbackApi(attackerApi, v1.token, {
        decision: 'changes_requested',
        approverName: 'Laura Méndez',
        comments: 'Pasar a v2.',
      });

      await page.reload();
      await openProjectInPanel(page, code);
      await createProposalInPanelViaUi(page, {
        jsonText: JSON.stringify(makeProposalV2Json(v1Json), null, 2),
      });

      await loginAdminApi(adminApi, ADMIN_PASSWORD);
      expect((await logoutAdminApi(adminApi)).status()).toBe(200);

      expect((await postProposalRawApi(adminApi, created.project.id, {})).status()).toBe(401);
      expect((await startProductionApi(adminApi, created.project.id)).status()).toBe(401);

      expect(
        (
          await submitFeedbackApi(attackerApi, v1.token, {
            decision: 'approved',
            approverName: 'Attacker',
            comments: 'Forzar aprobación v1.',
          })
        ).status(),
      ).toBe(409);
      expect((await startProductionApi(attackerApi, created.project.id)).status()).toBe(401);

      await loginAdminApi(adminApi, ADMIN_PASSWORD);
      const detail = (await (await getAdminProjectApi(adminApi, created.project.id)).json()) as {
        project: { status: string };
      };
      expect(detail.project.status).toBe('under_review');
    } finally {
      await adminApi.dispose();
      await attackerApi.dispose();
    }
    guards.assertClean();
  });

  test('T4-06: Integrated Buyer-to-Realtor Journey via All 3 R5 Entry Points @r5', async ({
    page,
    playwright,
  }) => {
    const guards = attachRuntimeGuards(page);
    const api = await playwright.request.newContext();
    try {
      // Buyer functionality intact on /
      await page.setViewportSize({ width: 1280, height: 720 });
      await page.goto('/');
      await page.locator('#purchase-price-input').fill('350000');
      await expect(page.getByText(/Pago Mensual Total Estimado/i)).toBeVisible();

      // Check /incentivos-florida works
      await page.locator('nav').getByRole('button', { name: /Incentivos Florida/i }).first().click();
      await expect(page).toHaveURL(/incentivos-florida/);
      await page.goBack();

      // Check LegalModal ES & EN scoped to dialog
      await page
        .locator('footer')
        .getByRole('button', { name: /Política de Privacidad/i })
        .first()
        .click();
      const esDialog = page.getByRole('dialog');
      await expect(esDialog).toBeVisible();
      await expect(esDialog.getByText(/Perquin/i).first()).toBeVisible();
      await expect(esDialog.getByText(/\/formulario/i).first()).toBeVisible();
      await esDialog.getByRole('button', { name: /Entendido y Aceptar/i }).click();
      await expect(esDialog).toHaveCount(0);

      await page.getByRole('button', { name: 'EN', exact: true }).click();
      await page
        .locator('footer')
        .getByRole('button', { name: /Privacy Policy/i })
        .first()
        .click();
      const enDialog = page.getByRole('dialog');
      await expect(enDialog).toBeVisible();
      await expect(enDialog.getByText(/Perquin/i).first()).toBeVisible();
      await expect(enDialog.getByText(/\/formulario/i).first()).toBeVisible();
      await enDialog.getByRole('button', { name: /Understood & Close/i }).click();
      await expect(enDialog).toHaveCount(0);
      await page.getByRole('button', { name: 'ES', exact: true }).click();

      // Verify click-navigation for Desktop Navbar, Footer, Mobile Drawer, and Pre-FAQ R5 entry points
      const desktopNavLink = page
        .locator('nav')
        .getByRole('link', { name: /Para Realtors/i })
        .or(page.locator('nav').getByRole('button', { name: /Para Realtors/i }))
        .first();
      await expect(desktopNavLink).toBeVisible();
      await desktopNavLink.click();
      await expect(page).toHaveURL(/\/formulario/);

      await page.goto('/');
      const footerR5Link = page
        .locator('footer')
        .getByRole('link', { name: /Web y contenido para realtors/i })
        .or(page.locator('footer').getByRole('button', { name: /Web y contenido para realtors/i }))
        .first();
      await footerR5Link.scrollIntoViewIfNeeded();
      await expect(footerR5Link).toBeVisible();
      await footerR5Link.click();
      await expect(page).toHaveURL(/\/formulario/);

      // Verify Mobile Drawer R5 entry point click-navigation
      await page.goto('/');
      await page.setViewportSize({ width: 390, height: 844 });
      await page.getByRole('button', { name: /Abrir menú de navegación/i }).click();
      const mobileDrawerLink = page
        .getByRole('link', { name: /Para Realtors/i })
        .or(page.getByRole('button', { name: /Para Realtors/i }))
        .last();
      await expect(mobileDrawerLink).toBeVisible();
      await mobileDrawerLink.click();
      await expect(page).toHaveURL(/\/formulario/);

      // Navigate via Pre-FAQ CTA to /formulario
      await page.setViewportSize({ width: 1280, height: 720 });
      await page.goto('/');
      const preFaqCta = page
        .getByRole('link', { name: /Solicitar mi propuesta/i })
        .or(page.getByRole('button', { name: /Solicitar mi propuesta/i }))
        .first();
      await preFaqCta.scrollIntoViewIfNeeded();
      await preFaqCta.click();
      await expect(page).toHaveURL(/\/formulario/);

      // Complete integrated portal workflow: /formulario -> /panel v1 -> /propuesta/[token] approval -> in_production -> /privacidad
      const intake = makeIntakePayload();
      const submitted = await fillAndSubmitFormulario(page, intake);
      const code = extractRequestCode(submitted.project);

      await loginAdminViaUi(page);
      await openProjectInPanel(page, code);
      const v1 = await createProposalInPanelViaUi(page, {
        jsonText: JSON.stringify(makeProposalJson(), null, 2),
      });

      const clientCtx = await page.context().browser()!.newContext();
      const clientPage = await clientCtx.newPage();
      await clientPage.goto(v1.proposalUrl);
      await submitClientFeedbackViaUi(clientPage, {
        decision: 'approved',
        approverName: intake.answers.aprobador,
        comments: 'Aprobación integrada desde flujo completo R5.',
      });
      await clientCtx.close();

      await loginAdminApi(api, ADMIN_PASSWORD);
      expect((await startProductionApi(api, submitted.project.id)).status()).toBe(200);

      await page.goto('/privacidad');
      await expect(page.getByText(/Perquin/i).first()).toBeVisible();
      await expect(
        page.getByText(new RegExp(escapeRegex('/formulario'), 'i')).first(),
      ).toBeVisible();
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });
});
