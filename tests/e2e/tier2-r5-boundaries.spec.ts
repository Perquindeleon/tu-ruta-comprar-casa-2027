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

test.describe('Tier 2 — R5 Boundaries & Corner Cases (F9–F10) @r5', () => {
  // ─── F9 Boundaries ─────────────────────────────────────────────────────
  test('T2-F9-01: docs/ARCHITECTURE_ANALYSIS.md contains zero placeholder tokens (TBD, TODO, [placeholder])', async () => {
    const content = readArchDoc();
    expect(content).not.toMatch(/\bTBD\b|\bTODO\b|\[placeholder\]/i);
  });

  test('T2-F9-02: Analysis explicitly addresses tu_ruta_2027_data isolation rationale', async () => {
    const content = readArchDoc();
    expect(content).toContain('tu_ruta_2027_data');
    expect(content).toMatch(/aislamiento|isolation|no se transfiere|sin transferir/i);
  });

  test('T2-F9-03: Analysis accurately names reused repo files send-pdf.ts and pdfGenerator.ts', async () => {
    const content = readArchDoc();
    expect(content).toContain('functions/api/send-pdf.ts');
    expect(content).toContain('src/utils/pdfGenerator.ts');
  });

  test('T2-F9-04: Analysis states local verification vs pending remote Cloudflare credentials', async () => {
    const content = readArchDoc();
    expect(content).toMatch(/verificaci[oó]n.*local|local.*verific|wrangler|vitest|playwright/i);
    expect(content).toMatch(/credencial|remoto|Cloudflare|pendiente/i);
  });

  test('T2-F9-05: Analysis justifies persistence and auth choices against wrangler.toml / Pages constraints', async () => {
    const content = readArchDoc();
    expect(content).toMatch(/D1|SQLite/i);
    expect(content).toMatch(/HMAC|HttpOnly|cookie/i);
    expect(content).toMatch(/Pages|wrangler/i);
  });

  // ─── F10 Boundaries ────────────────────────────────────────────────────
  test('T2-F10-01: Mobile 390x844 drawer shows Para Realtors and clicking it closes drawer and navigates to /formulario', async ({
    page,
  }) => {
    const guards = attachRuntimeGuards(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');

    await page.getByRole('button', { name: /Abrir menú de navegación/i }).click();
    const drawerLink = page
      .getByRole('link', { name: /Para Realtors/i })
      .or(page.getByRole('button', { name: /Para Realtors/i }))
      .last();
    await expect(drawerLink).toBeVisible();
    await drawerLink.click();

    await expect(page).toHaveURL(/\/formulario/);
    await expect(page.locator('form')).toBeVisible();
    guards.assertClean();
  });

  test('T2-F10-02: Buyer /incentivos-florida page continues to function and preserves navigation after R5 changes', async ({
    page,
  }) => {
    const guards = attachRuntimeGuards(page);
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/');

    await page
      .locator('nav')
      .getByRole('button', { name: /Incentivos Florida/i })
      .first()
      .click();
    await expect(page).toHaveURL(/incentivos-florida/);
    await expect(page.locator('h1, h2').first()).toBeVisible();

    await page.goBack();
    await expect(page.locator('#diagnostico')).toBeVisible();
    guards.assertClean();
  });

  test('T2-F10-03: LegalModal in ES and EN distinguishes local buyer storage from /formulario server submission to Perquin', async ({
    page,
  }) => {
    const guards = attachRuntimeGuards(page);
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/');

    const openEs = page
      .locator('footer')
      .getByRole('button', { name: /Política de Privacidad/i })
      .first();
    await openEs.scrollIntoViewIfNeeded();
    await openEs.click();

    await expect(page.getByText(/dispositivo/i).first()).toBeVisible();
    await expect(page.getByText(/\/formulario/i).first()).toBeVisible();
    await expect(page.getByText(/Perquin/i).first()).toBeVisible();
    await page.getByRole('button', { name: /Entendido y Aceptar/i }).click();

    await page.getByRole('button', { name: 'EN', exact: true }).click();
    const openEn = page
      .locator('footer')
      .getByRole('button', { name: /Privacy Policy/i })
      .first();
    await openEn.click();
    await expect(page.getByText(/device/i).first()).toBeVisible();
    await expect(page.getByText(/\/formulario/i).first()).toBeVisible();
    await expect(page.getByText(/Perquin/i).first()).toBeVisible();
    guards.assertClean();
  });

  test('T2-F10-04: Clicking R5 CTA after running buyer simulation does not inject tu_ruta_2027_data into /formulario', async ({
    page,
  }) => {
    const guards = attachRuntimeGuards(page);
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/');

    await page.locator('#county-city-input').fill('Orlando');
    await page.locator('#purchase-price-input').fill('415000');

    const stored = await page.evaluate((k) => window.localStorage.getItem(k), STORAGE_KEY);
    expect(stored).toContain('Orlando');

    const cta = page
      .getByRole('link', { name: /Solicitar mi propuesta/i })
      .or(page.getByRole('button', { name: /Solicitar mi propuesta/i }))
      .first();
    await cta.scrollIntoViewIfNeeded();
    await cta.click();
    await expect(page).toHaveURL(/\/formulario/);

    const inputs = page.locator('form input, form textarea');
    const count = await inputs.count();
    for (let i = 0; i < count; i += 1) {
      const val = await inputs.nth(i).inputValue();
      expect(val).not.toContain('Orlando');
      expect(val).not.toContain('415000');
      expect(val).toBe('');
    }
    guards.assertClean();
  });

  test('T2-F10-05: Language toggle ES -> EN -> ES updates all 3 R5 entry points and LegalModal without stale strings', async ({
    page,
  }) => {
    const guards = attachRuntimeGuards(page);
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/');

    await expect(page.locator('nav').getByText('Para Realtors')).toBeVisible();
    await expect(
      page.getByText(/¿Eres realtor y quieres una página o contenido para tus redes\?/i),
    ).toBeVisible();
    await expect(page.locator('footer').getByText(/Web y contenido para realtors/i)).toBeVisible();

    await page.getByRole('button', { name: 'EN', exact: true }).click();
    await expect(page.locator('nav').getByText('Para Realtors')).toHaveCount(0);
    await expect(page.locator('nav').getByText('For Realtors')).toBeVisible();
    await expect(
      page.getByText(/¿Eres realtor y quieres una página o contenido para tus redes\?/i),
    ).toHaveCount(0);
    await expect(
      page.getByText(/Are you a realtor looking for a landing page or social media content\?/i),
    ).toBeVisible();
    await expect(page.getByRole('link', { name: 'Request my proposal' })).toBeVisible();
    await expect(page.locator('footer').getByText('Web & content for realtors')).toBeVisible();

    const enPrivacyBtn = page.locator('footer').getByRole('button', { name: /Privacy Policy/i }).first();
    await enPrivacyBtn.scrollIntoViewIfNeeded();
    await enPrivacyBtn.click();
    const enDialog = page.getByRole('dialog');
    await expect(enDialog).toBeVisible();
    await expect(enDialog.getByText(/Privacy & Data Protection Policy/i)).toBeVisible();
    await expect(enDialog.getByText(/transmitted to Perquin to prepare your proposal\./i)).toBeVisible();
    await enDialog.getByRole('button', { name: /Understood & Close/i }).click();
    await expect(enDialog).toHaveCount(0);

    await page.getByRole('button', { name: 'ES', exact: true }).click();
    await expect(page.locator('nav').getByText('Para Realtors')).toBeVisible();
    await expect(
      page.getByText(/¿Eres realtor y quieres una página o contenido para tus redes\?/i),
    ).toBeVisible();
    await expect(page.getByRole('link', { name: 'Solicitar mi propuesta' })).toBeVisible();
    await expect(page.locator('footer').getByText(/Web y contenido para realtors/i)).toBeVisible();

    const esPrivacyBtn = page.locator('footer').getByRole('button', { name: /Política de Privacidad/i }).first();
    await esPrivacyBtn.scrollIntoViewIfNeeded();
    await esPrivacyBtn.click();
    const esDialog = page.getByRole('dialog');
    await expect(esDialog).toBeVisible();
    await expect(esDialog.getByText(/Política de Privacidad y Protección de Datos/i)).toBeVisible();
    await expect(esDialog.getByText(/se remiten a Perquin/i)).toBeVisible();
    await esDialog.getByRole('button', { name: /Entendido y Aceptar/i }).click();
    guards.assertClean();
  });
});
