import { execFileSync } from 'node:child_process';
import zlib from 'node:zlib';
import { expect } from '@playwright/test';
import { jsPDF } from 'jspdf';

export const MAX_PDF_BYTES = 5 * 1024 * 1024;

export interface PdfTextItem {
  text: string;
  x: number;
  y: number;
  width?: number;
  fontSize: number;
}

export interface PdfPageInspection {
  pageNumber: number;
  width: number;
  height: number;
  text: string;
  items: PdfTextItem[];
}

export interface PdfInspectionResult {
  sizeBytes: number;
  headerValid: boolean;
  numPages: number;
  pages: PdfPageInspection[];
  fullText: string;
}

export interface ValidProposalPdfOptions {
  title: string;
  version: string;
  brand: string;
  headline?: string;
  bodyLines?: string[];
  minPages?: number;
}

export function generateValidProposalPdf(options: ValidProposalPdfOptions): Buffer {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'letter' });
  const pageWidth = 612;
  const pageHeight = 792;
  const margin = 40;
  const maxTextWidth = pageWidth - margin * 2;

  let y = 56;

  const ensureSpace = (needed: number): void => {
    if (y + needed > pageHeight - margin) {
      doc.addPage();
      y = 56;
    }
  };

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  const titleLines = doc.splitTextToSize(`${options.title} (${options.version})`, maxTextWidth) as string[];
  for (const line of titleLines) {
    ensureSpace(22);
    doc.text(line, margin, y);
    y += 22;
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  const subtitle = `Marca: ${options.brand} | Preparado por: Perquin De Leon`;
  const subtitleLines = doc.splitTextToSize(subtitle, maxTextWidth) as string[];
  for (const line of subtitleLines) {
    ensureSpace(18);
    doc.text(line, margin, y);
    y += 18;
  }

  if (options.headline) {
    ensureSpace(20);
    doc.setFont('helvetica', 'bold');
    const headlineLines = doc.splitTextToSize(options.headline, maxTextWidth) as string[];
    for (const line of headlineLines) {
      ensureSpace(16);
      doc.text(line, margin, y);
      y += 16;
    }
    doc.setFont('helvetica', 'normal');
  }

  y += 10;
  doc.setFontSize(10.5);
  const lines = options.bodyLines ?? [
    'Objetivo y enfoque: Atraer compradores calificados en Santo Domingo hacia WhatsApp.',
    'Esquema de miniweb: Portada, Presentacion, Oferta, Confianza, Preguntas frecuentes y Contacto.',
    'Plan de Reels: 4 piezas verticales en español de 40-55 segundos con llamado claro.',
    'Honorarios del piloto: USD $650 (separado del presupuesto declarado por la clienta).',
    'Exclusiones: Pauta publicitaria, dominio, alojamiento y rodaje presencial.',
    'Revisiones: Una ronda consolidada de cambios sobre la propuesta.',
  ];

  for (const paragraph of lines) {
    const wrapped = doc.splitTextToSize(paragraph, maxTextWidth) as string[];
    for (const line of wrapped) {
      ensureSpace(15);
      doc.text(line, margin, y);
      y += 15;
    }
    y += 6;
  }

  const targetPages = options.minPages ?? 1;
  while (doc.getNumberOfPages() < targetPages) {
    doc.addPage();
    doc.setFontSize(11);
    doc.text(
      `Anexo de produccion ${options.version} — Pagina ${doc.getNumberOfPages()} (${options.brand})`,
      margin,
      56,
    );
  }

  return Buffer.from(doc.output('arraybuffer'));
}

export function generateNearLimitPdf(targetBytes = 4_900_000): Buffer {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'letter' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text('Propuesta Piloto Perquin — Verificacion de tamano cercano a 5 MB', 40, 60);

  const internal = doc.internal as unknown as { out: (line: string) => void };
  const chunk = `% ${'P'.repeat(400)}`;
  const targetPaddingLines = Math.max(100, Math.floor((targetBytes - 4000) / (chunk.length + 1)));
  for (let i = 0; i < targetPaddingLines; i += 1) {
    internal.out(chunk);
  }

  const buf = Buffer.from(doc.output('arraybuffer'));
  if (buf.length > MAX_PDF_BYTES) {
    throw new Error(`Near-limit PDF unexpectedly exceeded 5MB: ${buf.length} bytes`);
  }
  return buf;
}

export function generateOversizedPdf(minBytes = MAX_PDF_BYTES + 8192): Buffer {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'letter' });
  doc.text('Oversized PDF payload exceeding 5 MB limit', 40, 60);
  const internal = doc.internal as unknown as { out: (line: string) => void };
  const chunk = `% ${'O'.repeat(400)}`;
  const lines = Math.ceil((minBytes - 2000) / (chunk.length + 1));
  for (let i = 0; i < lines; i += 1) {
    internal.out(chunk);
  }
  const buf = Buffer.from(doc.output('arraybuffer'));
  if (buf.length <= MAX_PDF_BYTES) {
    return Buffer.concat([buf, Buffer.alloc(minBytes - buf.length, 0x20)]);
  }
  return buf;
}

export function generateFakeNonPdf(): Buffer {
  return Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    0x49, 0x48, 0x44, 0x52, 0x4e, 0x4f, 0x54, 0x5f, 0x50, 0x44, 0x46,
  ]);
}

const PYTHON_PDF_INSPECT_SCRIPT = `
import io
import json
import logging
import math
import sys
import pypdf
from pypdf._text_extraction import Font, get_text_operands, mult

logging.getLogger("pypdf").setLevel(logging.ERROR)
raw = sys.stdin.buffer.read()
reader = pypdf.PdfReader(io.BytesIO(raw))

pages = []
for idx, page in enumerate(reader.pages):
    width = float(page.mediabox.width)
    height = float(page.mediabox.height)
    resources = page.get_inherited("/Resources") or {}
    fonts = {}
    if "/Font" in resources:
        font_dict = resources["/Font"].get_object()
        for fk in font_dict:
            try:
                font_obj = font_dict[fk].get_object()
                fonts[str(fk)] = Font.from_font_resource(font_obj)
            except Exception:
                pass

    state = {"font": None, "size": 12.0, "tl": 0.0}
    stack = []
    items = []

    def emit_text_op(raw_ops, cm, tm):
        f = state["font"]
        if f is not None:
            t, _ = get_text_operands(raw_ops, cm, tm, f, (0, 90, 180, 270))
            w_em = f.get_text_width(t)
        else:
            op0 = raw_ops[0]
            t = op0.decode("latin1", "replace") if isinstance(op0, bytes) else str(op0)
            w_em = len(t) * 550.0
        if not t or not t.strip():
            return
        m = mult(tm, cm)
        x = float(m[4])
        y = float(m[5])
        scale_x = math.hypot(m[0], m[1]) or 1.0
        scale_y = math.hypot(m[2], m[3]) or 1.0
        fs = float(state["size"]) * scale_y
        w_pt = (w_em / 1000.0) * float(state["size"]) * scale_x
        items.append({
            "text": t,
            "x": x,
            "y": y,
            "width": w_pt,
            "fontSize": fs,
        })

    def visitor_before(op, ops, cm, tm):
        if op == b"q":
            stack.append((state["font"], state["size"], state["tl"]))
        elif op == b"Q":
            if stack:
                state["font"], state["size"], state["tl"] = stack.pop()
        elif op == b"Tf" and len(ops) >= 2:
            state["font"] = fonts.get(str(ops[0]))
            try:
                state["size"] = float(ops[1])
            except Exception:
                pass
        elif op == b"TL" and ops:
            try:
                state["tl"] = float(ops[0])
            except Exception:
                pass
        elif op == b"TD" and len(ops) >= 2:
            try:
                state["tl"] = -float(ops[1])
            except Exception:
                pass
        elif op == b"Tj" and ops:
            emit_text_op(ops, cm, tm)
        elif op == b"'" and ops:
            shifted_tm = list(tm)
            shifted_tm[4] -= state["tl"] * shifted_tm[2]
            shifted_tm[5] -= state["tl"] * shifted_tm[3]
            emit_text_op(ops, cm, shifted_tm)
        elif op == b'"' and len(ops) >= 3:
            shifted_tm = list(tm)
            shifted_tm[4] -= state["tl"] * shifted_tm[2]
            shifted_tm[5] -= state["tl"] * shifted_tm[3]
            emit_text_op(ops[2:], cm, shifted_tm)
        elif op == b"TJ" and ops:
            arr = ops[0] if isinstance(ops[0], (list, tuple)) else ops
            f = state["font"]
            parts = []
            raw_w_em = 0.0
            kern_em = 0.0
            for el in arr:
                if isinstance(el, (str, bytes)):
                    if f is not None:
                        s, _ = get_text_operands([el], cm, tm, f, (0, 90, 180, 270))
                        raw_w_em += f.get_text_width(s)
                    else:
                        s = el.decode("latin1", "replace") if isinstance(el, bytes) else str(el)
                        raw_w_em += len(s) * 550.0
                    parts.append(s)
                else:
                    try:
                        val = float(el)
                        kern_em += val
                        if f is not None and abs(val) >= (f.space_width or 250) * 0.5:
                            if parts and not parts[-1].endswith(" "):
                                parts.append(" ")
                    except Exception:
                        pass
            t = "".join(parts)
            if t and t.strip():
                m = mult(tm, cm)
                x = float(m[4])
                y = float(m[5])
                scale_x = math.hypot(m[0], m[1]) or 1.0
                scale_y = math.hypot(m[2], m[3]) or 1.0
                fs = float(state["size"]) * scale_y
                w_em = max(0.0, raw_w_em - kern_em)
                w_pt = (w_em / 1000.0) * float(state["size"]) * scale_x
                items.append({
                    "text": t,
                    "x": x,
                    "y": y,
                    "width": w_pt,
                    "fontSize": fs,
                })

    extracted = page.extract_text(visitor_operand_before=visitor_before) or ""
    pages.append({
        "pageNumber": idx + 1,
        "width": width,
        "height": height,
        "text": extracted,
        "items": items,
    })

print(json.dumps({"numPages": len(reader.pages), "pages": pages}, ensure_ascii=False))
`;

function decodePdfLiteral(raw: string): string {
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
      out += String.fromCharCode(Number.parseInt(oct, 8));
      i += oct.length - 1;
    } else {
      out += esc;
    }
  }
  return out;
}

function decodePdfHex(hex: string): string {
  const clean = hex.replace(/\s+/g, '');
  if (clean.startsWith('FEFF') || clean.startsWith('feff')) {
    const bytes = Buffer.from(clean.slice(4), 'hex');
    let text = '';
    for (let i = 0; i + 1 < bytes.length; i += 2) {
      text += String.fromCharCode((bytes[i] << 8) | bytes[i + 1]);
    }
    return text;
  }
  return Buffer.from(clean, 'hex').toString('latin1');
}

function inspectPdfPureNodeFallback(buffer: Buffer): Omit<PdfInspectionResult, 'sizeBytes' | 'headerValid'> {
  const latin1 = buffer.toString('latin1');
  const objects = new Map<number, string>();
  const objRegex = /(\d+)\s+\d+\s+obj\b([\s\S]*?)endobj/g;
  let objMatch: RegExpExecArray | null = null;
  while ((objMatch = objRegex.exec(latin1)) !== null) {
    objects.set(Number(objMatch[1]), objMatch[2]);
  }

  const pageEntries: Array<{ mediaBox: [number, number]; contents: number[] }> = [];
  for (const [, body] of objects) {
    if (!/\/Type\s*\/Page\b/.test(body) || /\/Type\s*\/Pages\b/.test(body)) {
      continue;
    }
    const mbMatch = body.match(/\/MediaBox\s*\[\s*([\d.-]+)\s+([\d.-]+)\s+([\d.-]+)\s+([\d.-]+)\s*\]/);
    const width = mbMatch ? Number(mbMatch[3]) - Number(mbMatch[1]) : 612;
    const height = mbMatch ? Number(mbMatch[4]) - Number(mbMatch[2]) : 792;
    const contents: number[] = [];
    const singleRef = body.match(/\/Contents\s+(\d+)\s+\d+\s+R/);
    const arrayRef = body.match(/\/Contents\s*\[([\s\S]*?)\]/);
    if (singleRef) {
      contents.push(Number(singleRef[1]));
    } else if (arrayRef) {
      const refs = arrayRef[1].matchAll(/(\d+)\s+\d+\s+R/g);
      for (const r of refs) {
        contents.push(Number(r[1]));
      }
    }
    pageEntries.push({ mediaBox: [width, height], contents });
  }

  const pages: PdfPageInspection[] = pageEntries.map((entry, idx) => {
    const items: PdfTextItem[] = [];
    const chunks: string[] = [];

    for (const objId of entry.contents) {
      const objBody = objects.get(objId);
      if (!objBody) continue;
      const streamMatch = objBody.match(/stream\r?\n([\s\S]*?)\r?\nendstream/);
      if (!streamMatch) continue;
      let streamText = streamMatch[1];
      if (/\/FlateDecode/.test(objBody)) {
        try {
          const inflated = zlib.inflateSync(Buffer.from(streamMatch[1], 'latin1'));
          streamText = inflated.toString('latin1');
        } catch {
          // Leave raw if decompression fails
        }
      }

      let curX = 0;
      let curY = 0;
      let curFontSize = 10;
      const lines = streamText.split(/\r?\n/);
      for (const line of lines) {
        const tfMatch = line.match(/\/\S+\s+([\d.-]+)\s+Tf\b/);
        if (tfMatch) {
          curFontSize = Number(tfMatch[1]) || 10;
        }
        const tmMatch = line.match(
          /([\d.-]+)\s+([\d.-]+)\s+([\d.-]+)\s+([\d.-]+)\s+([\d.-]+)\s+([\d.-]+)\s+Tm\b/,
        );
        if (tmMatch) {
          curX = Number(tmMatch[5]);
          curY = Number(tmMatch[6]);
        }
        const tdMatch = line.match(/([\d.-]+)\s+([\d.-]+)\s+T[dD]\b/);
        if (tdMatch) {
          curX += Number(tdMatch[1]);
          curY += Number(tdMatch[2]);
        }
        const tjLit = line.match(/\(([^)]*(?:\\.[^)]*)*)\)\s*Tj/);
        if (tjLit) {
          const decoded = decodePdfLiteral(tjLit[1]);
          if (decoded.trim()) {
            items.push({
              text: decoded,
              x: curX,
              y: curY,
              width: decoded.length * curFontSize * 0.55,
              fontSize: curFontSize,
            });
            chunks.push(decoded);
          }
        }
        const tjHex = line.match(/<([0-9A-Fa-f\s]+)>\s*Tj/);
        if (tjHex) {
          const decoded = decodePdfHex(tjHex[1]);
          if (decoded.trim()) {
            items.push({
              text: decoded,
              x: curX,
              y: curY,
              width: decoded.length * curFontSize * 0.55,
              fontSize: curFontSize,
            });
            chunks.push(decoded);
          }
        }
      }
    }

    return {
      pageNumber: idx + 1,
      width: entry.mediaBox[0],
      height: entry.mediaBox[1],
      text: chunks.join(' '),
      items,
    };
  });

  return {
    numPages: pages.length,
    pages,
    fullText: pages.map((p) => p.text).join('\n'),
  };
}

export function inspectPdfBuffer(buffer: Buffer): PdfInspectionResult {
  const headerValid = buffer.subarray(0, 5).toString('ascii') === '%PDF-';
  const sizeBytes = buffer.length;

  if (!headerValid) {
    return {
      sizeBytes,
      headerValid,
      numPages: 0,
      pages: [],
      fullText: '',
    };
  }

  try {
    const stdout = execFileSync('python', ['-c', PYTHON_PDF_INSPECT_SCRIPT], {
      input: buffer,
      maxBuffer: 25 * 1024 * 1024,
      encoding: 'utf8',
    });
    const parsed = JSON.parse(stdout) as { numPages: number; pages: PdfPageInspection[] };
    const fullText = parsed.pages.map((p) => p.text).join('\n');
    return {
      sizeBytes,
      headerValid,
      numPages: parsed.numPages,
      pages: parsed.pages,
      fullText,
    };
  } catch (err) {
    const errObj = err as { code?: string; stderr?: string | Buffer; message?: string };
    const stderr =
      typeof errObj.stderr === 'string'
        ? errObj.stderr
        : Buffer.isBuffer(errObj.stderr)
          ? errObj.stderr.toString('utf8')
          : '';
    const isUnavailable =
      errObj.code === 'ENOENT' ||
      /No module named ['"]pypdf['"]/i.test(stderr) ||
      /not recognized as an internal or external command/i.test(stderr);
    if (!isUnavailable) {
      throw new Error(
        `pypdf inspection failed on valid %PDF- buffer: ${stderr || errObj.message || String(err)}`,
      );
    }
    const fallback = inspectPdfPureNodeFallback(buffer);
    return {
      sizeBytes,
      headerValid,
      ...fallback,
    };
  }
}

function resolveItemWidth(item: PdfTextItem): number {
  if (typeof item.width === 'number' && Number.isFinite(item.width)) {
    return item.width;
  }
  return item.text.length * Math.max(item.fontSize, 8) * 0.55;
}

export function assertPdfPageByPageIntegrity(
  buffer: Buffer,
  options: {
    minPages?: number;
    expectedSubstrings?: string[];
  } = {},
): PdfInspectionResult {
  expect(buffer.length).toBeGreaterThan(0);
  expect(buffer.length).toBeLessThanOrEqual(MAX_PDF_BYTES);

  const inspection = inspectPdfBuffer(buffer);
  expect(inspection.headerValid).toBe(true);
  expect(inspection.numPages).toBeGreaterThanOrEqual(options.minPages ?? 1);
  expect(inspection.pages.length).toBe(inspection.numPages);

  for (const page of inspection.pages) {
    const normalized = page.text.replace(/\s+/g, ' ').trim();
    expect(normalized.length, `Page ${page.pageNumber} must not be blank`).toBeGreaterThan(0);
    expect(normalized.includes('\uFFFD'), `Page ${page.pageNumber} has replacement glyph`).toBe(false);

    const nonEmptyItems = page.items.filter((item) => item.text.trim().length > 0);
    for (const item of nonEmptyItems) {
      const itemWidth = resolveItemWidth(item);
      expect(item.x, `Page ${page.pageNumber} text x out of left bound`).toBeGreaterThanOrEqual(-0.5);
      expect(
        item.x,
        `Page ${page.pageNumber} text "${item.text}" clipped past right bound`,
      ).toBeLessThanOrEqual(page.width - 5);
      expect(
        item.x + itemWidth,
        `Page ${page.pageNumber} text "${item.text}" overflows right margin (${(item.x + itemWidth).toFixed(1)} > ${(page.width - 5).toFixed(1)})`,
      ).toBeLessThanOrEqual(page.width - 5);
      expect(item.y, `Page ${page.pageNumber} text y below bottom bound`).toBeGreaterThanOrEqual(-0.5);
      expect(
        item.y,
        `Page ${page.pageNumber} text y above top bound`,
      ).toBeLessThanOrEqual(page.height + 0.5);
    }

    for (let i = 0; i < nonEmptyItems.length; i += 1) {
      const a = nonEmptyItems[i];
      const aWidth = resolveItemWidth(a);
      const aFontSize = Math.max(a.fontSize, 6);
      for (let j = i + 1; j < nonEmptyItems.length; j += 1) {
        const b = nonEmptyItems[j];
        const bWidth = resolveItemWidth(b);
        const bFontSize = Math.max(b.fontSize, 6);
        const minYGap = Math.min(aFontSize, bFontSize) * 0.6;
        if (Math.abs(a.y - b.y) < minYGap) {
          const overlapsHorizontally =
            a.x < b.x + bWidth - 0.5 && b.x < a.x + aWidth - 0.5;
          expect(
            overlapsHorizontally,
            `Page ${page.pageNumber} overlapping text: "${a.text}" (${a.x.toFixed(1)}, ${a.y.toFixed(1)}) overlaps "${b.text}" (${b.x.toFixed(1)}, ${b.y.toFixed(1)})`,
          ).toBe(false);
        }
      }
    }
  }

  const normalizedFull = inspection.fullText
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .toLowerCase();
  for (const snippet of options.expectedSubstrings ?? []) {
    const normalizedSnippet = snippet
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, ' ')
      .toLowerCase();
    expect(normalizedFull, `Expected "${snippet}" in PDF text`).toContain(normalizedSnippet);
  }

  return inspection;
}
