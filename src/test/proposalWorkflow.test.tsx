import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { inflateSync } from 'node:zlib';
import { jsPDF } from 'jspdf';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { ProposalStructuredContent } from '../portal/types.ts';
import { onRequestPost as attachPdfHandler } from '../../functions/api/admin/projects/[id]/proposals/[version]/pdf.ts';
import { onRequestPost as createProposalHandler } from '../../functions/api/admin/projects/[id]/proposals.ts';
import { createPortalRepository, createSqliteExecutor } from '../../functions/lib/db.ts';
import type { PortalEnv } from '../../functions/lib/env.ts';
import {
  validatePdfBase64,
  validateProposalStructuredContent,
} from '../../functions/lib/validation.ts';
import { ProposalPreview } from '../portal/components/ProposalPreview.tsx';
import { AdminPanelPage } from '../portal/pages/AdminPanelPage.tsx';
import { ClientProposalPage } from '../portal/pages/ClientProposalPage.tsx';
import type { ProjectRecord } from '../portal/types.ts';
import {
  CHATGPT_SECTION_9_INSTRUCTION,
  INTAKE_FIELD_LABELS,
  buildChatGptProposalPrompt,
} from '../portal/utils/chatgptPrompt.ts';
import {
  generateProposalPdfDoc,
  proposalPdfToBase64,
  proposalPdfToBlob,
  sanitizePdfText,
} from '../portal/utils/proposalPdf.ts';
import {
  MAX_PDF_SIZE_BYTES,
  buildSampleProposalContent,
  buildSection6ApprovalTemplate,
  extractHexColor,
  formatSampleProposalJson,
  hexToRgb,
  parseAndValidateProposalJson,
  readPdfFileAsBase64,
  validatePdfBytes,
} from '../portal/utils/proposalSchema.ts';
import {
  extractProposalToken,
  resolveAppRoute,
} from '../portal/utils/routing.ts';
import { createInMemoryD1, createPagesContext } from './helpers/d1TestHelper.ts';

function makeSampleProject(): ProjectRecord {
  return {
    id: 'proj-m3-001',
    requestCode: 'PRQ-M3TEST',
    name: 'Laura Méndez',
    email: 'laura.mendez@realty-sd.do',
    whatsapp: '+1 809 555 0144',
    status: 'received',
    currentVersion: 0,
    createdAt: '2026-12-02T05:00:00.000Z',
    updatedAt: '2026-12-02T05:00:00.000Z',
    marca: 'Méndez Realty SD',
    ofertaPrioritaria: 'Asesoría para compradores en Piantini y Naco',
    answers: {
      marca: 'Méndez Realty SD',
      ofertaPrioritaria: 'Asesoría para compradores en Piantini y Naco',
      publico: 'Familias jóvenes y compradores en el exterior',
      zona: 'Piantini, Naco y Evaristo Morales',
      presupuestoComprador: 'USD 180,000 - USD 350,000',
      pruebaConfianza: '6 años asesorando en Polígono Central con 30+ cierres',
      tono: 'Claro, cercano, profesional y sin exageraciones',
      materiales: 'Carpeta con logo SVG y 10 fotos autorizadas',
      accionPrincipal: 'Escribir por WhatsApp para llamada inicial',
      atencionContactos: 'Laura responde de lunes a sábado, 9am a 6pm',
      presupuestoProyecto: 'USD 350 - USD 500',
      aprobador: 'Laura Méndez (Directora)',
    },
  };
}

describe('M3 Routing and case-preserving proposal tokens', () => {
  it('resolves /panel and /propuesta/:token routes while preserving token casing', () => {
    expect(resolveAppRoute('/panel')).toBe('panel');
    expect(resolveAppRoute('/panel/')).toBe('panel');
    expect(resolveAppRoute('/PANEL')).toBe('panel');

    expect(resolveAppRoute('/propuesta/AbC_123-XyZ')).toBe('propuesta');
    expect(resolveAppRoute('/PROPUESTA/AbC_123-XyZ/')).toBe('propuesta');
    expect(extractProposalToken('/propuesta/AbC_123-XyZ')).toBe('AbC_123-XyZ');
    expect(extractProposalToken('/propuesta/AbC_123-XyZ///')).toBe(
      'AbC_123-XyZ'
    );
    expect(extractProposalToken('/propuesta/Tok%2D123_AbC')).toBe(
      'Tok-123_AbC'
    );

    // Malformed URI should never throw URIError
    expect(extractProposalToken('/propuesta/%E0%A4%A')).toBe('%E0%A4%A');

    // Missing or nested tokens return null from extractProposalToken, while single-segment /propuesta routes to propuesta error view
    expect(extractProposalToken('/propuesta')).toBeNull();
    expect(extractProposalToken('/propuesta/')).toBeNull();
    expect(extractProposalToken('/propuesta/%20')).toBeNull();
    expect(extractProposalToken('/propuesta/a/b')).toBeNull();
    expect(resolveAppRoute('/propuesta')).toBe('propuesta');
    expect(resolveAppRoute('/propuesta/')).toBe('propuesta');
    expect(resolveAppRoute('/propuesta/%20')).toBe('propuesta');
    expect(resolveAppRoute('/propuesta/a/b')).toBe('not_found');
  });
});

describe('M3 ChatGPT Prompt & Proposal Schema parity', () => {
  it('builds prompt with contact info, all 12 labeled answers, and verbatim Section 9 copy', () => {
    const project = makeSampleProject();
    const prompt = buildChatGptProposalPrompt(project);

    expect(prompt).toContain(CHATGPT_SECTION_9_INSTRUCTION);
    expect(prompt).toContain(project.requestCode);
    expect(prompt).toContain(project.name);
    expect(prompt).toContain(project.email);
    expect(prompt).toContain(project.whatsapp);

    for (const entry of INTAKE_FIELD_LABELS) {
      expect(prompt).toContain(entry.label);
      expect(prompt).toContain(project.answers[entry.key]);
    }
    expect(INTAKE_FIELD_LABELS).toHaveLength(12);
    expect(prompt).toContain('"fees"');
    expect(prompt).toContain('presupuestoProyecto');
  });

  it('maintains 1:1 validation parity with functions/lib/validation.ts', () => {
    const project = makeSampleProject();
    const sample = buildSampleProposalContent(project);
    const jsonText = formatSampleProposalJson(project);

    const clientOk = parseAndValidateProposalJson(jsonText);
    const serverOk = validateProposalStructuredContent(sample);
    expect(clientOk.valid).toBe(true);
    expect(serverOk.valid).toBe(true);

    // Empty pending array is explicitly allowed
    const emptyPending = {
      ...sample,
      sections: { ...sample.sections, pending: [] },
    };
    expect(
      parseAndValidateProposalJson(JSON.stringify(emptyPending)).valid
    ).toBe(true);
    expect(validateProposalStructuredContent(emptyPending).valid).toBe(true);

    // Invalid JSON syntax
    const badSyntax = parseAndValidateProposalJson('{ invalid json');
    expect(badSyntax.valid).toBe(false);
    if (!badSyntax.valid) {
      expect(badSyntax.fieldErrors.json).toBeTruthy();
    }

    // Broken schema cases must produce identical fieldError keys on client and server
    const brokenObj = {
      ...sample,
      title: '   ',
      colors: ['#102C46', '#2B7A55'],
      reels: [],
      sections: {
        ...sample.sections,
        facts: [],
        sampleScript: '',
      },
      fees: {
        ...sample.fees,
        currency: '',
      },
    };
    const brokenClient = parseAndValidateProposalJson(
      JSON.stringify(brokenObj)
    );
    const brokenServer = validateProposalStructuredContent(brokenObj);

    expect(brokenClient.valid).toBe(false);
    expect(brokenServer.valid).toBe(false);
    if (!brokenClient.valid && !brokenServer.valid) {
      expect(Object.keys(brokenClient.fieldErrors).sort()).toEqual(
        Object.keys(brokenServer.fieldErrors).sort()
      );
    }
  });

  it('extracts hex colors and validates chunked PDF bytes up to 5 MB', async () => {
    expect(extractHexColor('#102C46 — Azul marino')).toBe('#102C46');
    expect(extractHexColor('#abc')).toBe('#AABBCC');
    expect(extractHexColor('sin hex')).toBeNull();
    expect(hexToRgb('#2B7A55')).toEqual([43, 122, 85]);

    const nonPdfBytes = new TextEncoder().encode('HELLO WORLD');
    expect(validatePdfBytes(nonPdfBytes, 'bad.pdf').valid).toBe(false);

    const oversizedBytes = new Uint8Array(MAX_PDF_SIZE_BYTES + 1);
    oversizedBytes.set([0x25, 0x50, 0x44, 0x46]);
    expect(validatePdfBytes(oversizedBytes, 'huge.pdf').valid).toBe(false);

    // > 128 KB PDF verifies 0x8000 chunked btoa without stack overflow
    const largeValidPdf = new Uint8Array(180_000);
    largeValidPdf.set([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34]);
    const file = new File([largeValidPdf], 'revisado.pdf', {
      type: 'application/pdf',
    });
    const parsed = await readPdfFileAsBase64(file);
    expect(parsed.valid).toBe(true);
    if (parsed.valid) {
      expect(parsed.base64.startsWith('JVBERi')).toBe(true);
      expect(parsed.sizeBytes).toBe(180_000);
      expect(validatePdfBase64(parsed.base64, parsed.filename).valid).toBe(true);
    }
  });
});

function extractPdfStreamText(pdfBytes: Uint8Array): string {
  const raw = Buffer.from(pdfBytes).toString('latin1');
  const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  const chunks: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = streamRegex.exec(raw)) !== null) {
    const bodyBuf = Buffer.from(match[1], 'latin1');
    try {
      chunks.push(inflateSync(bodyBuf).toString('latin1'));
    } catch {
      chunks.push(match[1]);
    }
  }
  return chunks.join('\n');
}

interface ParsedPdfTextItem {
  page: number;
  text: string;
  x: number;
  y: number;
  fontSize: number;
}

interface ParsedPdfPageGeometry {
  pageNumber: number;
  width: number;
  height: number;
  tStarCount: number;
  items: ParsedPdfTextItem[];
  fullText: string;
}

interface PdfStreamGeometry {
  numPages: number;
  tStarCount: number;
  pages: ParsedPdfPageGeometry[];
  fullText: string;
}

function decodePdfLiteralString(raw: string): string {
  let out = '';
  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    if (ch !== '\\') {
      out += ch;
      continue;
    }
    i += 1;
    if (i >= raw.length) break;
    const esc = raw[i];
    if (esc === 'n') out += '\n';
    else if (esc === 'r') out += '\r';
    else if (esc === 't') out += '\t';
    else if (esc === 'b') out += '\b';
    else if (esc === 'f') out += '\f';
    else if (esc === '(' || esc === ')' || esc === '\\') out += esc;
    else if (/[0-7]/.test(esc)) {
      const oct = raw.slice(i, i + 3).match(/^[0-7]{1,3}/)?.[0] ?? esc;
      const code = Number.parseInt(oct, 8);
      const winAnsiMap: Record<number, string> = {
        0x91: '\u2018',
        0x92: '\u2019',
        0x93: '\u201c',
        0x94: '\u201d',
        0x95: '\u2022',
        0x96: '\u2013',
        0x97: '\u2014',
      };
      out += winAnsiMap[code] ?? String.fromCharCode(code);
      i += oct.length - 1;
    } else {
      out += esc;
    }
  }
  return out.replace(/[\u0091-\u0097]/g, (ch) => {
    const winAnsiMap: Record<number, string> = {
      0x91: '\u2018',
      0x92: '\u2019',
      0x93: '\u201c',
      0x94: '\u201d',
      0x95: '\u2022',
      0x96: '\u2013',
      0x97: '\u2014',
    };
    return winAnsiMap[ch.charCodeAt(0)] ?? ch;
  });
}

function tokenizePdfContentStream(stream: string): Array<
  | { type: 'string'; value: string }
  | { type: 'array'; value: string }
  | { type: 'token'; value: string }
> {
  const tokens: Array<
    | { type: 'string'; value: string }
    | { type: 'array'; value: string }
    | { type: 'token'; value: string }
  > = [];
  let i = 0;
  const len = stream.length;

  while (i < len) {
    const ch = stream[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    if (ch === '%') {
      while (i < len && stream[i] !== '\n' && stream[i] !== '\r') i += 1;
      continue;
    }
    if (ch === '(') {
      let depth = 1;
      let start = i + 1;
      i += 1;
      while (i < len && depth > 0) {
        if (stream[i] === '\\') {
          i += 2;
          continue;
        }
        if (stream[i] === '(') depth += 1;
        else if (stream[i] === ')') depth -= 1;
        i += 1;
      }
      const rawLit = stream.slice(start, i - 1);
      tokens.push({ type: 'string', value: decodePdfLiteralString(rawLit) });
      continue;
    }
    if (ch === '[') {
      let start = i + 1;
      i += 1;
      let inStr = false;
      while (i < len) {
        if (inStr) {
          if (stream[i] === '\\') {
            i += 2;
            continue;
          }
          if (stream[i] === ')') inStr = false;
          i += 1;
        } else {
          if (stream[i] === '(') {
            inStr = true;
            i += 1;
          } else if (stream[i] === ']') {
            break;
          } else {
            i += 1;
          }
        }
      }
      const rawArr = stream.slice(start, i);
      const litMatches = rawArr.matchAll(/\(([^)]*(?:\\.[^)]*)*)\)/g);
      let combined = '';
      for (const m of litMatches) {
        combined += decodePdfLiteralString(m[1]);
      }
      tokens.push({ type: 'array', value: combined });
      i += 1;
      continue;
    }
    if (ch === '<' && stream[i + 1] === '<') {
      i += 2;
      continue;
    }
    if (ch === '>' && stream[i + 1] === '>') {
      i += 2;
      continue;
    }
    if (ch === '<') {
      const end = stream.indexOf('>', i + 1);
      if (end === -1) break;
      const hex = stream.slice(i + 1, end).replace(/\s+/g, '');
      const decoded =
        hex.startsWith('FEFF') || hex.startsWith('feff')
          ? Buffer.from(hex.slice(4), 'hex').swap16().toString('utf16le')
          : Buffer.from(hex, 'hex').toString('latin1');
      tokens.push({ type: 'string', value: decoded });
      i = end + 1;
      continue;
    }
    let start = i;
    while (
      i < len &&
      !/\s/.test(stream[i]) &&
      !'()[]<>/{}%'.includes(stream[i])
    ) {
      i += 1;
    }
    if (i === start) {
      tokens.push({ type: 'token', value: stream[i] });
      i += 1;
    } else {
      tokens.push({ type: 'token', value: stream.slice(start, i) });
    }
  }
  return tokens;
}

function inspectPdfStreamGeometry(pdfBytes: Uint8Array): PdfStreamGeometry {
  const latin1 = Buffer.from(pdfBytes).toString('latin1');
  const objects = new Map<number, string>();
  const objRegex = /(\d+)\s+\d+\s+obj\b([\s\S]*?)endobj/g;
  let objMatch: RegExpExecArray | null = null;
  while ((objMatch = objRegex.exec(latin1)) !== null) {
    objects.set(Number(objMatch[1]), objMatch[2]);
  }

  // Resolve page order from /Type /Pages /Kids if available
  const orderedPageIds: number[] = [];
  for (const [, body] of objects) {
    if (/\/Type\s*\/Pages\b/.test(body)) {
      const kidsMatch = body.match(/\/Kids\s*\[([\s\S]*?)\]/);
      if (kidsMatch) {
        for (const r of kidsMatch[1].matchAll(/(\d+)\s+\d+\s+R/g)) {
          orderedPageIds.push(Number(r[1]));
        }
      }
    }
  }

  const pageIds =
    orderedPageIds.length > 0
      ? orderedPageIds
      : Array.from(objects.entries())
          .filter(
            ([, body]) =>
              /\/Type\s*\/Page\b/.test(body) && !/\/Type\s*\/Pages\b/.test(body)
          )
          .map(([id]) => id);

  const pages: ParsedPdfPageGeometry[] = pageIds.map((pageId, idx) => {
    const pageNumber = idx + 1;
    const body = objects.get(pageId) ?? '';
    const mbMatch = body.match(
      /\/MediaBox\s*\[\s*([\d.-]+)\s+([\d.-]+)\s+([\d.-]+)\s+([\d.-]+)\s*\]/
    );
    const width = mbMatch ? Number(mbMatch[3]) - Number(mbMatch[1]) : 612;
    const height = mbMatch ? Number(mbMatch[4]) - Number(mbMatch[2]) : 792;

    const contentIds: number[] = [];
    const singleRef = body.match(/\/Contents\s+(\d+)\s+\d+\s+R/);
    const arrayRef = body.match(/\/Contents\s*\[([\s\S]*?)\]/);
    if (singleRef) {
      contentIds.push(Number(singleRef[1]));
    } else if (arrayRef) {
      for (const r of arrayRef[1].matchAll(/(\d+)\s+\d+\s+R/g)) {
        contentIds.push(Number(r[1]));
      }
    }

    const items: ParsedPdfTextItem[] = [];
    let tStarCount = 0;

    for (const cid of contentIds) {
      const objBody = objects.get(cid);
      if (!objBody) continue;
      const streamMatch = objBody.match(/stream\r?\n([\s\S]*?)\r?\nendstream/);
      if (!streamMatch) continue;
      let streamText = streamMatch[1];
      if (/\/FlateDecode/.test(objBody)) {
        streamText = inflateSync(
          Buffer.from(streamMatch[1], 'latin1')
        ).toString('latin1');
      }

      const tokens = tokenizePdfContentStream(streamText);
      const operands: Array<
        | { type: 'string'; value: string }
        | { type: 'array'; value: string }
        | { type: 'token'; value: string }
      > = [];
      let tm = [1, 0, 0, 1, 0, 0];
      let tlm = [1, 0, 0, 1, 0, 0];
      let fontSize = 10;
      let tl = 0;

      for (const tok of tokens) {
        if (tok.type !== 'token') {
          operands.push(tok);
          continue;
        }
        const op = tok.value;
        if (op === 'BT') {
          tm = [1, 0, 0, 1, 0, 0];
          tlm = [1, 0, 0, 1, 0, 0];
          operands.length = 0;
        } else if (op === 'ET') {
          operands.length = 0;
        } else if (op === 'Tf') {
          const sizeTok = operands[operands.length - 1];
          if (sizeTok && sizeTok.type === 'token') {
            const parsedSize = Number(sizeTok.value);
            if (!Number.isNaN(parsedSize)) fontSize = parsedSize;
          }
          operands.length = 0;
        } else if (op === 'TL') {
          const tlTok = operands[operands.length - 1];
          if (tlTok && tlTok.type === 'token') {
            const parsedTl = Number(tlTok.value);
            if (!Number.isNaN(parsedTl)) tl = parsedTl;
          }
          operands.length = 0;
        } else if (op === 'Tm' && operands.length >= 6) {
          const nums = operands.slice(-6).map((o) => Number(o.value));
          if (nums.every((n) => !Number.isNaN(n))) {
            tm = nums;
            tlm = [...nums];
          }
          operands.length = 0;
        } else if ((op === 'Td' || op === 'TD') && operands.length >= 2) {
          const dx = Number(operands[operands.length - 2].value);
          const dy = Number(operands[operands.length - 1].value);
          if (!Number.isNaN(dx) && !Number.isNaN(dy)) {
            if (op === 'TD') tl = -dy;
            tlm = [tlm[0], tlm[1], tlm[2], tlm[3], tlm[4] + dx, tlm[5] + dy];
            tm = [...tlm];
          }
          operands.length = 0;
        } else if (op === 'T*') {
          tStarCount += 1;
          tlm = [tlm[0], tlm[1], tlm[2], tlm[3], tlm[4], tlm[5] - tl];
          tm = [...tlm];
          operands.length = 0;
        } else if (op === 'Tj' || op === 'TJ' || op === "'") {
          if (op === "'") {
            tStarCount += 1;
            tlm = [tlm[0], tlm[1], tlm[2], tlm[3], tlm[4], tlm[5] - tl];
            tm = [...tlm];
          }
          const textOp = operands[operands.length - 1];
          if (textOp && (textOp.type === 'string' || textOp.type === 'array')) {
            if (textOp.value.trim().length > 0) {
              items.push({
                page: pageNumber,
                text: textOp.value,
                x: tm[4],
                y: tm[5],
                fontSize,
              });
            }
          }
          operands.length = 0;
        } else if (
          op === 'Td' ||
          op === 'TD' ||
          op === 'cm' ||
          op === 're' ||
          op === 'm' ||
          op === 'l' ||
          op === 'c' ||
          op === 'v' ||
          op === 'y' ||
          op === 'rg' ||
          op === 'RG' ||
          op === 'g' ||
          op === 'G' ||
          op === 'w' ||
          op === 'q' ||
          op === 'Q' ||
          op === 'f' ||
          op === 'F' ||
          op === 'S' ||
          op === 'B' ||
          op === 'h' ||
          op === 'W' ||
          op === 'n' ||
          op === 'gs' ||
          op === 'Tr' ||
          op === 'Tc' ||
          op === 'Tw' ||
          op === 'Tz' ||
          op === 'Ts' ||
          op === 'Do'
        ) {
          operands.length = 0;
        } else {
          operands.push(tok);
        }
      }
    }

    return {
      pageNumber,
      width,
      height,
      tStarCount,
      items,
      fullText: items.map((it) => it.text).join(' '),
    };
  });

  return {
    numPages: pages.length,
    tStarCount: pages.reduce((acc, p) => acc + p.tStarCount, 0),
    pages,
    fullText: pages.map((p) => p.fullText).join('\n'),
  };
}

function normalizeTextForPdfMatch(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function assertProposalPdfIntegrity(
  pdfBytes: Uint8Array,
  options: {
    minPages: number;
    expectedSubstrings: string[];
  }
): PdfStreamGeometry {
  expect(Array.from(pdfBytes.subarray(0, 4))).toEqual([0x25, 0x50, 0x44, 0x46]);
  expect(pdfBytes.byteLength).toBeLessThanOrEqual(MAX_PDF_SIZE_BYTES);

  const geom = inspectPdfStreamGeometry(pdfBytes);
  expect(geom.numPages).toBeGreaterThanOrEqual(options.minPages);
  expect(geom.tStarCount).toBe(0);

  for (const page of geom.pages) {
    expect(page.items.length).toBeGreaterThan(0);

    const hasHeader = page.items.some(
      (it) =>
        it.text.includes('PERQUIN') && it.y >= 714 && it.y <= 752
    );
    expect(hasHeader).toBe(true);

    const hasFooter = page.items.some(
      (it) =>
        it.text.includes(`Página ${page.pageNumber} de ${geom.numPages}`) &&
        it.y >= 15 &&
        it.y <= 32
    );
    expect(hasFooter).toBe(true);

    for (const item of page.items) {
      expect(item.y).toBeGreaterThan(0);
      expect(item.x).toBeGreaterThanOrEqual(38);
      expect(item.x).toBeLessThan(page.width - 5);

      const isHeader = item.y >= 714 && item.y <= 752;
      const isFooter = item.y >= 15 && item.y <= 32;
      if (!isHeader && !isFooter) {
        expect(item.y).toBeGreaterThanOrEqual(60);
        expect(item.y).toBeLessThanOrEqual(696);
      }
    }

    // Verify zero overlapping text items on the same page using Helvetica metrics
    const measureDoc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'letter' });
    measureDoc.setFont('helvetica', 'normal');
    for (let i = 0; i < page.items.length; i += 1) {
      for (let j = i + 1; j < page.items.length; j += 1) {
        const a = page.items[i];
        const b = page.items[j];
        const yDiff = Math.abs(a.y - b.y);
        if (yDiff < Math.min(a.fontSize, b.fontSize) * 0.75) {
          measureDoc.setFontSize(a.fontSize);
          const aEnd = a.x + measureDoc.getTextWidth(a.text);
          measureDoc.setFontSize(b.fontSize);
          const bEnd = b.x + measureDoc.getTextWidth(b.text);
          const overlap = Math.min(aEnd, bEnd) - Math.max(a.x, b.x);
          expect(
            overlap,
            `Page ${page.pageNumber} overlap between "${a.text}" (x=${a.x}, y=${a.y}, fs=${a.fontSize}) and "${b.text}" (x=${b.x}, y=${b.y}, fs=${b.fontSize})`
          ).toBeLessThanOrEqual(2);
        }
      }
    }
  }

  const normalizedFull = normalizeTextForPdfMatch(geom.fullText);
  for (const snippet of options.expectedSubstrings) {
    expect(normalizedFull).toContain(normalizeTextForPdfMatch(snippet));
  }

  return geom;
}

describe('M3 Proposal PDF generation (jsPDF + autoTable)', () => {
  it('generates a multi-page Spanish PDF <= 5 MB with %PDF header and sanitized WinAnsi text', async () => {
    const project = makeSampleProject();
    const baseSample = buildSampleProposalContent(project);
    const richContent = {
      ...baseSample,
      sections: {
        ...baseSample.sections,
        sampleScript: Array.from(
          { length: 24 },
          (_, idx) =>
            `Bloque ${idx + 1}: → Paso clave ≥ 100% verificado en Santo Domingo antes de separar tu vivienda.`
        ).join('\n\n'),
      },
    };

    expect(sanitizePdfText('A → B ≥ 10 ≤ 20 ✓')).toBe('A -> B >= 10 <= 20 [OK]');

    const pdfInput = {
      content: richContent,
      requestCode: project.requestCode,
      marca: project.marca,
      clientName: project.name,
      version: 2,
      status: 'under_review' as const,
      createdAt: project.createdAt,
      statedProjectBudget: project.answers.presupuestoProyecto,
    };

    const doc = generateProposalPdfDoc(pdfInput);
    expect(doc.getNumberOfPages()).toBeGreaterThanOrEqual(2);

    const encoded = proposalPdfToBase64(pdfInput);
    expect(encoded.valid).toBe(true);
    if (encoded.valid) {
      expect(encoded.base64.startsWith('JVBERi')).toBe(true);
      expect(encoded.sizeBytes).toBeLessThanOrEqual(MAX_PDF_SIZE_BYTES);
      expect(encoded.filename).toBe('propuesta-PRQ-M3TEST-v2.pdf');

      const serverPdfCheck = validatePdfBase64(
        encoded.base64,
        encoded.filename
      );
      expect(serverPdfCheck.valid).toBe(true);
      if (serverPdfCheck.valid) {
        expect(Array.from(serverPdfCheck.bytes.subarray(0, 4))).toEqual([
          0x25, 0x50, 0x44, 0x46,
        ]);
      }
    }

    const blob = proposalPdfToBlob(pdfInput);
    const blobBytes = new Uint8Array(await blob.arrayBuffer());
    expect(Array.from(blobBytes.subarray(0, 4))).toEqual([
      0x25, 0x50, 0x44, 0x46,
    ]);
  });

  it('truncates a 180-character marca in the footer and maps € currency cleanly', () => {
    expect(sanitizePdfText('€450')).toBe('EUR 450');
    expect(sanitizePdfText('€ 450')).toBe('EUR 450');
    expect(sanitizePdfText('450€')).toBe('450 EUR');
    expect(sanitizePdfText('450 €')).toBe('450 EUR');
    expect(sanitizePdfText('€')).toBe('EUR');
    expect(sanitizePdfText('Precio €500 - €800')).toBe('Precio EUR 500 - EUR 800');

    const project = makeSampleProject();
    const baseSample = buildSampleProposalContent(project);
    const longMarca = `Inmobiliaria Santo Domingo ${'X'.repeat(153)}`;
    expect(longMarca).toHaveLength(180);

    const pdfInput = {
      content: {
        ...baseSample,
        fees: {
          ...baseSample.fees,
          pilotPrice: '€450',
          currency: 'EUR (€)',
        },
      },
      requestCode: project.requestCode,
      marca: longMarca,
      clientName: project.name,
      version: 1,
      status: 'under_review' as const,
      createdAt: project.createdAt,
      statedProjectBudget: '€400 - €600',
    };

    const doc = generateProposalPdfDoc(pdfInput);
    expect(doc.getNumberOfPages()).toBeGreaterThanOrEqual(2);

    const encoded = proposalPdfToBase64(pdfInput);
    expect(encoded.valid).toBe(true);
    if (!encoded.valid) throw new Error(encoded.error);

    expect(encoded.base64.startsWith('JVBERi')).toBe(true);
    expect(encoded.sizeBytes).toBeLessThanOrEqual(MAX_PDF_SIZE_BYTES);

    const validated = validatePdfBase64(encoded.base64, encoded.filename);
    expect(validated.valid).toBe(true);
    if (!validated.valid) throw new Error(validated.error);

    const streamText = extractPdfStreamText(validated.bytes);
    expect(streamText).not.toContain(longMarca);
    expect(streamText).toContain(
      `Web y Contenido  |  ${longMarca.slice(0, 41)}...`
    );
    expect(streamText).toContain('EUR 450');
    expect(streamText).toContain('EUR 400 - EUR 600');
  });

  it('generates standard T1-F7-01 proposal PDF with zero T* operators, printable bounds [60, 696], and zero overlaps', () => {
    const standardContent: ProposalStructuredContent = {
      title: 'Propuesta Piloto Web y Reels — Caribe Homes RD (T1-F7-01)',
      summary:
        'Miniweb de una página y cuatro reels verticales en español orientados a conversaciones calificadas por WhatsApp en Santo Domingo.',
      audience:
        'Familias y compradores en el exterior buscando apartamentos verificados en Piantini y Naco con presupuesto entre USD $180,000 y USD $320,000.',
      positioning:
        'Asesoría inmobiliaria transparente en Santo Domingo: datos verificados antes de visitar.',
      headline:
        'Compra tu apartamento en Piantini o Naco con cifras claras desde el primer mensaje',
      colors: ['#0F2A43', '#C99A49', '#F7F4EE'],
      sections: {
        facts: [
          'Zona confirmada: Piantini, Naco y Evaristo Morales en Santo Domingo.',
          'Canal único de contacto: WhatsApp atendido por Laura Méndez.',
          'Material disponible: 12 fotos reales y ficha técnica autorizada.',
        ],
        pending: [
          'Confirmar disponibilidad vigente y moneda exacta de dos unidades antes de publicar.',
          'Autorizar testimonio escrito de cliente previo.',
        ],
        pageOutline: [
          { section: 'Portada', purpose: 'Quién eres, a quién ayudas y botón directo a WhatsApp.' },
          { section: 'Presentación', purpose: 'Biografía breve y credenciales verificadas de la realtor.' },
          { section: 'Oferta', purpose: 'Asesoría e inventario autorizado con precio y moneda confirmados.' },
          { section: 'Confianza', purpose: 'Proceso paso a paso de acompañamiento y reseñas autorizadas.' },
          { section: 'Preguntas frecuentes', purpose: 'Objeciones comunes sobre inicial, banco y reserva.' },
          { section: 'Contacto', purpose: 'WhatsApp directo, horario de atención y aviso de privacidad.' },
        ],
        sampleScript:
          'Gancho (0-3s): ¿Buscas apartamento en Piantini sin perder semanas viendo opciones fuera de tu presupuesto? Cuerpo (4-35s): Antes de agendar una visita revisamos tres puntos reales: cuota inicial, gastos legales y disponibilidad confirmada del proyecto. Cierre (36-45s): Escríbeme por WhatsApp y te envío la guía práctica de tu rango.',
        sampleCaption:
          '¿Evaluando apartamentos en Piantini o Naco? Antes de visitar proyectos, solicita por WhatsApp el desglose real de reserva, inicial y tiempos de entrega.',
      },
      reels: [
        {
          title: 'Reel 1: Quién te acompaña en Santo Domingo',
          hook: 'Tres errores que frenan a quien compra apartamento en Piantini por primera vez',
          description: 'Presentación de marca, enfoque transparente y llamado directo a WhatsApp.',
        },
        {
          title: 'Reel 2: Duda frecuente sobre financiamiento',
          hook: 'Cuánto necesitas realmente para separar y cerrar sin sorpresas',
          description: 'Explicación clara de inicial, gastos de cierre y precalificación bancaria.',
        },
        {
          title: 'Reel 3: Oferta y recorrido guiado',
          hook: 'Qué revisamos en una ficha antes de recomendarte una visita en Naco',
          description: 'Criterios verificados de precio, moneda, parqueos y mantenimiento.',
        },
        {
          title: 'Reel 4: Objeción de compradores en el exterior',
          hook: '¿Vives fuera y temes comprar a distancia? Así validamos cada paso',
          description: 'Proceso documental paso a paso con llamado único a WhatsApp.',
        },
      ],
      scope: [
        'Piloto de 30 días desde el lanzamiento',
        'Miniweb de una página optimizada para móvil con llamado a WhatsApp',
        '4 reels verticales en español (40–55 s) con guion y caption',
        'Informe final de resultados reales al cierre del piloto',
      ],
      schedule: {
        startCondition: 'Inicia tras aprobar la versión vigente y recibir materiales mínimos.',
        milestones: [
          { name: 'Entrega de vista previa de miniweb y guiones', timing: 'Día 5' },
          { name: 'Ronda consolidada de revisión', timing: 'Día 8' },
          { name: 'Aprobación para publicar', timing: 'Día 12' },
          { name: 'Lanzamiento del piloto de 30 días', timing: 'Día 14' },
        ],
      },
      fees: {
        pilotPrice: 'USD $650',
        currency: 'USD',
        externalCosts: 'Dominio, alojamiento y pauta publicitaria opcional no incluidos; cotizados aparte.',
        paymentTerms: '50% al aprobar la propuesta vigente y 50% en la aprobación para publicar.',
        note: 'Honorarios profesionales de Perquin separados del presupuesto inicial declarado por la clienta.',
      },
      exclusions: [
        'Pauta publicitaria pagada en Meta Ads y presupuesto de anuncios',
        'Rodaje presencial, alquiler de estudio o contratación de locutores',
        'Gestión diaria de comunidad o atención directa de prospectos',
      ],
      responsibilities: {
        client: [
          'Entregar fotos autorizadas y confirmar precios, moneda y disponibilidad',
          'Aprobar por escrito la propuesta y los materiales finales',
          'Atender los contactos recibidos por WhatsApp en su horario acordado',
        ],
        perquin: [
          'Diseñar y maquetar la miniweb de una página',
          'Redactar guiones, editar los 4 reels y preparar los captions',
          'Entregar el informe de métricas reales al finalizar los 30 días',
        ],
      },
      revisions:
        'Incluye una ronda consolidada de cambios en la propuesta y una ronda en los materiales producidos.',
    };

    const encoded = proposalPdfToBase64({
      content: standardContent,
      requestCode: 'PRQ-T1F701',
      marca: 'Caribe Homes RD',
      clientName: 'Laura Méndez',
      version: 1,
      status: 'under_review',
      createdAt: '2026-12-02T05:00:00.000Z',
      statedProjectBudget: 'USD $450',
    });

    expect(encoded.valid).toBe(true);
    if (!encoded.valid) throw new Error(encoded.error);
    const validated = validatePdfBase64(encoded.base64, encoded.filename);
    expect(validated.valid).toBe(true);
    if (!validated.valid) throw new Error(validated.error);

    assertProposalPdfIntegrity(validated.bytes, {
      minPages: 2,
      expectedSubstrings: [
        standardContent.title,
        standardContent.headline,
        'USD $650',
        'USD $450',
        standardContent.revisions,
        'Entregar el informe de metricas reales al finalizar los 30 dias',
      ],
    });
  });

  it('paginates heavy T4-03 stress fixture (12-scene script, >1200-char caption, 8+ outline rows, 18+ bullets, long revisions) cleanly across pages', () => {
    const project = makeSampleProject();
    const baseSample = buildSampleProposalContent(project);

    const longScript = [
      ...Array.from(
        { length: 12 },
        (_, idx) =>
          `Escena ${idx + 1}: Presentación clara de apartamentos en Naco — inversión, inicial, plazos bancarios y asesoría personalizada.`
      ),
      ...Array.from(
        { length: 24 },
        (_, idx) =>
          `Toma extra ${idx + 1}: Desglose detallado de verificación legal, certificación de título, costos de traspaso y reserva sin promesas vacías para compradores exigentes.`
      ),
    ].join('\n');

    const longCaption =
      `${'¿Evaluando apartamentos en Piantini, Naco o Evaristo Morales? Antes de separar revisamos precios reales, moneda, cuota inicial y respaldo legal paso a paso. '.repeat(9)}TAIL_CAPTION_T403`;
    expect(longCaption.length).toBeGreaterThan(1200);

    const longOutline = Array.from({ length: 8 }, (_, idx) => ({
      section: `Bloque ${idx + 1}: Sección estratégica ${idx + 1}`,
      purpose: `Explicar con claridad el paso ${idx + 1} del proceso de compra, requisitos de precalificación bancaria y tiempos estimados de cierre en Santo Domingo.`,
      notes: `Nota verificada ${idx + 1}: incluir llamado directo a WhatsApp y enlace a guía de requisitos sin cifras inventadas.`,
    }));

    const makeBullets = (prefix: string, count: number) =>
      Array.from(
        { length: count },
        (_, idx) =>
          `${prefix} ${idx + 1}: Verificación documental completa en Polígono Central, validación de precios vigentes en dólares y coordinación directa de citas calificadas por WhatsApp (${prefix}_MARKER_${idx + 1}).`
      );

    const longRevisions =
      `${'Incluye una ronda consolidada de ajustes de contenido, tono, estructura de miniweb, ganchos de reels y cronograma tras la entrega de la propuesta inicial. '.repeat(6)}TAIL_REVISIONS_T403`;

    const stressContent: ProposalStructuredContent = {
      ...baseSample,
      title: 'Propuesta Integral — Inmobiliaria Águila & Sol RD (Auditoría Estrés T4-03)',
      headline: '¿Cómo captar compradores calificados en Santo Domingo sin promesas vacías?',
      colors: [
        '#0F2A43 — Azul Marino Corporativo Santo Domingo para encabezados principales',
        '#C99A49 — Dorado Cálido de Acento Premium para detalles clave',
        '#F7F4EE — Crema Neutro Editorial para bloques de lectura prolongada',
      ],
      sections: {
        facts: makeBullets('Hecho', 4),
        pending: makeBullets('Pendiente', 3),
        pageOutline: longOutline,
        sampleScript: longScript,
        sampleCaption: longCaption,
      },
      scope: makeBullets('Alcance', 4),
      exclusions: makeBullets('Exclusión', 3),
      responsibilities: {
        client: makeBullets('AporteClienta', 3),
        perquin: makeBullets('Perquin', 3),
      },
      revisions: longRevisions,
    };

    const encoded = proposalPdfToBase64({
      content: stressContent,
      requestCode: 'PRQ-STRESS03',
      marca: 'Inmobiliaria Águila & Sol RD',
      clientName: project.name,
      version: 2,
      status: 'under_review',
      createdAt: project.createdAt,
      statedProjectBudget: 'USD $450',
    });

    expect(encoded.valid).toBe(true);
    if (!encoded.valid) throw new Error(encoded.error);
    const validated = validatePdfBase64(encoded.base64, encoded.filename);
    expect(validated.valid).toBe(true);
    if (!validated.valid) throw new Error(validated.error);

    const geom = assertProposalPdfIntegrity(validated.bytes, {
      minPages: 5,
      expectedSubstrings: [
        stressContent.title,
        'Escena 1:',
        'Escena 12:',
        'Guion de muestra completo (continuacion)',
        'TAIL_CAPTION_T403',
        'Bloque 1:',
        'Bloque 8:',
        'Hecho_MARKER_4',
        'Pendiente_MARKER_3',
        'Alcance_MARKER_4',
        'Exclusión_MARKER_3'.replace('ó', 'o'),
        'AporteClienta_MARKER_3',
        'Perquin_MARKER_3',
        stressContent.fees.pilotPrice,
        'USD $450',
        'TAIL_REVISIONS_T403',
      ],
    });
    expect(geom.tStarCount).toBe(0);
  });
});

describe('M3 SSR Components & Buyer Isolation', () => {
  it('renders ProposalPreview with all structured fields and separated statedProjectBudget', () => {
    const project = makeSampleProject();
    const content = buildSampleProposalContent(project);

    const adminHtml = renderToStaticMarkup(
      <ProposalPreview
        content={content}
        projectMeta={{
          requestCode: project.requestCode,
          marca: project.marca,
          clientName: project.name,
          status: 'under_review',
          version: 1,
          createdAt: project.createdAt,
          statedProjectBudget: project.answers.presupuestoProyecto,
        }}
      />
    );

    expect(adminHtml).toContain(content.title);
    expect(adminHtml).toContain(content.headline);
    expect(adminHtml).toContain(content.colors[0]);
    expect(adminHtml).toContain(content.colors[1]);
    expect(adminHtml).toContain(content.colors[2]);
    expect(adminHtml).toContain('Reel 1');
    expect(adminHtml).toContain('Reel 4');
    expect(adminHtml).toContain(content.fees.pilotPrice);
    expect(adminHtml).toContain('USD 350 - USD 500');
    expect(adminHtml).toContain('no constituye tarifa acordada');

    const clientHtml = renderToStaticMarkup(
      <ProposalPreview
        content={content}
        projectMeta={{
          requestCode: project.requestCode,
          marca: project.marca,
          clientName: project.name,
          status: 'under_review',
          version: 1,
          createdAt: project.createdAt,
        }}
      />
    );
    expect(clientHtml).not.toContain('USD 350 - USD 500');
  });

  it('renders AdminPanelPage behind Spanish auth gate without leaking project data', () => {
    const html = renderToStaticMarkup(<AdminPanelPage />);
    expect(html).toContain('type="password"');
    expect(html).toContain('Iniciar sesión');
    expect(html).toContain('min-h-[44px]');
    expect(html).not.toContain('Iniciar producción');
    expect(html).not.toContain('Publicar propuesta');
    expect(html).not.toContain('tu_ruta_2027_data');
  });

  it('resets stagedPdf, stagedPdfError, replacePdfStaged, and file inputs in AdminPanelPage loadProjectDetail and handleSessionExpired', () => {
    const source = readFileSync(
      resolve(process.cwd(), 'src/portal/pages/AdminPanelPage.tsx'),
      'utf8'
    );

    const loadDetailMatch = source.match(
      /const loadProjectDetail = useCallback\(([\s\S]*?)\n  \);/
    );
    expect(loadDetailMatch).not.toBeNull();
    const loadDetailBody = loadDetailMatch?.[1] ?? '';

    expect(loadDetailBody).toContain('setStagedPdf(null)');
    expect(loadDetailBody).toContain('setStagedPdfError(null)');
    expect(loadDetailBody).toContain('setReplacePdfStaged(null)');
    expect(loadDetailBody).toContain('setReplacePdfError(null)');
    expect(loadDetailBody).toContain("stagedPdfInputRef.current.value = ''");
    expect(loadDetailBody).toContain("replacePdfInputRef.current.value = ''");

    const sessionExpiredMatch = source.match(
      /const handleSessionExpired = useCallback\(([\s\S]*?)\n  \);/
    );
    expect(sessionExpiredMatch).not.toBeNull();
    const sessionExpiredBody = sessionExpiredMatch?.[1] ?? '';
    expect(sessionExpiredBody).toContain('clearPdfStagingState()');

    expect(source).toContain('key={`staged-pdf-${detail.project.id}`}');
    expect(source).toContain(
      'key={`replace-pdf-${detail.project.id}-${prop.version}`}'
    );
  });

  it('renders ClientProposalPage cleanly with zero admin controls', () => {
    const html = renderToStaticMarkup(<ClientProposalPage token="" />);
    expect(html).toContain('Propuesta no disponible');
    expect(html).not.toContain('/panel');
    expect(html).not.toContain('Iniciar producción');
    expect(html).not.toContain('tu_ruta_2027_data');

    const approvalTpl = buildSection6ApprovalTemplate(
      'Méndez Realty SD',
      2,
      '2 de diciembre de 2026'
    );
    expect(approvalTpl).toContain('Apruebo la propuesta Méndez Realty SD');
    expect(approvalTpl).toContain('versión v2');
    expect(approvalTpl).toContain('Autorizo iniciar la producción');
  });

  it('keeps all M3 portal files completely isolated from buyer storage and context', () => {
    const m3Files = [
      'src/portal/utils/routing.ts',
      'src/portal/utils/chatgptPrompt.ts',
      'src/portal/utils/proposalSchema.ts',
      'src/portal/utils/proposalPdf.ts',
      'src/portal/components/PortalLayout.tsx',
      'src/portal/components/ProposalPreview.tsx',
      'src/portal/pages/AdminPanelPage.tsx',
      'src/portal/pages/ClientProposalPage.tsx',
    ];

    for (const relPath of m3Files) {
      const source = readFileSync(resolve(process.cwd(), relPath), 'utf8');
      expect(source).not.toContain('tu_ruta_2027_data');
      expect(source).not.toContain('localStorage');
      expect(source).not.toContain('LanguageContext');
      expect(source).not.toContain('AssistantChatbot');
    }
  });
});

describe('M3 Backend DB hardening (409 immutability & atomic guards)', () => {
  it('rejects attachProposalPdf on stale version, approved, and in_production with 409 and guards createProposal in_production', async () => {
    const { db, sqlite } = createInMemoryD1();
    const env: PortalEnv = {
      DB: db,
      ADMIN_PASSWORD: 'secret-password-2027',
      ADMIN_SESSION_SECRET: 'hmac-secret-key-for-m3-tests-32bytes',
    };
    const repo = createPortalRepository(createSqliteExecutor(sqlite));

    const sampleProject = makeSampleProject();
    const { project } = await repo.createOrDeduplicateProject(
      {
        name: sampleProject.name,
        email: sampleProject.email,
        whatsapp: sampleProject.whatsapp,
        answers: sampleProject.answers,
      },
      '18095550144'
    );

    const v1Content = buildSampleProposalContent(sampleProject);
    const v1Created = await repo.createProposal(project.id, v1Content);
    expect(v1Created.kind).toBe('created');

    const v2Content = { ...v1Content, title: 'Propuesta v2 actualizada' };
    const v2Created = await repo.createProposal(project.id, v2Content);
    expect(v2Created.kind).toBe('created');
    if (v2Created.kind !== 'created') throw new Error('Expected v2 created');

    const pdfBytes = new Uint8Array([
      0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a,
    ]);
    const pdfBase64 = Buffer.from(pdfBytes).toString('base64');

    // 1. Stale version v1 once v2 is current -> conflict / 409
    const staleAttach = await repo.attachProposalPdf(project.id, 1, {
      cleanBase64: pdfBase64,
      sizeBytes: pdfBytes.byteLength,
      filename: 'stale-v1.pdf',
    });
    expect(staleAttach.kind).toBe('conflict');

    // Login cookie for API endpoint checks
    const { createAdminSessionToken } = await import(
      '../../functions/lib/auth.ts'
    );
    const sessionToken = await createAdminSessionToken(
      env.ADMIN_SESSION_SECRET!,
      Math.floor(Date.now() / 1000)
    );
    const cookieHeader = `perquin_admin_session=${encodeURIComponent(sessionToken)}`;

    const staleHttp = await attachPdfHandler(
      createPagesContext(
        new Request(
          `http://127.0.0.1:8788/api/admin/projects/${project.id}/proposals/1/pdf`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Cookie: cookieHeader,
            },
            body: JSON.stringify({
              pdfBase64,
              pdfFilename: 'stale-v1.pdf',
            }),
          }
        ),
        env,
        { id: project.id, version: '1' }
      )
    );
    expect(staleHttp.status).toBe(409);

    // 2. Active v2 while under_review -> allowed
    const activeAttach = await repo.attachProposalPdf(project.id, 2, {
      cleanBase64: pdfBase64,
      sizeBytes: pdfBytes.byteLength,
      filename: 'active-v2.pdf',
    });
    expect(activeAttach.kind).toBe('attached');

    // 3. Approve v2 -> attachProposalPdf on v2 must return conflict / 409
    const approveRes = await repo.submitFeedback(v2Created.proposal.token, {
      decision: 'approved',
      approverName: 'Laura Méndez',
      comments: 'Aprobado v2.',
    });
    expect(approveRes.kind).toBe('recorded');

    const approvedAttach = await repo.attachProposalPdf(project.id, 2, {
      cleanBase64: pdfBase64,
      sizeBytes: pdfBytes.byteLength,
      filename: 'overwrite-after-approve.pdf',
    });
    expect(approvedAttach.kind).toBe('conflict');

    const approvedHttp = await attachPdfHandler(
      createPagesContext(
        new Request(
          `http://127.0.0.1:8788/api/admin/projects/${project.id}/proposals/2/pdf`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Cookie: cookieHeader,
            },
            body: JSON.stringify({
              pdfBase64,
              pdfFilename: 'overwrite-after-approve.pdf',
            }),
          }
        ),
        env,
        { id: project.id, version: '2' }
      )
    );
    expect(approvedHttp.status).toBe(409);

    // 4. Start production -> both attachProposalPdf and createProposal return 409 with zero extra rows
    const prodStart = await repo.startProduction(project.id);
    expect(prodStart.kind).toBe('started');

    const inProdAttach = await repo.attachProposalPdf(project.id, 2, {
      cleanBase64: pdfBase64,
      sizeBytes: pdfBytes.byteLength,
      filename: 'after-prod.pdf',
    });
    expect(inProdAttach.kind).toBe('conflict');

    const countBefore = (
      sqlite
        .prepare('SELECT COUNT(*) AS cnt FROM proposals WHERE project_id = ?')
        .get(project.id) as { cnt: number }
    ).cnt;

    const inProdCreate = await createProposalHandler(
      createPagesContext(
        new Request(
          `http://127.0.0.1:8788/api/admin/projects/${project.id}/proposals`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Cookie: cookieHeader,
            },
            body: JSON.stringify({
              content: v2Content,
              pdfBase64,
              pdfFilename: 'v3-blocked.pdf',
            }),
          }
        ),
        env,
        { id: project.id }
      )
    );
    expect(inProdCreate.status).toBe(409);

    const countAfter = (
      sqlite
        .prepare('SELECT COUNT(*) AS cnt FROM proposals WHERE project_id = ?')
        .get(project.id) as { cnt: number }
    ).cnt;
    expect(countAfter).toBe(countBefore);
  });

  it('returns conflict (409) instead of throwing UNIQUE constraint failed on concurrent createProposal race', async () => {
    const { db, sqlite } = createInMemoryD1();
    const env: PortalEnv = {
      DB: db,
      ADMIN_PASSWORD: 'secret-password-2027',
      ADMIN_SESSION_SECRET: 'hmac-secret-key-for-m3-tests-32bytes',
    };
    const repo = createPortalRepository(createSqliteExecutor(sqlite));

    const sampleProject = makeSampleProject();
    const { project } = await repo.createOrDeduplicateProject(
      {
        name: sampleProject.name,
        email: sampleProject.email,
        whatsapp: sampleProject.whatsapp,
        answers: sampleProject.answers,
      },
      '18095550144'
    );

    const v1Content = buildSampleProposalContent(sampleProject);

    // Direct concurrent repo race: one must succeed, the other must cleanly return { kind: 'conflict' }
    const [resA, resB] = await Promise.all([
      repo.createProposal(project.id, v1Content),
      repo.createProposal(project.id, v1Content),
    ]);

    const kinds = [resA.kind, resB.kind].sort();
    expect(kinds).toEqual(['conflict', 'created']);

    const conflictResult = resA.kind === 'conflict' ? resA : resB;
    if (conflictResult.kind !== 'conflict') {
      throw new Error('Expected one conflict result');
    }
    expect(conflictResult.error).toContain('en paralelo');

    const countAfterRepoRace = (
      sqlite
        .prepare('SELECT COUNT(*) AS cnt FROM proposals WHERE project_id = ?')
        .get(project.id) as { cnt: number }
    ).cnt;
    expect(countAfterRepoRace).toBe(1);

    // HTTP handler race: simulate a parallel worker inserting version 2 right before db.batch()
    const { createAdminSessionToken } = await import(
      '../../functions/lib/auth.ts'
    );
    const sessionToken = await createAdminSessionToken(
      env.ADMIN_SESSION_SECRET!,
      Math.floor(Date.now() / 1000)
    );
    const cookieHeader = `perquin_admin_session=${encodeURIComponent(sessionToken)}`;
    const v2Content = { ...v1Content, title: 'Propuesta v2 concurrente' };

    let injectedParallelInsert = false;
    const racingDb = {
      ...db,
      prepare: (query: string) => db.prepare(query),
      batch: async <T = unknown>(statements: D1PreparedStatement[]) => {
        if (!injectedParallelInsert) {
          injectedParallelInsert = true;
          sqlite
            .prepare(
              `INSERT INTO proposals (
                id, project_id, version, token, content_json,
                pdf_filename, pdf_size_bytes, pdf_storage_key, created_at
              ) VALUES (?, ?, 2, ?, ?, NULL, NULL, NULL, ?)`
            )
            .run(
              crypto.randomUUID(),
              project.id,
              'parallel-winner-token',
              JSON.stringify(v2Content),
              new Date().toISOString()
            );
        }
        return db.batch<T>(statements);
      },
    } as unknown as D1Database;

    const httpConflict = await createProposalHandler(
      createPagesContext(
        new Request(
          `http://127.0.0.1:8788/api/admin/projects/${project.id}/proposals`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Cookie: cookieHeader,
            },
            body: JSON.stringify({ content: v2Content }),
          }
        ),
        { ...env, DB: racingDb },
        { id: project.id }
      )
    );
    expect(httpConflict.status).toBe(409);
    const conflictPayload = (await httpConflict.json()) as { error: string };
    expect(conflictPayload.error).toContain('en paralelo');
  });
});
