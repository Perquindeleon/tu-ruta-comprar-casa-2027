import { expect, test } from '@playwright/test';
import {
  getAdminProjectApi,
  getProposalByTokenApi,
  getProposalPdfApi,
  loginAdminApi,
  submitIntakeApi,
} from './helpers/api-client.ts';
import {
  ADMIN_PASSWORD,
  attachRuntimeGuards,
  createProposalInPanelViaUi,
  extractRequestCode,
  loginAdminViaUi,
  makeIntakePayload,
  makeProposalJson,
  openProjectInPanel,
  SECTION_9_PROMPT,
} from './helpers/fixtures.ts';
import {
  assertPdfPageByPageIntegrity,
  generateValidProposalPdf,
} from './helpers/pdf-inspector.ts';

test.describe('Tier 5 — Adversarial Hardening & Regression Suite @portal', () => {
  test('T5-01: Uploading PDF with Unicode >0xFF filename (Propuesta — Camila 🏡.pdf) downloads 200 application/pdf with ASCII Content-Disposition', async ({
    page,
    playwright,
  }) => {
    const guards = attachRuntimeGuards(page);
    const api = await playwright.request.newContext();
    try {
      const intake = makeIntakePayload({ name: 'Camila Duarte' });
      const created = (await (await submitIntakeApi(api, intake)).json()) as {
        project: { id: string; request_code?: string; requestCode?: string };
      };
      const code = extractRequestCode(created.project);
      const proposal = makeProposalJson();
      const pdfBytes = generateValidProposalPdf({
        title: proposal.title,
        version: 'v1',
        brand: intake.answers.marca,
        headline: proposal.headline,
      });

      await loginAdminViaUi(page);
      await openProjectInPanel(page, code);
      const v1 = await createProposalInPanelViaUi(page, {
        jsonText: JSON.stringify(proposal, null, 2),
        pdfBuffer: pdfBytes,
        pdfFilename: 'Propuesta — Camila 🏡.pdf',
      });
      expect([200, 201]).toContain(v1.status);

      const pdfRes = await getProposalPdfApi(api, v1.token);
      expect(pdfRes.status()).toBe(200);
      expect(pdfRes.headers()['content-type']).toContain('application/pdf');
      const disposition = pdfRes.headers()['content-disposition'] ?? '';
      expect(disposition).toMatch(/^inline; filename="[A-Za-z0-9_.-]+\.pdf"$/);

      const servedBytes = await pdfRes.body();
      expect(Buffer.compare(servedBytes, pdfBytes)).toBe(0);
      assertPdfPageByPageIntegrity(servedBytes, { expectedSubstrings: [proposal.title] });
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T5-02: Navigating to /propuesta and /propuesta/ renders Spanish incomplete-link error UI instead of buyer app', async ({
    page,
  }) => {
    const guards = attachRuntimeGuards(page);

    for (const path of ['/propuesta', '/propuesta/', '/propuesta/%20']) {
      await page.goto(path);
      await expect(page.locator('#diagnostico')).toHaveCount(0);
      await expect(page.locator('#calculadora')).toHaveCount(0);

      const alert = page.locator('[role="alert"]').first();
      await expect(alert).toBeVisible();
      await expect(alert).toContainText(/El enlace de propuesta no es válido o está incompleto\./i);
      await expect(page.getByRole('heading', { name: /Propuesta no disponible/i })).toBeVisible();
    }

    guards.assertClean();
  });

  test('T5-03: Mobile 390x844 viewport renders /panel (auth gate & workspace) and /propuesta/[token] with zero horizontal overflow', async ({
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
      const proposal = makeProposalJson();

      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto('/panel');
      await expect(page.locator('input[type="password"]').first()).toBeVisible();
      const loginFits = await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      );
      expect(loginFits, '/panel login gate overflowed at 390px').toBe(true);

      await loginAdminViaUi(page);
      await openProjectInPanel(page, code);
      const panelFits = await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      );
      expect(panelFits, '/panel authenticated workspace overflowed at 390px').toBe(true);

      const v1 = await createProposalInPanelViaUi(page, {
        jsonText: JSON.stringify(proposal, null, 2),
      });
      expect([200, 201]).toContain(v1.status);

      await page.goto(v1.proposalUrl);
      await expect(page.getByText(proposal.title)).toBeVisible();
      await expect(page.getByRole('button', { name: /Aprobar propuesta/i })).toBeVisible();
      const clientFits = await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      );
      expect(clientFits, '/propuesta/[token] overflowed at 390px').toBe(true);
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T5-04: Clipboard-blocked /panel exposes warning notice + readOnly textarea fallback without false copied banner', async ({
    browser,
    playwright,
  }) => {
    const api = await playwright.request.newContext();
    const blockedCtx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    try {
      const intake = makeIntakePayload();
      const created = (await (await submitIntakeApi(api, intake)).json()) as {
        project: { id: string; request_code?: string; requestCode?: string };
      };
      const code = extractRequestCode(created.project);

      const page = await blockedCtx.newPage();
      const guards = attachRuntimeGuards(page);
      await page.addInitScript(() => {
        Object.defineProperty(navigator, 'clipboard', {
          configurable: true,
          value: {
            writeText: () => Promise.reject(new DOMException('Clipboard blocked', 'NotAllowedError')),
          },
        });
      });

      await loginAdminViaUi(page);
      await openProjectInPanel(page, code);

      await page
        .getByRole('button', { name: /Copiar cuestionario \+ instrucción ChatGPT/i })
        .click();

      await expect(page.getByText(/copiados al portapapeles/i)).toHaveCount(0);
      await expect(page.getByText(/Copia el texto manualmente/i)).toBeVisible();

      const fallbackTextarea = page.getByLabel('Texto para copiar manualmente');
      await expect(fallbackTextarea).toBeVisible();
      await expect(fallbackTextarea).toHaveAttribute('readonly', '');
      const fallbackValue = await fallbackTextarea.inputValue();
      for (const para of SECTION_9_PROMPT.split('\n\n')) {
        expect(fallbackValue).toContain(para);
      }
      expect(fallbackValue).toContain(intake.answers.marca);

      await page.getByRole('button', { name: 'Cerrar', exact: true }).click();
      await expect(fallbackTextarea).toHaveCount(0);
      guards.assertClean();
    } finally {
      await blockedCtx.close();
      await api.dispose();
    }
  });

  test('T5-05: Rapid double-click on /propuesta/[token] approval button records exactly 1 feedback row', async ({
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
      const v1 = await createProposalInPanelViaUi(page, {
        jsonText: JSON.stringify(makeProposalJson(), null, 2),
      });

      await page.goto(v1.proposalUrl);
      await page.locator('#client-approver-name').fill('Laura Méndez');
      await page.locator('#client-feedback-comments').fill('Aprobación con doble clic rápido.');

      const approveBtn = page.getByRole('button', { name: /Aprobar propuesta/i });
      await expect(approveBtn).toBeEnabled();

      const feedbackResPromise = page.waitForResponse(
        (res) =>
          /\/api\/proposals\/[^/]+\/feedback$/.test(new URL(res.url()).pathname) &&
          res.request().method() === 'POST',
      );
      await approveBtn.dblclick();
      const feedbackRes = await feedbackResPromise;
      expect(feedbackRes.status()).toBe(200);

      await expect(page.getByText(/Aprobación registrada para la versión v1/i)).toBeVisible();

      const pubRes = await getProposalByTokenApi(api, v1.token);
      expect(pubRes.status()).toBe(200);
      const pubData = (await pubRes.json()) as { feedback: Array<{ id: string }> };
      expect(pubData.feedback).toHaveLength(1);

      await loginAdminApi(api, ADMIN_PASSWORD);
      const detailRes = await getAdminProjectApi(api, created.project.id);
      const detailData = (await detailRes.json()) as { feedback: Array<{ id: string }> };
      expect(detailData.feedback).toHaveLength(1);
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });

  test('T5-06: Hex and float :version params (0x1, 1.0) on PDF attach API are rejected with 400', async ({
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
      await createProposalInPanelViaUi(page, {
        jsonText: JSON.stringify(makeProposalJson(), null, 2),
      });

      await loginAdminApi(api, ADMIN_PASSWORD);
      const validPdfB64 = generateValidProposalPdf({
        title: 'Hex Check',
        version: 'v1',
        brand: intake.answers.marca,
      }).toString('base64');

      for (const badVersion of ['0x1', '1.0', '0']) {
        const res = await api.post(
          `/api/admin/projects/${encodeURIComponent(created.project.id)}/proposals/${badVersion}/pdf`,
          {
            data: {
              pdfBase64: validPdfB64,
              pdfFilename: 'bad-version.pdf',
            },
          },
        );
        expect(res.status(), `Expected 400 for :version=${badVersion}`).toBe(400);
      }
    } finally {
      await api.dispose();
    }
    guards.assertClean();
  });
});
