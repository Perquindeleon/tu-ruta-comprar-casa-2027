import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { inflateSync } from 'node:zlib';
import { jsPDF } from 'jspdf';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { onRequestPost as attachPdfHandler } from '../../functions/api/admin/projects/[id]/proposals/[version]/pdf.ts';
import { onRequestPost as createProposalHandler } from '../../functions/api/admin/projects/[id]/proposals.ts';
import { onRequestGet as getProposalPdfHandler } from '../../functions/api/proposals/[token]/pdf.ts';
import { createAdminSessionToken } from '../../functions/lib/auth.ts';
import { createPortalRepository, createSqliteExecutor } from '../../functions/lib/db.ts';
import type { PortalEnv } from '../../functions/lib/env.ts';
import { sanitizePdfFilename } from '../../functions/lib/validation.ts';
import { LegalModal } from '../components/LegalModal.tsx';
import { LanguageProvider } from '../context/LanguageContext.tsx';
import { ClientProposalPage } from '../portal/pages/ClientProposalPage.tsx';
import type { ProjectRecord } from '../portal/types.ts';
import { generateProposalPdfDoc, truncatePdfTextToWidth } from '../portal/utils/proposalPdf.ts';
import { buildSampleProposalContent } from '../portal/utils/proposalSchema.ts';
import { extractProposalToken, resolveAppRoute } from '../portal/utils/routing.ts';
import { createInMemoryD1, createPagesContext } from './helpers/d1TestHelper.ts';

function makeProjectRecord(marca = 'Duarte Living SD'): ProjectRecord {
  return {
    id: 'proj-t5-001',
    requestCode: 'PRQ-T5001',
    name: 'Camila Duarte',
    email: 'camila.duarte@realtysd.do',
    whatsapp: '+1 809 555 0199',
    status: 'received',
    currentVersion: 0,
    createdAt: '2026-12-02T12:00:00.000Z',
    updatedAt: '2026-12-02T12:00:00.000Z',
    marca,
    ofertaPrioritaria: 'Apartamentos en Piantini y Naco',
    answers: {
      marca,
      ofertaPrioritaria: 'Apartamentos en Piantini y Naco',
      publico: 'Familias jóvenes y compradores en el exterior',
      zona: 'Piantini, Naco y Evaristo Morales',
      presupuestoComprador: 'USD 180,000 - USD 350,000',
      pruebaConfianza: '42 cierres acompañados desde 2021',
      tono: 'Claro, profesional y cercano',
      materiales: '12 fotos autorizadas y logo vectorial',
      accionPrincipal: 'Escribir por WhatsApp',
      atencionContactos: 'Lunes a sábado, 9am - 6pm',
      presupuestoProyecto: 'USD 450',
      aprobador: 'Camila Duarte',
    },
  };
}

function extractPage1TextPositions(pdfBytes: Uint8Array): Array<{ text: string; x: number; y: number; fontSize: number }> {
  const latin1 = Buffer.from(pdfBytes).toString('latin1');
  const objects = new Map<number, string>();
  const objRegex = /(\d+)\s+\d+\s+obj\b([\s\S]*?)endobj/g;
  let match: RegExpExecArray | null = null;
  while ((match = objRegex.exec(latin1)) !== null) {
    objects.set(Number(match[1]), match[2]);
  }

  let firstPageId: number | null = null;
  for (const [, body] of objects) {
    if (/\/Type\s*\/Pages\b/.test(body)) {
      const kids = body.match(/\/Kids\s*\[\s*(\d+)\s+\d+\s+R/);
      if (kids) {
        firstPageId = Number(kids[1]);
        break;
      }
    }
  }
  if (!firstPageId) return [];

  const pageBody = objects.get(firstPageId) ?? '';
  const contentIds: number[] = [];
  const singleRef = pageBody.match(/\/Contents\s+(\d+)\s+\d+\s+R/);
  const arrayRef = pageBody.match(/\/Contents\s*\[([\s\S]*?)\]/);
  if (singleRef) {
    contentIds.push(Number(singleRef[1]));
  } else if (arrayRef) {
    for (const r of arrayRef[1].matchAll(/(\d+)\s+\d+\s+R/g)) {
      contentIds.push(Number(r[1]));
    }
  }

  const items: Array<{ text: string; x: number; y: number; fontSize: number }> = [];
  for (const cid of contentIds) {
    const objBody = objects.get(cid);
    if (!objBody) continue;
    const streamMatch = objBody.match(/stream\r?\n([\s\S]*?)\r?\nendstream/);
    if (!streamMatch) continue;
    const streamText = /\/FlateDecode/.test(objBody)
      ? inflateSync(Buffer.from(streamMatch[1], 'latin1')).toString('latin1')
      : streamMatch[1];

    const tokens = streamText.match(/\((?:\\.|[^\\)])*\)|[^\s()]+/g) ?? [];
    const operands: string[] = [];
    let x = 0;
    let y = 0;
    let fontSize = 10;

    for (const tok of tokens) {
      if (tok.startsWith('(') || /^[\d.-]+$/.test(tok) || tok.startsWith('/')) {
        operands.push(tok);
        continue;
      }
      if (tok === 'BT') {
        x = 0;
        y = 0;
        operands.length = 0;
      } else if (tok === 'ET') {
        operands.length = 0;
      } else if (tok === 'Tf' && operands.length >= 1) {
        const fs = Number(operands[operands.length - 1]);
        if (!Number.isNaN(fs)) fontSize = fs;
        operands.length = 0;
      } else if (tok === 'Tm' && operands.length >= 6) {
        x = Number(operands[operands.length - 2]);
        y = Number(operands[operands.length - 1]);
        operands.length = 0;
      } else if ((tok === 'Td' || tok === 'TD') && operands.length >= 2) {
        x += Number(operands[operands.length - 2]);
        y += Number(operands[operands.length - 1]);
        operands.length = 0;
      } else if (tok === 'Tj' && operands.length >= 1) {
        const rawLit = operands[operands.length - 1];
        if (rawLit.startsWith('(') && rawLit.endsWith(')')) {
          const text = rawLit.slice(1, -1).replace(/\\([()\\])/g, '$1');
          items.push({ text, x, y, fontSize });
        }
        operands.length = 0;
      } else {
        operands.length = 0;
      }
    }
  }
  return items;
}

describe('Tier 5 — BUG-1 Unicode PDF filename sanitization & safe Content-Disposition', () => {
  it('normalizes Unicode, strips >0xFF/control/semicolon characters, and falls back to propuesta.pdf', () => {
    expect(sanitizePdfFilename('Propuesta — Camila 🏡.pdf')).toBe('Propuesta-Camila.pdf');
    expect(sanitizePdfFilename('Cárdenas €500 – Piloto.pdf')).toBe('Cardenas-500-Piloto.pdf');
    expect(sanitizePdfFilename('🏡🎉✨.pdf')).toBe('propuesta.pdf');
    expect(sanitizePdfFilename(';\r\n\0"\\/:*?<>|')).toBe('propuesta.pdf');
    expect(sanitizePdfFilename('archivo; filename=evil.pdf')).toBe('archivo-filename=evil.pdf');

    const safe = sanitizePdfFilename('Propuesta — Camila 🏡.pdf');
    expect(/^[\x20-\x7e]+$/.test(safe)).toBe(true);
    expect(safe.endsWith('.pdf')).toBe(true);
  });

  it('serves 200 application/pdf with ASCII Content-Disposition when uploaded filename contains Unicode > 0xFF', async () => {
    const { db, sqlite } = createInMemoryD1();
    const env: PortalEnv = {
      DB: db,
      ADMIN_PASSWORD: 't5-admin-password-2027',
      ADMIN_SESSION_SECRET: 't5-hmac-secret-key-32bytes-minimum',
    };
    const repo = createPortalRepository(createSqliteExecutor(sqlite));
    const sample = makeProjectRecord();
    const { project } = await repo.createOrDeduplicateProject(
      {
        name: sample.name,
        email: sample.email,
        whatsapp: sample.whatsapp,
        answers: sample.answers,
      },
      '18095550199'
    );

    const sessionToken = await createAdminSessionToken(
      env.ADMIN_SESSION_SECRET!,
      Math.floor(Date.now() / 1000)
    );
    const cookie = `perquin_admin_session=${encodeURIComponent(sessionToken)}`;
    const pdfBytes = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a]);
    const pdfBase64 = Buffer.from(pdfBytes).toString('base64');

    const createRes = await createProposalHandler(
      createPagesContext(
        new Request(`http://127.0.0.1:8789/api/admin/projects/${project.id}/proposals`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: cookie },
          body: JSON.stringify({
            content: buildSampleProposalContent(sample),
            pdfBase64,
            pdfFilename: 'Propuesta — Camila 🏡.pdf',
          }),
        }),
        env,
        { id: project.id }
      )
    );
    expect(createRes.status).toBe(201);
    const createdBody = (await createRes.json()) as {
      proposal: { token: string; pdfFilename: string };
    };
    expect(createdBody.proposal.pdfFilename).toBe('Propuesta-Camila.pdf');

    const downloadRes = await getProposalPdfHandler(
      createPagesContext(
        new Request(`http://127.0.0.1:8789/api/proposals/${createdBody.proposal.token}/pdf`, {
          method: 'GET',
        }),
        env,
        { token: createdBody.proposal.token }
      )
    );
    expect(downloadRes.status).toBe(200);
    expect(downloadRes.headers.get('Content-Type')).toBe('application/pdf');
    expect(downloadRes.headers.get('Content-Disposition')).toBe(
      'inline; filename="Propuesta-Camila.pdf"'
    );
  });
});

describe('Tier 5 — BUG-2 Page 1 PDF brand width truncation', () => {
  it('truncates wide uppercase marca to <= 185 pt so it never overlaps Fecha: on Page 1', () => {
    const probeMarca = 'Marca_MMMMMMMMMMMMMMMMMMMMMMMMMMMM';
    const project = makeProjectRecord(probeMarca);
    const doc = generateProposalPdfDoc({
      content: buildSampleProposalContent(project),
      requestCode: project.requestCode,
      marca: probeMarca,
      clientName: project.name,
      version: 1,
      status: 'under_review',
      createdAt: project.createdAt,
    });

    const measureDoc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'letter' });
    measureDoc.setFont('helvetica', 'bold');
    measureDoc.setFontSize(8.5);
    const helperFit = truncatePdfTextToWidth(measureDoc, probeMarca, 185);
    expect(helperFit.endsWith('...')).toBe(true);
    expect(measureDoc.getTextWidth(helperFit)).toBeLessThanOrEqual(185);

    const bytes = new Uint8Array(doc.output('arraybuffer'));
    const items = extractPage1TextPositions(bytes);
    const fechaItem = items.find((it) => it.text === 'Fecha:');
    expect(fechaItem).toBeDefined();
    const marcaItem = items.find(
      (it) =>
        fechaItem &&
        Math.abs(it.y - fechaItem.y) < 1 &&
        it.x >= 140 &&
        it.x < fechaItem.x
    );
    expect(marcaItem).toBeDefined();
    if (marcaItem && fechaItem) {
      expect(marcaItem.text).toBe(helperFit);
      const marcaEnd = marcaItem.x + measureDoc.getTextWidth(marcaItem.text);
      expect(marcaEnd).toBeLessThan(fechaItem.x - 5);
    }
  });
});

describe('Tier 5 — BUG-3 Empty-token /propuesta routing & ClientProposalPage error UI', () => {
  it('routes /propuesta, /propuesta/, and /propuesta/%20 to propuesta with empty token', () => {
    expect(resolveAppRoute('/propuesta')).toBe('propuesta');
    expect(resolveAppRoute('/propuesta/')).toBe('propuesta');
    expect(resolveAppRoute('/propuesta/%20')).toBe('propuesta');
    expect(extractProposalToken('/propuesta')).toBeNull();
    expect(extractProposalToken('/propuesta/')).toBeNull();
    expect(extractProposalToken('/propuesta/%20')).toBeNull();
    expect(resolveAppRoute('/propuesta/a/b')).toBe('not_found');

    const html = renderToStaticMarkup(<ClientProposalPage token="" />);
    expect(html).toContain('El enlace de propuesta no es válido o está incompleto.');
    expect(html).toContain('role="alert"');
  });
});

describe('Tier 5 — BUG-7 Strict positive integer :version validation', () => {
  it('rejects hex/float/zero/negative :version strings with 400 on PDF attach endpoint', async () => {
    const { db, sqlite } = createInMemoryD1();
    const env: PortalEnv = {
      DB: db,
      ADMIN_PASSWORD: 't5-admin-password-2027',
      ADMIN_SESSION_SECRET: 't5-hmac-secret-key-32bytes-minimum',
    };
    const repo = createPortalRepository(createSqliteExecutor(sqlite));
    const sample = makeProjectRecord();
    const { project } = await repo.createOrDeduplicateProject(
      {
        name: sample.name,
        email: sample.email,
        whatsapp: sample.whatsapp,
        answers: sample.answers,
      },
      '18095550199'
    );
    await repo.createProposal(project.id, buildSampleProposalContent(sample));

    const sessionToken = await createAdminSessionToken(
      env.ADMIN_SESSION_SECRET!,
      Math.floor(Date.now() / 1000)
    );
    const cookie = `perquin_admin_session=${encodeURIComponent(sessionToken)}`;
    const pdfBase64 = Buffer.from([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34]).toString('base64');

    for (const badVersion of ['0x1', '1.0', '0', '-1', '1e2', '+1']) {
      const res = await attachPdfHandler(
        createPagesContext(
          new Request(
            `http://127.0.0.1:8789/api/admin/projects/${project.id}/proposals/${badVersion}/pdf`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Cookie: cookie },
              body: JSON.stringify({ pdfBase64, pdfFilename: 'v1.pdf' }),
            }
          ),
          env,
          { id: project.id, version: badVersion }
        )
      );
      expect(res.status).toBe(400);
    }
  });
});

describe('Tier 5 — BUG-6 LegalModal dialog accessibility & BUG-4/BUG-5 UI guards', () => {
  it('renders LegalModal with role="dialog", aria-modal="true", aria-labelledby, and bilingual close aria-label', () => {
    const esHtml = renderToStaticMarkup(
      <LanguageProvider initialLang="es">
        <LegalModal isOpen type="privacy" onClose={() => {}} />
      </LanguageProvider>
    );
    expect(esHtml).toContain('role="dialog"');
    expect(esHtml).toContain('aria-modal="true"');
    expect(esHtml).toContain('aria-labelledby="legal-modal-title"');
    expect(esHtml).toContain('id="legal-modal-title"');
    expect(esHtml).toContain('aria-label="Cerrar aviso legal"');

    const enHtml = renderToStaticMarkup(
      <LanguageProvider initialLang="en">
        <LegalModal isOpen type="terms" onClose={() => {}} />
      </LanguageProvider>
    );
    expect(enHtml).toContain('role="dialog"');
    expect(enHtml).toContain('aria-modal="true"');
    expect(enHtml).toContain('aria-labelledby="legal-modal-title"');
    expect(enHtml).toContain('aria-label="Close dialog"');
  });

  it('enforces projectsRequestSeqRef, clipboard fallback textarea, and submit ref guards in AdminPanelPage', () => {
    const adminSource = readFileSync(
      resolve(process.cwd(), 'src/portal/pages/AdminPanelPage.tsx'),
      'utf8'
    );
    expect(adminSource).toContain('projectsRequestSeqRef');
    expect(adminSource).toContain('requestSeq !== projectsRequestSeqRef.current');
    expect(adminSource).toContain('projectsRequestSeqRef.current += 1');
    expect(adminSource).toContain('setManualCopyState(');
    expect(adminSource).toContain('readOnly');
    expect(adminSource).toContain('aria-label="Texto para copiar manualmente"');
    expect(adminSource).toContain('loginSubmittingRef');
    expect(adminSource).toContain('publishingProposalRef');
    expect(adminSource).toContain('attachingPdfRef');
    expect(adminSource).toContain('startingProductionRef');
  });

  it('enforces synchronous isSubmittingRef double-click guard and token-change reset in ClientProposalPage', () => {
    const clientSource = readFileSync(
      resolve(process.cwd(), 'src/portal/pages/ClientProposalPage.tsx'),
      'utf8'
    );
    expect(clientSource).toContain('isSubmittingRef');
    expect(clientSource).toContain('if (!data || isSubmittingRef.current) return;');
    expect(clientSource).toContain('isSubmittingRef.current = true;');
    expect(clientSource).toContain('isSubmittingRef.current = false;');

    const resetStart = clientSource.indexOf('if (token !== prevToken)');
    const resetEnd = clientSource.indexOf('const refreshProposal', resetStart);
    const resetBlock = clientSource.slice(resetStart, resetEnd);
    expect(resetBlock).toContain("setApproverName('')");
    expect(resetBlock).toContain("setComments('')");
    expect(resetBlock).toContain('setFormError(null)');
    expect(resetBlock).toContain('setFormNotice(null)');
    expect(resetBlock).toContain('setSubmittingDecision(null)');

    const effectStart = clientSource.indexOf('useEffect(() => {');
    const effectEnd = clientSource.indexOf('}, [token]);', effectStart);
    const effectBlock = clientSource.slice(effectStart, effectEnd);
    expect(effectBlock).toContain('isSubmittingRef.current = false');
  });
});
