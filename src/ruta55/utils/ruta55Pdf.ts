import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { MI_RUTA_TASK_KEYS } from '../services/miRutaService';
import type { MiRutaProgressMap, MiRutaTaskKey, ProgramRecord, Ruta55Language } from '../types';
import { getOrganizedProgramGuide } from './programGuide';
import { programForJurisdiction, getJurisdictionAdaptedProgram } from './programTitles';

const TASK_SHORT_LABELS: Record<MiRutaTaskKey, { es: string; en: string }> = {
  review_requirements: { es: 'Revisar requisitos', en: 'Review requirements' },
  gather_documents: { es: 'Reunir documentos', en: 'Gather documents' },
  contact_agency: { es: 'Contactar agencia', en: 'Contact agency' },
  complete_application: { es: 'Completar solicitud', en: 'Complete application' },
  follow_up: { es: 'Dar seguimiento', en: 'Follow up' },
};

/**
 * Generates a clean, personalized "Mi Ruta de Ayudas" PDF.
 * Privacy guarantee: NEVER includes immigration, financial, or medical data.
 */
export function downloadMiRutaPdf(
  programs: ProgramRecord[],
  lang: Ruta55Language,
  tasksMap?: MiRutaProgressMap,
  selectedJurisdiction = ''
): void {
  const isEn = lang === 'en';
  const hasDrafts = programs.some((p) => p.isDraft);
  const doc = new jsPDF({ unit: 'pt', format: 'letter' });
  const jur = selectedJurisdiction.trim().toUpperCase();

  // Brand Header
  doc.setFillColor(12, 35, 57); // #0C2339
  doc.rect(0, 0, 612, 82, 'F');
  doc.setTextColor(244, 171, 36); // #F4AB24
  doc.setFontSize(11);
  doc.text(
    isEn ? 'YOUR PATH 55+ • PERQUIN DE LEON' : 'TU RUTA 55+ • PERQUIN DE LEON',
    40,
    28
  );
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.text(
    isEn ? 'My Personalized Benefits Path' : 'Mi Ruta Personalizada de Ayudas',
    40,
    54
  );

  if (hasDrafts) {
    doc.setFillColor(244, 171, 36);
    doc.rect(40, 88, 532, 20, 'F');
    doc.setTextColor(12, 35, 57);
    doc.setFontSize(9.5);
    doc.text(
      isEn
        ? 'INTERNAL PREVIEW — CONTAINS DRAFT PROGRAMS UNDER REVIEW (NOT FOR PUBLIC DISTRIBUTION)'
        : 'VISTA PREVIA INTERNA — INCLUYE PROGRAMAS EN BORRADOR EN REVISIÓN (NO PUBLICAR)',
      48,
      101
    );
  }

  doc.setTextColor(72, 99, 117);
  doc.setFontSize(10);
  const generatedDate = new Date().toISOString().slice(0, 10);
  doc.text(
    isEn
      ? `Updated: ${generatedDate} | Programs selected: ${programs.length}${jur ? ` | Territory: ${jur}` : ''}`
      : `Actualizado: ${generatedDate} | Programas seleccionados: ${programs.length}${jur ? ` | Territorio: ${jur}` : ''}`,
    40,
    hasDrafts ? 124 : 102
  );

  const uniqueDocuments = new Set<string>();

  const rows = programs.map((original) => {
    const p = programForJurisdiction(original, jur);
    const reqs =
      (isEn
        ? p.eligibility?.criteriaEn || p.eligibility?.criteriaEs
        : p.eligibility?.criteriaEs) ||
      (isEn
        ? 'Confirm requirements with responsible agency.'
        : 'Confirmar requisitos con la entidad responsable.');
    const docsRaw =
      (isEn ? p.eligibility?.prepareEn || p.eligibility?.prepareEs : p.eligibility?.prepareEs) ||
      (isEn ? 'ID & proof of address/income as requested' : 'Identificación y comprobantes según la agencia');

    for (const part of docsRaw.split(/[,;\n•]+/).map((s) => s.trim()).filter(Boolean)) {
      uniqueDocuments.add(part);
    }

    const adapted = getJurisdictionAdaptedProgram(original, lang, jur);
    const guide = getOrganizedProgramGuide(p, lang, jur);
    const step = guide?.applicationItems[0]?.body || adapted.firstStep || '-';
    const effectiveContact = adapted.contact || '-';
    const effectiveUrl =
      guide?.applicationItems[0]?.officialUrls[0] || adapted.routeUrl || '-';
    const guideExampleNote = guide?.exampleItem
      ? `\n${isEn ? 'Illustrative example (verify):' : 'Ejemplo orientativo (verificar):'} ${guide.exampleItem.body}`
      : '';

    const progTasks = tasksMap?.[p.programId];
    const checklistLines = MI_RUTA_TASK_KEYS.map((key) => {
      const mark = progTasks?.[key] ? '[x]' : '[ ]';
      const label = isEn ? TASK_SHORT_LABELS[key].en : TASK_SHORT_LABELS[key].es;
      return `${mark} ${label}`;
    }).join('\n');

    const displayName = p.isDraft
      ? `${isEn ? '[DRAFT]' : '[BORRADOR]'} ${adapted.title}`
      : adapted.title;

    const guideBenefitNote = guide?.benefitItems[0]?.body
      ? `${guide.benefitItems[0].body}\n`
      : '';

    return [
      displayName,
      `${guideBenefitNote}${reqs}`,
      `${checklistLines}\n\n${isEn ? 'Next:' : 'Próximo paso:'} ${step}${guideExampleNote}\nTel: ${effectiveContact}\n${effectiveUrl}\n(${isEn ? 'Reviewed' : 'Revisado'}: ${p.checkedOn || '-'})`,
    ];
  });

  autoTable(doc, {
    startY: hasDrafts ? 138 : 118,
    head: [
      isEn
        ? ['Program', 'Documented Requirements', 'Action Checklist, Next Step & Contact']
        : ['Programa', 'Requisitos documentados', 'Checklist, próximo paso y contacto'],
    ],
    body: rows,
    styles: { fontSize: 8.5, cellPadding: 6, overflow: 'linebreak' },
    headStyles: { fillColor: [0, 106, 100], textColor: [255, 255, 255] },
    alternateRowStyles: { fillColor: [250, 251, 248] },
  });

  let nextY =
    ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable
      ?.finalY ?? 620) + 20;

  if (uniqueDocuments.size > 0 && nextY < 700) {
    doc.setFontSize(10);
    doc.setTextColor(12, 35, 57);
    doc.text(
      isEn ? 'Common documents to prepare (deduplicated):' : 'Documentos comunes a reunir (sin duplicados):',
      40,
      nextY
    );
    nextY += 14;
    doc.setFontSize(8.5);
    doc.setTextColor(72, 99, 117);
    const docsText = Array.from(uniqueDocuments).map((d) => `• ${d}`).join('   ');
    doc.text(docsText, 40, nextY, { maxWidth: 530 });
    nextY += 28;
  }

  doc.setFontSize(8.5);
  doc.setTextColor(72, 99, 117);
  doc.text(
    isEn
      ? 'Your Path 55+ is an independent educational tool by Perquin de León. The responsible agency determines final eligibility.'
      : 'Tu Ruta 55+ es una herramienta educativa independiente de Perquin de León. La entidad responsable determina la elegibilidad final.',
    40,
    Math.min(nextY + 12, 755),
    { maxWidth: 530 }
  );

  doc.save(isEn ? 'your-path-55-plan.pdf' : 'mi-ruta-55-plan.pdf');
}
