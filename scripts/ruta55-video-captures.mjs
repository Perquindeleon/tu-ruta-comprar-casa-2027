import { chromium } from 'playwright';
import { createServer } from 'vite';
import fs from 'node:fs/promises';
import path from 'node:path';

const BASE_URL = process.env.RUTA55_DEMO_URL || 'http://127.0.0.1:4175';
const OUT_DIR = path.resolve(process.cwd(), 'remotion/public/captures');

async function buildNormalizedSimulationResponse() {
  const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom' });
  try {
    const { normalizeRuta55PayloadWithDiagnostics } = await vite.ssrLoadModule(
      '/functions/lib/ruta55/normalizer.ts'
    );
    const rawSim = JSON.parse(
      await fs.readFile(path.resolve(process.cwd(), 'src/ruta55/data/editorialLaunchSimulation.json'), 'utf8')
    );
    const { programs } = normalizeRuta55PayloadWithDiagnostics(rawSim, 'production');
    return {
      mode: 'production',
      lastSuccessfulSync: '2026-12-15T22:15:00.000Z',
      totalCount: programs.length,
      draftCount: 0,
      isFallbackBackup: false,
      sourceStatus: 'live',
      programs,
    };
  } finally {
    await vite.close();
  }
}

async function run() {
  const simResponse = await buildNormalizedSimulationResponse();
  console.log(
    'Loaded 9-program production simulation:',
    simResponse.programs.map((p) => p.programId).join(', ')
  );

  await fs.mkdir(OUT_DIR, { recursive: true });
  let browser;
  try {
    browser = await chromium.launch({ headless: true });
  } catch {
    browser = await chromium.launch({ headless: true, channel: 'msedge' });
  }

  const viewports = [
    { name: 'desktop', width: 1440, height: 900, deviceScaleFactor: 2 },
    { name: 'mobile', width: 390, height: 844, deviceScaleFactor: 2 },
  ];

  for (const vp of viewports) {
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      deviceScaleFactor: vp.deviceScaleFactor,
    });
    const page = await context.newPage();

    await page.route('**/api/ruta55/programs*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(simResponse),
      });
    });

    // 1. Inicio (con categorías disponibles)
    await page.goto(`${BASE_URL}/tu-ruta-55`, { waitUntil: 'networkidle' });
    await page.screenshot({ path: path.join(OUT_DIR, `${vp.name}-01-inicio.png`), fullPage: true });

    // 2. Buscador inicial
    await page.goto(`${BASE_URL}/tu-ruta-55/buscar`, { waitUntil: 'networkidle' });
    await page.screenshot({ path: path.join(OUT_DIR, `${vp.name}-02-buscar.png`), fullPage: true });

    // 3. Selección de Florida y Edad 65 años
    await page.selectOption('[id$="-quick-jurisdiction"]', 'FL');
    await page.fill('[id$="-quick-age"]', '65');
    await page.screenshot({ path: path.join(OUT_DIR, `${vp.name}-03-florida-65.png`), fullPage: false });

    // 4. Resultados reales (Florida, 65 años)
    await page.click('#ruta55-search-panel button[type="submit"]');
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(OUT_DIR, `${vp.name}-04-resultados-fl-65.png`), fullPage: true });

    // 5. Guardar programa (primer botón Guardar)
    const saveBtn = page.locator('button:has-text("Guardar")').first();
    if (await saveBtn.count()) {
      await saveBtn.click();
      await page.waitForTimeout(250);
    }
    await page.screenshot({ path: path.join(OUT_DIR, `${vp.name}-05-guardar-programa.png`), fullPage: false });

    // 6. Explorar + Categorías disponibles + Mapa
    await page.goto(`${BASE_URL}/tu-ruta-55/explorar`, { waitUntil: 'networkidle' });
    await page.screenshot({ path: path.join(OUT_DIR, `${vp.name}-06-categorias-mapa.png`), fullPage: true });

    // 7. Ficha de SNAP Florida (con guía de 30 puntos + lectura en voz alta + compartir + PDF)
    await page.goto(`${BASE_URL}/tu-ruta-55/programa/SNAP`, { waitUntil: 'networkidle' });
    await page.screenshot({ path: path.join(OUT_DIR, `${vp.name}-07-ficha-snap-fl.png`), fullPage: true });

    // Scroll a Lectura en voz alta y acciones superiores
    await page.screenshot({ path: path.join(OUT_DIR, `${vp.name}-08-lectura-voz-alta.png`), fullPage: false });

    // Scroll al final (Descargar PDF + Compartir)
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight - window.innerHeight - 220));
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(OUT_DIR, `${vp.name}-09-compartir-pdf.png`), fullPage: false });

    // 8. Ficha de Medicare
    await page.goto(`${BASE_URL}/tu-ruta-55/programa/MEDICARE`, { waitUntil: 'networkidle' });
    await page.screenshot({ path: path.join(OUT_DIR, `${vp.name}-10-ficha-medicare.png`), fullPage: true });

    // 9. Mi Ruta (con programa guardado)
    await page.goto(`${BASE_URL}/tu-ruta-55/favoritos`, { waitUntil: 'networkidle' });
    await page.screenshot({ path: path.join(OUT_DIR, `${vp.name}-11-mi-ruta.png`), fullPage: true });

    await context.close();
  }

  await browser.close();
  console.log(`All 9-program simulation captures saved to ${OUT_DIR}`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
