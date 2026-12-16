import type { ProgramGuideSection, ProgramRecord, Ruta55Language } from '../types';

export interface LocalizedGuideItem {
  sectionKey: string;
  title: string;
  body: string;
  officialUrls: string[];
  sourceIds: string[];
  ruleScope: string;
  verifiedOn: string;
  nextReview: string;
  jurisdiction: string;
  guideVariant: string;
}

export interface OrganizedProgramGuide {
  jurisdictionUsed: string;
  guideVariant: string;
  isPartialGuide: boolean;
  totalSections: number;
  benefitItems: LocalizedGuideItem[];
  requirementItems: LocalizedGuideItem[];
  documentItems: LocalizedGuideItem[];
  applicationItems: LocalizedGuideItem[];
  exampleItem: LocalizedGuideItem | null;
  sourcesAndDatesItems: LocalizedGuideItem[];
  otherItems: LocalizedGuideItem[];
  allItems: LocalizedGuideItem[];
}

/**
 * Selects and organizes Pepito's Program_Guides sections according to the data contract:
 * - Strict join by program_id + jurisdiction (+ guide_variant FL=SNAP_FL, PR=PAN).
 * - NEVER falls back from Florida to Puerto Rico.
 * - NEVER cross-fills missing ES/EN text from the other language.
 * - Sorts lexicographically by section_key.
 */
export function getOrganizedProgramGuide(
  program: ProgramRecord,
  lang: Ruta55Language,
  selectedJurisdiction?: string
): OrganizedProgramGuide | null {
  const sections = program.guideSections ?? [];
  if (sections.length === 0) return null;

  const jCode = (selectedJurisdiction ?? '').trim().toUpperCase();
  const isSnap = program.programId.toUpperCase() === 'SNAP';

  let matching: ProgramGuideSection[];
  let jurisdictionUsed = jCode;

  if (jCode) {
    matching = sections.filter((s) => {
      if (s.jurisdiction.toUpperCase() !== jCode) return false;
      if (isSnap && jCode === 'FL') return !s.guideVariant || s.guideVariant === 'SNAP_FL';
      if (isSnap && jCode === 'PR') return !s.guideVariant || s.guideVariant === 'PAN';
      return true;
    });
  } else {
    // When no jurisdiction is selected yet, default SNAP to SNAP_FL (never mixing FL and PR)
    const firstJur = isSnap
      ? sections.find((s) => s.jurisdiction.toUpperCase() === 'FL')?.jurisdiction ??
        sections[0].jurisdiction
      : sections[0].jurisdiction;
    jurisdictionUsed = firstJur.toUpperCase();
    matching = sections.filter(
      (s) => s.jurisdiction.toUpperCase() === jurisdictionUsed
    );
  }

  if (matching.length === 0) return null;

  const sorted = [...matching].sort((a, b) =>
    a.sectionKey.localeCompare(b.sectionKey)
  );

  const allItems: LocalizedGuideItem[] = [];
  for (const s of sorted) {
    const title = lang === 'en' ? s.titleEn.trim() : s.titleEs.trim();
    const body = lang === 'en' ? s.bodyEn.trim() : s.bodyEs.trim();
    // Contract rule: never render a section with missing text in the active language
    if (!title || !body) continue;
    allItems.push({
      sectionKey: s.sectionKey,
      title,
      body,
      officialUrls: s.officialUrls,
      sourceIds: s.sourceIds,
      ruleScope: s.ruleScope,
      verifiedOn: s.verifiedOn,
      nextReview: s.nextReview,
      jurisdiction: s.jurisdiction,
      guideVariant: s.guideVariant,
    });
  }

  if (allItems.length === 0) return null;

  const guideVariant = allItems[0].guideVariant;
  const benefitItems: LocalizedGuideItem[] = [];
  const requirementItems: LocalizedGuideItem[] = [];
  const documentItems: LocalizedGuideItem[] = [];
  const applicationItems: LocalizedGuideItem[] = [];
  let exampleItem: LocalizedGuideItem | null = null;
  const sourcesAndDatesItems: LocalizedGuideItem[] = [];
  const otherItems: LocalizedGuideItem[] = [];

  for (const item of allItems) {
    const k = item.sectionKey.toLowerCase();
    if (k.startsWith('31-example') || k.includes('example')) {
      exampleItem = item;
    } else if (
      k.startsWith('05-') ||
      k.startsWith('06-') ||
      k.startsWith('07-') ||
      k.startsWith('28-') ||
      k.includes('benefit') ||
      k.includes('frequency') ||
      k.includes('availability')
    ) {
      benefitItems.push(item);
    } else if (
      k.startsWith('19-') ||
      k.startsWith('20-') ||
      k.includes('document')
    ) {
      documentItems.push(item);
    } else if (
      k.startsWith('18-') ||
      k.startsWith('21-') ||
      k.startsWith('22-') ||
      k.startsWith('23-') ||
      k.startsWith('24-') ||
      k.startsWith('25-') ||
      k.startsWith('26-') ||
      k.startsWith('27-') ||
      k.includes('step') ||
      k.includes('apply') ||
      k.includes('processing') ||
      k.includes('appeal') ||
      k.includes('status')
    ) {
      applicationItems.push(item);
    } else if (
      k.startsWith('08-') ||
      k.startsWith('09-') ||
      k.startsWith('10-') ||
      k.startsWith('11-') ||
      k.startsWith('12-') ||
      k.startsWith('13-') ||
      k.startsWith('14-') ||
      k.startsWith('15-') ||
      k.startsWith('16-') ||
      k.startsWith('17-') ||
      k.includes('age') ||
      k.includes('senior') ||
      k.includes('income') ||
      k.includes('asset') ||
      k.includes('immigration')
    ) {
      requirementItems.push(item);
    } else if (
      k.startsWith('29-') ||
      k.startsWith('30-') ||
      k.includes('source') ||
      k.includes('date')
    ) {
      sourcesAndDatesItems.push(item);
    } else {
      otherItems.push(item);
    }
  }

  return {
    jurisdictionUsed,
    guideVariant,
    isPartialGuide: allItems.length < 15,
    totalSections: allItems.length,
    benefitItems,
    requirementItems,
    documentItems,
    applicationItems,
    exampleItem,
    sourcesAndDatesItems,
    otherItems,
    allItems,
  };
}
