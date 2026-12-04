import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import { attachRuntimeGuards, STORAGE_KEY } from './helpers/fixtures.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ARCH_DOC_PATH = path.resolve(__dirname, '..', '..', 'docs', 'ARCHITECTURE_ANALYSIS.md');

function readArchDoc(): string {
  expect(fs.existsSync(ARCH_DOC_PATH), `Missing ${ARCH_DOC_PATH}`).toBe(true);
  return fs.readFileSync(ARCH_DOC_PATH, 'utf8');
}

test.describe('Tier 1 — R5 Features (F9–F10) @r5', () => {
  // ─── F9: Architectural Analysis & Reuse Report ─────────────────────────
  test('T1-F9-01: docs/ARCHITECTURE_ANALYSIS.md exists and is non-empty', async () => {
    const content = readArchDoc();
    expect(content.trim().length).toBeGreaterThan(300);
  });

  test('T1-F9-02: Analysis explicitly evaluates pros and cons of co-located portal vs separate site/page', async () => {
    const content = readArchDoc();
    expect(content).toMatch(/pros|ventajas/i);
    expect(content).toMatch(/contras|desventajas|cons\b/i);
    expect(content).toMatch(/separad|página aparte|sitio aparte|independent/i);
    expect(content).toMatch(/junto|co-ubicad|mismo repositorio|co-located/i);
  });

  test('T1-F9-03: Analysis provides concrete architectural recommendation for the Santo Domingo pilot', async () => {
    const content = readArchDoc();
    expect(content).toMatch(/recomendaci[oó]n|recommendation/i);
    expect(content).toMatch(/piloto|realtor|Santo Domingo/i);
  });

  test('T1-F9-04: Analysis documents concrete reuse vs new build for send-pdf.ts and pdfGenerator.ts', async () => {
    const content = readArchDoc();
    expect(content).toContain('functions/api/send-pdf.ts');
    expect(content).toContain('src/utils/pdfGenerator.ts');
    expect(content).toMatch(/reutiliz|reuse/i);
  });

  test('T1-F9-05: Analysis documents deployment status, local verification evidence, and pending Cloudflare credentials', async () => {
    const content = readArchDoc();
    expect(content).toMatch(/despliegue|deployment/i);
    expect(content).toMatch(/local|wrangler|D1|SQLite/i);
    expect(content).toMatch(/credencial|binding|Cloudflare|pendiente/i);
  });

  // ─── F10: Buyer Site Preservation & R5 Entry Points ────────────────────
  test('T1-F10-01: Buyer educational home renders all core sections and interactive calculator persists to tu_ruta_2027_data', async ({
    page,
  }) => {
    const guards = attachRuntimeGuards(page);
    await page.goto('/');

    await expect(page.locator('#diagnostico')).toBeVisible();
    await expect(page.locator('#calculadora')).toBeVisible();
    await expect(page.locator('#checklist')).toBeVisible();
    await expect(page.locator('#asistencia')).toBeVisible();
    await expect(page.locator('#biblioteca')).toBeVisible();
    await expect(page.locator('#mi-pdf')).toBeVisible();
    await expect(
      page.getByRole('heading', { name: /Resolvemos tus Dudas|Answers to Your Homebuying Questions/i }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: /Abrir Asistente Virtual|Open Virtual Assistant/i }),
    ).toBeVisible();

    const priceInput = page.locator('#purchase-price-input');
    await priceInput.scrollIntoViewIfNeeded();
    await priceInput.fill('325000');
    await expect(page.getByText(/Pago Mensual Total Estimado|Estimated Total Monthly Payment/i)).toBeVisible();

    const stored = await page.evaluate((k) => window.localStorage.getItem(k), STORAGE_KEY);
    expect(stored).toBeTruthy();
    expect(stored!).toContain('325000');
    guards.assertClean();
  });

  test('T1-F10-02: Desktop Navbar and mobile drawer show Para Realtors navigating to /formulario', async ({
    page,
  }) => {
    const guards = attachRuntimeGuards(page);
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/');

    const desktopLink = page
      .locator('nav')
      .getByRole('link', { name: /Para Realtors/i })
      .or(page.locator('nav').getByRole('button', { name: /Para Realtors/i }))
      .first();
    await expect(desktopLink).toBeVisible();
    await desktopLink.click();
    await expect(page).toHaveURL(/\/formulario/);

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await page.getByRole('button', { name: /Abrir menú de navegación/i }).click();
    const mobileLink = page
      .getByRole('link', { name: /Para Realtors/i })
      .or(page.getByRole('button', { name: /Para Realtors/i }))
      .last();
    await expect(mobileLink).toBeVisible();
    await mobileLink.click();
    await expect(page).toHaveURL(/\/formulario/);
    guards.assertClean();
  });

  test('T1-F10-03: Pre-FAQ block renders above FAQ section with Solicitar mi propuesta navigating to /formulario', async ({
    page,
  }) => {
    const guards = attachRuntimeGuards(page);
    await page.goto('/');

    const preFaqPrompt = page.getByText(
      /¿Eres realtor y quieres una página o contenido para tus redes\?/i,
    );
    const faqHeading = page.getByRole('heading', {
      name: /Resolvemos tus Dudas sobre la Compra de Vivienda/i,
    });
    await preFaqPrompt.scrollIntoViewIfNeeded();
    await expect(preFaqPrompt).toBeVisible();
    await expect(faqHeading).toBeVisible();

    const preFaqBox = await preFaqPrompt.boundingBox();
    const faqBox = await faqHeading.boundingBox();
    expect(preFaqBox).toBeTruthy();
    expect(faqBox).toBeTruthy();
    expect(preFaqBox!.y).toBeLessThan(faqBox!.y);

    const cta = page
      .getByRole('link', { name: /Solicitar mi propuesta/i })
      .or(page.getByRole('button', { name: /Solicitar mi propuesta/i }))
      .first();
    await expect(cta).toBeVisible();
    await cta.click();
    await expect(page).toHaveURL(/\/formulario/);
    guards.assertClean();
  });

  test('T1-F10-04: Footer shows Web y contenido para realtors link navigating to /formulario', async ({
    page,
  }) => {
    const guards = attachRuntimeGuards(page);
    await page.goto('/');

    const footerLink = page
      .locator('footer')
      .getByRole('link', { name: /Web y contenido para realtors/i })
      .or(page.locator('footer').getByRole('button', { name: /Web y contenido para realtors/i }))
      .first();
    await footerLink.scrollIntoViewIfNeeded();
    await expect(footerLink).toBeVisible();
    await footerLink.click();
    await expect(page).toHaveURL(/\/formulario/);
    guards.assertClean();
  });

  test('T1-F10-05: Toggling ES/EN switches R5 entry labels and LegalModal copy accurately in both languages', async ({
    page,
  }) => {
    const guards = attachRuntimeGuards(page);
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/');

    await expect(page.locator('nav').getByText(/Para Realtors/i).first()).toBeVisible();
    await page.getByRole('button', { name: 'EN', exact: true }).click();

    await expect(page.locator('nav').getByText(/For Realtors|Realtors/i).first()).toBeVisible();
    await expect(
      page.getByText(/Are you a realtor|realtor looking for/i).first(),
    ).toBeVisible();
    await expect(
      page.locator('footer').getByText(/realtor/i).first(),
    ).toBeVisible();

    const privacyBtnEn = page
      .locator('footer')
      .getByRole('button', { name: /Privacy Policy/i })
      .first();
    await privacyBtnEn.scrollIntoViewIfNeeded();
    await privacyBtnEn.click();
    const dialogEn = page.getByRole('dialog');
    await expect(dialogEn).toBeVisible();
    await expect(dialogEn.getByText(/Perquin/i).first()).toBeVisible();
    await expect(dialogEn.getByText(/\/formulario/i).first()).toBeVisible();
    await dialogEn.getByRole('button', { name: /Understood & Close/i }).click();
    await expect(dialogEn).toHaveCount(0);

    await page.getByRole('button', { name: 'ES', exact: true }).click();
    const privacyBtnEs = page
      .locator('footer')
      .getByRole('button', { name: /Política de Privacidad/i })
      .first();
    await privacyBtnEs.click();
    const dialogEs = page.getByRole('dialog');
    await expect(dialogEs).toBeVisible();
    await expect(dialogEs.getByText(/Perquin/i).first()).toBeVisible();
    await expect(dialogEs.getByText(/\/formulario/i).first()).toBeVisible();
    guards.assertClean();
  });
});
