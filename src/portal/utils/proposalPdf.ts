import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { ProjectStatus, ProposalStructuredContent } from '../types';
import {
  PROJECT_STATUS_LABELS,
  formatPortalDate,
  hexToRgb,
  uint8ArrayToBase64,
  validatePdfBytes,
} from './proposalSchema';

export interface ProposalPdfInput {
  content: ProposalStructuredContent;
  requestCode: string;
  marca: string;
  clientName?: string;
  version?: number;
  status?: ProjectStatus;
  createdAt?: string;
  statedProjectBudget?: string;
}

const NAVY_COLOR: [number, number, number] = [16, 44, 70]; // #102C46
const GREEN_COLOR: [number, number, number] = [43, 122, 85]; // #2B7A55
const LIGHT_GREEN_COLOR: [number, number, number] = [199, 231, 164]; // #C7E7A4
const GOLD_COLOR: [number, number, number] = [213, 173, 87]; // #D5AD57
const SLATE_DARK: [number, number, number] = [30, 41, 59];
const SLATE_MUTED: [number, number, number] = [100, 116, 139];
const MARGIN = 40;
const HEADER_HEIGHT = 38;
const CONTENT_TOP_Y = MARGIN + HEADER_HEIGHT + 20; // 98 pt
const BOTTOM_MARGIN = 64; // >= 60 pt above bottom edge; pageBottomY = 728 pt

/**
 * Normalizes characters outside jsPDF Helvetica WinAnsi encoding so pasted
 * ChatGPT text (arrows, emojis, math signs) never produces garbled glyphs.
 */
export function sanitizePdfText(raw: string): string {
  const normalized = raw
    .replace(/\r\n/g, '\n')
    .replace(/\t/g, '  ')
    .replace(/[\u2192\u2794\u21D2]/g, '->')
    .replace(/[\u2190\u21D0]/g, '<-')
    .replace(/\u2265/g, '>=')
    .replace(/\u2264/g, '<=')
    .replace(/[\u2713\u2714]/g, '[OK]')
    .replace(/[\u2026]/g, '...')
    .replace(/([0-9])\u20AC/g, '$1 EUR')
    .replace(/\u20AC([0-9])/g, 'EUR $1')
    .replace(/\u20AC/g, 'EUR');

  let out = '';
  for (const ch of normalized) {
    const code = ch.codePointAt(0) ?? 0;
    if (
      code === 10 ||
      (code >= 0x20 && code <= 0x7e) ||
      (code >= 0xa0 && code <= 0xff) ||
      code === 0x2013 ||
      code === 0x2014 ||
      code === 0x2018 ||
      code === 0x2019 ||
      code === 0x201c ||
      code === 0x201d ||
      code === 0x2022
    ) {
      out += ch;
    }
  }
  return out;
}

export function truncatePdfTextToWidth(
  doc: jsPDF,
  text: string,
  maxWidthPt: number
): string {
  const trimmed = text.trim();
  if (!trimmed || doc.getTextWidth(trimmed) <= maxWidthPt) {
    return trimmed;
  }
  const ellipsis = '...';
  let lo = 0;
  let hi = trimmed.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    const candidate = `${trimmed.slice(0, mid).trimEnd()}${ellipsis}`;
    if (doc.getTextWidth(candidate) <= maxWidthPt) {
      lo = mid;
    } else {
      hi = mid - 1;
    }
  }
  if (lo <= 0) {
    return doc.getTextWidth(ellipsis) <= maxWidthPt ? ellipsis : '';
  }
  return `${trimmed.slice(0, lo).trimEnd()}${ellipsis}`;
}

export function generateProposalPdfDoc(input: ProposalPdfInput): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'letter', // 612 x 792 pt
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const contentWidth = pageWidth - MARGIN * 2; // 532 pt
  const pageBottomY = pageHeight - BOTTOM_MARGIN; // 728 pt

  let currentY = CONTENT_TOP_Y;

  const ensureSpace = (requiredHeight: number) => {
    if (currentY + requiredHeight > pageBottomY) {
      doc.addPage();
      currentY = CONTENT_TOP_Y;
    }
  };

  /**
   * Draws each line via a single-string doc.text(line, x, y) call so jsPDF
   * never emits PDF `T*` operators (which misposition text in pypdf).
   */
  const drawLinesIndividually = (
    lines: string[],
    x: number,
    startY: number,
    lineHeight: number
  ) => {
    for (let i = 0; i < lines.length; i += 1) {
      const cleanLine = lines[i].replace(/[\r\n]+/g, ' ');
      if (cleanLine.length > 0) {
        doc.text(cleanLine, x, startY + i * lineHeight);
      }
    }
  };

  type AutoTableOptions = Parameters<typeof autoTable>[1];
  const capturedCellLines = new WeakMap<object, string[]>();

  const runAutoTable = (options: AutoTableOptions) => {
    ensureSpace(68);
    const userWillDrawCell = options.willDrawCell;
    const userDidDrawCell = options.didDrawCell;

    autoTable(doc, {
      ...options,
      startY: currentY,
      margin: {
        top: CONTENT_TOP_Y,
        bottom: BOTTOM_MARGIN,
        left: MARGIN,
        right: MARGIN,
      },
      willDrawCell: (data) => {
        if (userWillDrawCell) {
          const result = userWillDrawCell(data);
          if (result === false) {
            return false;
          }
        }
        if (Array.isArray(data.cell.text) && data.cell.text.length > 0) {
          capturedCellLines.set(data.cell, [...data.cell.text]);
          data.cell.text = [];
        }
      },
      didDrawCell: (data) => {
        const lines = capturedCellLines.get(data.cell);
        if (lines && lines.length > 0) {
          const styles = data.cell.styles;
          const font = styles.font || 'helvetica';
          const fontStyle = styles.fontStyle || 'normal';
          const fontSize = styles.fontSize || 10;

          doc.setFont(font, fontStyle);
          doc.setFontSize(fontSize);

          const textColor = styles.textColor;
          if (Array.isArray(textColor)) {
            doc.setTextColor(textColor[0], textColor[1], textColor[2]);
          } else if (typeof textColor === 'number') {
            doc.setTextColor(textColor);
          } else if (typeof textColor === 'string') {
            doc.setTextColor(textColor);
          }

          const physicalLineHeight = 1.15;
          const lineHeightFactor = doc.getLineHeightFactor
            ? doc.getLineHeightFactor()
            : physicalLineHeight;
          const lineHeight = fontSize * lineHeightFactor;
          const pos = data.cell.getTextPos();

          let y = pos.y + fontSize * (2 - physicalLineHeight);
          if (styles.valign === 'middle') {
            y -= (lines.length / 2) * lineHeight;
          } else if (styles.valign === 'bottom') {
            y -= lines.length * lineHeight;
          }

          const alignFactor =
            styles.halign === 'right'
              ? fontSize
              : styles.halign === 'center'
                ? fontSize * 0.5
                : 0;

          for (const rawLine of lines) {
            const line = rawLine.replace(/[\r\n]+/g, ' ');
            if (line.length > 0) {
              const x =
                alignFactor > 0
                  ? pos.x - doc.getStringUnitWidth(line) * alignFactor
                  : pos.x;
              doc.text(line, x, y);
            }
            y += lineHeight;
          }
          capturedCellLines.delete(data.cell);
        }
        if (userDidDrawCell) {
          userDidDrawCell(data);
        }
      },
    });
  };

  const drawSectionHeading = (title: string, minFollowingHeight = 64) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    const titleLines = doc.splitTextToSize(
      sanitizePdfText(title),
      contentWidth - 16
    ) as string[];
    const lineHeight = 16;
    const headingBlockHeight = Math.max(26, titleLines.length * lineHeight + 10);

    ensureSpace(headingBlockHeight + minFollowingHeight);

    doc.setFillColor(GREEN_COLOR[0], GREEN_COLOR[1], GREEN_COLOR[2]);
    doc.rect(MARGIN, currentY, 4, headingBlockHeight - 8, 'F');

    doc.setTextColor(NAVY_COLOR[0], NAVY_COLOR[1], NAVY_COLOR[2]);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    drawLinesIndividually(titleLines, MARGIN + 12, currentY + 13, lineHeight);
    currentY += headingBlockHeight;
  };

  const drawPaginatedTextBox = (
    heading: string,
    rawBody: string,
    fillRgb: [number, number, number],
    borderRgb: [number, number, number]
  ) => {
    const innerWidth = contentWidth - 28;
    const lineHeight = 12;
    const headingFontSize = 9.5;
    const headingLineHeight = 12.5;
    const bottomPadding = 14;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    const splitBody = doc.splitTextToSize(
      sanitizePdfText(rawBody),
      innerWidth
    ) as string[];
    const allLines = splitBody.length > 0 ? splitBody : ['—'];

    let offset = 0;
    let chunkIndex = 0;

    while (offset < allLines.length) {
      const chunkTitle =
        chunkIndex === 0 ? heading : `${heading} (continuación)`;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(headingFontSize);
      const headingLines = doc.splitTextToSize(
        sanitizePdfText(chunkTitle),
        innerWidth
      ) as string[];
      const firstBodyBaselineOffset =
        17 + headingLines.length * headingLineHeight + 2;

      const remainingLines = allLines.length - offset;
      const minLines = Math.min(2, remainingLines);
      const minBoxHeight =
        firstBodyBaselineOffset + (minLines - 1) * lineHeight + bottomPadding;

      ensureSpace(minBoxHeight);

      let availableHeight = pageBottomY - currentY;
      let maxLinesHere =
        Math.floor(
          (availableHeight - firstBodyBaselineOffset - bottomPadding) /
            lineHeight
        ) + 1;
      if (maxLinesHere < 1) {
        doc.addPage();
        currentY = CONTENT_TOP_Y;
        availableHeight = pageBottomY - currentY;
        maxLinesHere = Math.max(
          1,
          Math.floor(
            (availableHeight - firstBodyBaselineOffset - bottomPadding) /
              lineHeight
          ) + 1
        );
      }

      const chunkLines = allLines.slice(offset, offset + maxLinesHere);
      const boxHeight =
        firstBodyBaselineOffset +
        (chunkLines.length - 1) * lineHeight +
        bottomPadding;

      doc.setFillColor(fillRgb[0], fillRgb[1], fillRgb[2]);
      doc.setDrawColor(borderRgb[0], borderRgb[1], borderRgb[2]);
      doc.roundedRect(MARGIN, currentY, contentWidth, boxHeight, 4, 4, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(headingFontSize);
      doc.setTextColor(NAVY_COLOR[0], NAVY_COLOR[1], NAVY_COLOR[2]);
      drawLinesIndividually(
        headingLines,
        MARGIN + 14,
        currentY + 17,
        headingLineHeight
      );

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(SLATE_DARK[0], SLATE_DARK[1], SLATE_DARK[2]);
      drawLinesIndividually(
        chunkLines,
        MARGIN + 14,
        currentY + firstBodyBaselineOffset,
        lineHeight
      );

      currentY += boxHeight + 12;
      offset += chunkLines.length;
      chunkIndex += 1;

      if (offset < allLines.length) {
        doc.addPage();
        currentY = CONTENT_TOP_Y;
      }
    }
  };

  const drawPaginatedBulletList = (
    subTitle: string,
    items: string[],
    accentRgb: [number, number, number],
    emptyFallback?: string
  ) => {
    const bulletFontSize = 8.5;
    const lineHeight = 11.5;
    const bulletGap = 4;
    const subHeaderHeight = 20;
    const subHeaderSpacing = 12;
    const xBullet = MARGIN + 10;
    const xText = MARGIN + 22;
    const wrapWidth = contentWidth - 30;

    const effectiveItems =
      items.length > 0 ? items : [emptyFallback ?? 'Sin elementos registrados.'];

    const drawSubHeader = (isContinuation: boolean) => {
      const headerText = isContinuation
        ? `${subTitle} (continuación)`
        : subTitle;
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(MARGIN, currentY, contentWidth, subHeaderHeight, 3, 3, 'FD');
      doc.setFillColor(accentRgb[0], accentRgb[1], accentRgb[2]);
      doc.rect(MARGIN, currentY, 3.5, subHeaderHeight, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(NAVY_COLOR[0], NAVY_COLOR[1], NAVY_COLOR[2]);
      doc.text(
        sanitizePdfText(headerText).replace(/[\r\n]+/g, ' '),
        MARGIN + 10,
        currentY + 13.5
      );
      currentY += subHeaderHeight + subHeaderSpacing;
    };

    ensureSpace(subHeaderHeight + subHeaderSpacing + lineHeight * 2 + bulletGap);
    drawSubHeader(false);

    for (const item of effectiveItems) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(bulletFontSize);
      const wrappedLines = doc.splitTextToSize(
        sanitizePdfText(item),
        wrapWidth
      ) as string[];
      const lines = wrappedLines.length > 0 ? wrappedLines : ['—'];

      const minKeepLines = Math.min(2, lines.length);
      if (currentY + minKeepLines * lineHeight > pageBottomY) {
        doc.addPage();
        currentY = CONTENT_TOP_Y;
        drawSubHeader(true);
      }

      let lineIdx = 0;
      while (lineIdx < lines.length) {
        if (currentY + lineHeight > pageBottomY) {
          doc.addPage();
          currentY = CONTENT_TOP_Y;
          drawSubHeader(true);
        }
        const maxLinesOnPage = Math.max(
          1,
          Math.floor((pageBottomY - currentY) / lineHeight)
        );
        const chunk = lines.slice(lineIdx, lineIdx + maxLinesOnPage);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(bulletFontSize);
        doc.setTextColor(SLATE_DARK[0], SLATE_DARK[1], SLATE_DARK[2]);
        if (lineIdx === 0) {
          doc.text('-', xBullet, currentY);
        }
        drawLinesIndividually(chunk, xText, currentY, lineHeight);
        currentY += chunk.length * lineHeight;
        lineIdx += chunk.length;
      }
      currentY += bulletGap;
    }
    currentY += 8;
  };

  const getLastTableFinalY = () =>
    (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable
      .finalY;

  const { content } = input;
  const versionLabel = input.version ? `v${input.version}` : 'Borrador';
  const statusLabel = input.status
    ? PROJECT_STATUS_LABELS[input.status]
    : 'Borrador';
  const dateLabel = formatPortalDate(input.createdAt);
  const cleanRequestCode = sanitizePdfText(input.requestCode).replace(
    /[\r\n]+/g,
    ' '
  );
  const cleanMarca = sanitizePdfText(input.marca).replace(/[\r\n]+/g, ' ');

  // --- COVER TITLE & METADATA ---
  doc.setTextColor(NAVY_COLOR[0], NAVY_COLOR[1], NAVY_COLOR[2]);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  const titleLines = doc.splitTextToSize(
    sanitizePdfText(content.title),
    contentWidth
  ) as string[];
  currentY += 6;
  let titleOffset = 0;
  while (titleOffset < titleLines.length) {
    ensureSpace(22);
    const maxTitleLines = Math.max(1, Math.floor((pageBottomY - currentY) / 22));
    const titleChunk = titleLines.slice(titleOffset, titleOffset + maxTitleLines);
    drawLinesIndividually(titleChunk, MARGIN, currentY, 22);
    currentY += titleChunk.length * 22;
    titleOffset += titleChunk.length;
    if (titleOffset < titleLines.length) {
      doc.addPage();
      currentY = CONTENT_TOP_Y;
    }
  }
  currentY += 4;

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(10.5);
  doc.setTextColor(GREEN_COLOR[0], GREEN_COLOR[1], GREEN_COLOR[2]);
  const headlineLines = doc.splitTextToSize(
    sanitizePdfText(`"${content.headline}"`),
    contentWidth
  ) as string[];
  let headlineOffset = 0;
  while (headlineOffset < headlineLines.length) {
    ensureSpace(14);
    const maxHeadlineLines = Math.max(
      1,
      Math.floor((pageBottomY - currentY) / 14)
    );
    const headlineChunk = headlineLines.slice(
      headlineOffset,
      headlineOffset + maxHeadlineLines
    );
    drawLinesIndividually(headlineChunk, MARGIN, currentY, 14);
    currentY += headlineChunk.length * 14;
    headlineOffset += headlineChunk.length;
    if (headlineOffset < headlineLines.length) {
      doc.addPage();
      currentY = CONTENT_TOP_Y;
    }
  }
  currentY += 8;

  // Metadata Box
  ensureSpace(64);
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(MARGIN, currentY, contentWidth, 54, 4, 4, 'FD');

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(SLATE_MUTED[0], SLATE_MUTED[1], SLATE_MUTED[2]);
  doc.text('Proyecto / Marca:', MARGIN + 12, currentY + 19);
  doc.text('Solicitud / Versión:', MARGIN + 12, currentY + 38);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(SLATE_DARK[0], SLATE_DARK[1], SLATE_DARK[2]);
  const fittedHeaderMarca = truncatePdfTextToWidth(doc, cleanMarca, 185);
  doc.text(fittedHeaderMarca, MARGIN + 105, currentY + 19);
  doc.text(
    `${cleanRequestCode}  |  ${versionLabel}`,
    MARGIN + 105,
    currentY + 38
  );

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(SLATE_MUTED[0], SLATE_MUTED[1], SLATE_MUTED[2]);
  doc.text('Fecha:', MARGIN + 300, currentY + 19);
  doc.text('Estado:', MARGIN + 300, currentY + 38);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(SLATE_DARK[0], SLATE_DARK[1], SLATE_DARK[2]);
  doc.text(
    sanitizePdfText(dateLabel).replace(/[\r\n]+/g, ' '),
    MARGIN + 345,
    currentY + 19
  );
  doc.text(
    sanitizePdfText(statusLabel).replace(/[\r\n]+/g, ' '),
    MARGIN + 345,
    currentY + 38
  );

  currentY += 70;

  // --- 1. OBJETIVO Y ENFOQUE ---
  drawSectionHeading('1. Objetivo, Público y Posicionamiento', 64);
  drawPaginatedTextBox(
    'Resumen ejecutivo',
    content.summary,
    [241, 249, 236],
    LIGHT_GREEN_COLOR
  );

  runAutoTable({
    theme: 'grid',
    rowPageBreak: 'avoid',
    bodyStyles: { textColor: SLATE_DARK, fontSize: 8.5, cellPadding: 6 },
    columnStyles: {
      0: { cellWidth: 135, fontStyle: 'bold', fillColor: [248, 250, 252] },
      1: { cellWidth: contentWidth - 135 },
    },
    body: [
      ['Público prioritario', sanitizePdfText(content.audience)],
      ['Posicionamiento', sanitizePdfText(content.positioning)],
      ['Mensaje central', sanitizePdfText(content.headline)],
    ],
  });
  currentY = getLastTableFinalY() + 20;

  // --- 2. DIRECCIÓN VISUAL (3 COLORES) ---
  const swatchGap = 12;
  const swatchWidth = (contentWidth - swatchGap * 2) / 3;
  const swatchLineHeight = 9.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  const allColorLabelLines = content.colors.map(
    (colorLabel) =>
      doc.splitTextToSize(
        sanitizePdfText(colorLabel),
        swatchWidth - 50
      ) as string[]
  );
  const maxColorLines = Math.max(
    1,
    ...allColorLabelLines.map((lines) => lines.length)
  );
  const swatchHeight = Math.max(
    56,
    31 + maxColorLines * swatchLineHeight + 8
  );

  drawSectionHeading(
    '2. Dirección Visual (Paleta de 3 Colores)',
    swatchHeight + 16
  );

  content.colors.forEach((colorLabel, idx) => {
    const x = MARGIN + idx * (swatchWidth + swatchGap);
    const rgb = hexToRgb(colorLabel) ?? NAVY_COLOR;
    const labelLines = allColorLabelLines[idx] ?? [];

    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(x, currentY, swatchWidth, swatchHeight, 4, 4, 'FD');

    doc.setFillColor(rgb[0], rgb[1], rgb[2]);
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(x + 10, currentY + 10, 24, 24, 3, 3, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(NAVY_COLOR[0], NAVY_COLOR[1], NAVY_COLOR[2]);
    doc.text(`Color ${idx + 1}`, x + 42, currentY + 19);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(SLATE_DARK[0], SLATE_DARK[1], SLATE_DARK[2]);
    drawLinesIndividually(labelLines, x + 42, currentY + 31, swatchLineHeight);
  });
  currentY += swatchHeight + 16;

  // --- 3. FICHA DIAGNÓSTICA (HECHOS VS PENDIENTES) ---
  drawSectionHeading(
    '3. Ficha Diagnóstica: Hechos Confirmados y Pendientes',
    64
  );
  drawPaginatedBulletList(
    'Hechos confirmados',
    content.sections.facts,
    GREEN_COLOR
  );
  drawPaginatedBulletList(
    'Pendientes por confirmar',
    content.sections.pending,
    GOLD_COLOR,
    'Sin pendientes críticos registrados.'
  );
  currentY += 8;

  // --- 4. MINIWEB PROPUESTA ---
  drawSectionHeading('4. Esquema de Miniweb Propuesta', 68);
  runAutoTable({
    theme: 'striped',
    rowPageBreak: 'avoid',
    head: [['Sección', 'Propósito', 'Notas']],
    headStyles: { fillColor: NAVY_COLOR, textColor: 255, fontStyle: 'bold', fontSize: 8.5 },
    bodyStyles: { textColor: SLATE_DARK, fontSize: 8, cellPadding: 5 },
    columnStyles: {
      0: { cellWidth: 125, fontStyle: 'bold' },
      1: { cellWidth: 255 },
      2: { cellWidth: contentWidth - 380 },
    },
    body: content.sections.pageOutline.map((item) => [
      sanitizePdfText(item.section),
      sanitizePdfText(item.purpose),
      sanitizePdfText(item.notes || '—'),
    ]),
  });
  currentY = getLastTableFinalY() + 20;

  // --- 5. PLAN DE CONTENIDO Y MUESTRA ---
  drawSectionHeading('5. Plan de Reels y Muestra Creativa', 68);
  runAutoTable({
    theme: 'grid',
    rowPageBreak: 'avoid',
    head: [['Pieza / Título', 'Gancho inicial', 'Descripción y material']],
    headStyles: { fillColor: GREEN_COLOR, textColor: 255, fontStyle: 'bold', fontSize: 8.5 },
    bodyStyles: { textColor: SLATE_DARK, fontSize: 8, cellPadding: 5 },
    columnStyles: {
      0: { cellWidth: 130, fontStyle: 'bold' },
      1: { cellWidth: 165 },
      2: { cellWidth: contentWidth - 295 },
    },
    body: content.reels.map((r) => [
      sanitizePdfText(r.title),
      sanitizePdfText(r.hook),
      sanitizePdfText(r.description),
    ]),
  });
  currentY = getLastTableFinalY() + 14;

  drawPaginatedTextBox(
    'Guion de muestra completo',
    content.sections.sampleScript,
    [248, 250, 252],
    [203, 213, 225]
  );
  drawPaginatedTextBox(
    'Caption de muestra',
    content.sections.sampleCaption,
    [248, 250, 252],
    [203, 213, 225]
  );

  // --- 6. ALCANCE Y CALENDARIO ---
  drawSectionHeading('6. Alcance y Calendario del Piloto', 64);
  drawPaginatedBulletList(
    'Entregables incluidos en el piloto',
    content.scope,
    NAVY_COLOR
  );

  drawPaginatedTextBox(
    'Condición de inicio',
    content.schedule.startCondition,
    [241, 249, 236],
    LIGHT_GREEN_COLOR
  );

  runAutoTable({
    theme: 'striped',
    rowPageBreak: 'avoid',
    head: [['Hito', 'Plazo estimado']],
    headStyles: { fillColor: NAVY_COLOR, textColor: 255, fontStyle: 'bold', fontSize: 8.5 },
    bodyStyles: { textColor: SLATE_DARK, fontSize: 8.5, cellPadding: 5 },
    columnStyles: {
      0: { cellWidth: contentWidth - 150, fontStyle: 'bold' },
      1: { cellWidth: 150 },
    },
    body: content.schedule.milestones.map((m) => [
      sanitizePdfText(m.name),
      sanitizePdfText(m.timing),
    ]),
  });
  currentY = getLastTableFinalY() + 20;

  // --- 7. INVERSIÓN, GASTOS EXTERNOS Y REFERENCIA SEPARADA ---
  drawSectionHeading('7. Costos de la Propuesta y Gastos Externos', 68);
  runAutoTable({
    theme: 'grid',
    rowPageBreak: 'avoid',
    head: [['Concepto financiero formal', 'Detalle acordado']],
    headStyles: { fillColor: GREEN_COLOR, textColor: 255, fontStyle: 'bold', fontSize: 8.5 },
    bodyStyles: { textColor: SLATE_DARK, fontSize: 8.5, cellPadding: 5.5 },
    columnStyles: {
      0: { cellWidth: 165, fontStyle: 'bold', fillColor: [248, 250, 252] },
      1: { cellWidth: contentWidth - 165 },
    },
    body: [
      [
        'Precio del piloto (fees)',
        sanitizePdfText(`${content.fees.pilotPrice} (${content.fees.currency})`),
      ],
      ['Condiciones de pago', sanitizePdfText(content.fees.paymentTerms)],
      [
        'Gastos externos por separado',
        sanitizePdfText(content.fees.externalCosts),
      ],
      ['Nota de tarifa', sanitizePdfText(content.fees.note)],
    ],
  });
  currentY = getLastTableFinalY() + 12;

  if (input.statedProjectBudget) {
    drawPaginatedTextBox(
      'Referencia declarada en cuestionario (dato separado, no es tarifa)',
      `Presupuesto orientativo expresado por la clienta: ${input.statedProjectBudget}. Este dato es únicamente de contexto inicial y se mantiene separado de los honorarios formales (fees).`,
      [254, 252, 232],
      GOLD_COLOR
    );
  }

  // --- 8. EXCLUSIONES, RESPONSABILIDADES Y REVISIONES ---
  drawSectionHeading('8. Exclusiones, Responsabilidades y Revisiones', 64);
  drawPaginatedBulletList(
    'Fuera de alcance (exclusiones)',
    content.exclusions,
    SLATE_MUTED
  );
  drawPaginatedBulletList(
    'Aportes de la clienta',
    content.responsibilities.client,
    GOLD_COLOR
  );
  drawPaginatedBulletList(
    'Responsabilidades de Perquin',
    content.responsibilities.perquin,
    GREEN_COLOR
  );
  drawPaginatedTextBox(
    'Política de revisiones',
    content.revisions,
    [248, 250, 252],
    [203, 213, 225]
  );

  // --- FINAL HEADER BANNER & PAGE NUMBERING PASS ACROSS ALL PAGES ---
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);

    // Header banner (y = 40..78)
    doc.setFillColor(NAVY_COLOR[0], NAVY_COLOR[1], NAVY_COLOR[2]);
    doc.rect(MARGIN, MARGIN, contentWidth, HEADER_HEIGHT, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text(
      'PERQUIN — WEB Y CONTENIDO  |  PROPUESTA DE PILOTO',
      MARGIN + 12,
      MARGIN + 23
    );

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(
      LIGHT_GREEN_COLOR[0],
      LIGHT_GREEN_COLOR[1],
      LIGHT_GREEN_COLOR[2]
    );
    doc.text(
      `${cleanRequestCode} · ${versionLabel}`,
      pageWidth - MARGIN - 12,
      MARGIN + 23,
      { align: 'right' }
    );

    // Bottom rule & footer
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.5);
    doc.line(MARGIN, pageHeight - 32, pageWidth - MARGIN, pageHeight - 32);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(SLATE_MUTED[0], SLATE_MUTED[1], SLATE_MUTED[2]);
    const rawFooterMarca = cleanMarca.trim();
    const footerMarca =
      rawFooterMarca.length > 44
        ? `${rawFooterMarca.slice(0, 41).trimEnd()}...`
        : rawFooterMarca;
    doc.text(
      `Perquin — Web y Contenido  |  ${footerMarca}`,
      MARGIN,
      pageHeight - 20
    );
    doc.text(
      `Página ${i} de ${totalPages}`,
      pageWidth - MARGIN,
      pageHeight - 20,
      { align: 'right' }
    );
  }

  return doc;
}

export function proposalPdfToBlob(input: ProposalPdfInput): Blob {
  const doc = generateProposalPdfDoc(input);
  return doc.output('blob');
}

export function buildProposalPdfFilename(input: {
  requestCode: string;
  version?: number;
}): string {
  const safeCode = input.requestCode.replace(/[^a-zA-Z0-9_-]/g, '-');
  const versionPart = input.version ? `v${input.version}` : 'borrador';
  return `propuesta-${safeCode}-${versionPart}.pdf`;
}

export function downloadProposalPdf(
  input: ProposalPdfInput,
  filename?: string
): string {
  const doc = generateProposalPdfDoc(input);
  const resolvedName = filename ?? buildProposalPdfFilename(input);
  doc.save(resolvedName);
  return resolvedName;
}

export function proposalPdfToBase64(input: ProposalPdfInput):
  | { valid: true; base64: string; sizeBytes: number; filename: string }
  | { valid: false; error: string } {
  const doc = generateProposalPdfDoc(input);
  const buffer = doc.output('arraybuffer');
  const bytes = new Uint8Array(buffer);
  const filename = buildProposalPdfFilename(input);
  const validation = validatePdfBytes(bytes, filename);
  if (!validation.valid) {
    return validation;
  }
  return {
    valid: true,
    base64: uint8ArrayToBase64(bytes),
    sizeBytes: bytes.byteLength,
    filename,
  };
}
