import { US_JURISDICTIONS } from '../data/config';
import { programMatchesJurisdiction } from '../utils/filterEngine';
import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Briefcase,
  Building2,
  Calculator,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  Copy,
  Download,
  ExternalLink,
  FileCheck2,
  Flag,
  Gift,
  Globe,
  HelpCircle,
  ListChecks,
  MapPin,
  MessageSquare,
  Pause,
  Phone,
  PiggyBank,
  Play,
  Printer,
  RefreshCw,
  Share2,
  ShieldCheck,
  Sparkles,
  Square,
  UserCheck,
  Users,
  Volume2,
  Wallet,
} from 'lucide-react';
import { GlossaryText } from '../components/GlossaryText';
import { useSpeechReader } from '../hooks/useSpeechReader';
import { Ruta55Translations } from '../i18n/translations';
import {
  EligibilityGuidanceResult,
  ProgramRecord,
  Ruta55Language,
} from '../types';
import { formatLocalizedDate } from '../utils/dateFormat';
import {
  humanizeAgeGuide,
  humanizeEditorialStatus,
  humanizeFrequencyShort,
  humanizeInternalText,
} from '../utils/humanizeCodes';
import { getOrganizedProgramGuide } from '../utils/programGuide';
import { SNAP_DIRECTORY, programForJurisdiction, getJurisdictionAdaptedProgram } from '../utils/programTitles';
import { recordAnonymousMetric } from '../services/searchTelemetry';
import { downloadMiRutaPdf } from '../utils/ruta55Pdf';
import {
  buildCleanProgramShareUrl,
  buildFacebookShareUrl,
  buildWhatsAppShareUrl,
} from '../utils/share';

interface ProgramDetailPageProps {
  program: ProgramRecord | undefined;
  isLoading?: boolean;
  t: Ruta55Translations;
  lang: Ruta55Language;
  selectedJurisdiction?: string;
  onSelectJurisdiction?: (jurisdiction: string) => void;
  guidance?: EligibilityGuidanceResult;
  isFavorite: boolean;
  onToggleFavorite: (programId: string) => void;
  onBack: () => void;
  onReportIncorrect?: (programId: string) => void;
}

function splitDocumentItems(raw: string): string[] {
  const parts = raw
    .split(/[,;\n•]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts : [];
}

export const ProgramDetailPage: React.FC<ProgramDetailPageProps> = ({
  program: original,
  isLoading = false,
  t,
  lang,
  selectedJurisdiction = '',
  onSelectJurisdiction,
  guidance,
  isFavorite,
  onToggleFavorite,
  onBack,
  onReportIncorrect,
}) => {
  const [copied, setCopied] = useState(false);
  const program = original && programForJurisdiction(original, selectedJurisdiction);
  const isEn = lang === 'en';
  const speech = useSpeechReader(lang);

  const checklistStorageKey = program
    ? `ruta55_doc_checklist_${program.programId}`
    : '';

  const [checkedDocs, setCheckedDocs] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!checklistStorageKey || typeof window === 'undefined') {
      setCheckedDocs({});
      return;
    }
    try {
      const saved = window.localStorage.getItem(checklistStorageKey);
      setCheckedDocs(saved ? (JSON.parse(saved) as Record<string, boolean>) : {});
    } catch {
      setCheckedDocs({});
    }
  }, [checklistStorageKey]);

  const toggleDocItem = (item: string) => {
    setCheckedDocs((prev) => {
      const next = { ...prev, [item]: !prev[item] };
      if (checklistStorageKey && typeof window !== 'undefined') {
        try {
          window.localStorage.setItem(checklistStorageKey, JSON.stringify(next));
        } catch {
          // ignore storage quota errors
        }
      }
      return next;
    });
  };

  if (!program) {
    return (
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[48px] inline-flex items-center gap-2 text-base font-bold text-[#006A64] hover:text-[#0C2339] mb-6 cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          <span>{t.detail.backToResults}</span>
        </button>

        <div className="bg-white rounded-2xl border-2 border-[#0C2339]/10 p-8 text-center space-y-3">
          {isLoading ? (
            <h1 className="text-2xl font-extrabold text-[#0C2339]">
              {lang === 'en' ? 'Loading program…' : 'Cargando programa…'}
            </h1>
          ) : (
            <>
              <h1 className="text-2xl font-extrabold text-[#0C2339]">
                {t.detail.notFoundTitle}
              </h1>
              <p className="text-base text-[#486375]">{t.detail.notFoundBody}</p>
            </>
          )}
        </div>
      </section>
    );
  }

  const activeJurisdiction = selectedJurisdiction.trim().toUpperCase();
  const primaryLocation =
    (activeJurisdiction
      ? program.locations.find(
          (l) => l.jurisdiction.toUpperCase() === activeJurisdiction
        )
      : undefined) ||
    program.locations.find((l) => l.jurisdiction.toUpperCase() === 'US-50+DC') ||
    program.locations[0];

  const primaryFunding = program.funding[0];

  // Prioritize verified territorial link & contact when jurisdiction matches
  const effectiveStartUrl =
    (activeJurisdiction && primaryLocation?.routeUrl) || program.startUrl;
  const adapted = getJurisdictionAdaptedProgram(original!, lang, activeJurisdiction);
  const guide = getOrganizedProgramGuide(program, lang, activeJurisdiction);
  const effectiveContact =
    adapted.contact ||
    (activeJurisdiction && primaryLocation?.contact) ||
    program.contact ||
    program.organization?.phoneOrRoute ||
    '';
  const firstPhoneMatch = effectiveContact.match(
    /(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}|\b\d{3}\b/
  );
  const phoneDigits = firstPhoneMatch ? firstPhoneMatch[0].replace(/[^+\d]/g, '') : '';
  const hasValidPhone = phoneDigits.length >= 3;

  const friendlyTitle = adapted.title;
  const showSecondaryOfficialName =
    friendlyTitle.toLowerCase() !== program.nameOfficial.toLowerCase();

  const summary = adapted.summary || t.detail.needsConfirmation;

  const firstStep = adapted.firstStep || t.detail.needsConfirmation;

  const criteria =
    (isEn
      ? program.eligibility?.criteriaEn || program.eligibility?.criteriaEs
      : program.eligibility?.criteriaEs) || t.detail.needsConfirmation;

  const rawFrequency =
    (isEn
      ? primaryFunding?.valueFrequencyEn || primaryFunding?.valueFrequencyEs
      : primaryFunding?.valueFrequencyEs) || '';
  const frequencyText = humanizeFrequencyShort(
    rawFrequency,
    lang,
    t.cards.unconfirmedFrequency,
    t.cards.unconfirmedFrequency
  );

  const isPrPan =
    program.programId.toUpperCase() === 'SNAP' &&
    activeJurisdiction.trim().toUpperCase() === 'PR';

  const amountText = isPrPan
    ? isEn
      ? 'Based on current ADSEF (PAN) tables in Puerto Rico'
      : 'Según tablas vigentes de ADSEF (PAN) en Puerto Rico'
    : humanizeInternalText(
        (isEn
          ? primaryFunding?.amountEn || primaryFunding?.amountEs
          : primaryFunding?.amountEs) || rawFrequency,
        lang,
        isEn ? 'Calculated by household & rules' : 'Según cálculo del hogar y reglas',
        isEn ? 'Calculated by household & rules' : 'Según cálculo del hogar y reglas'
      );

  const benefitTypeText = humanizeInternalText(
    primaryFunding?.benefitType || program.categoryEs,
    lang
  );

  const ageText =
    program.ageExceptionNoteEs && program.ageExceptionNoteEn
      ? isEn
        ? program.ageExceptionNoteEn
        : program.ageExceptionNoteEs
      : humanizeAgeGuide(
          program.eligibility?.ageGuide ||
            (program.minAge !== null ? `${program.minAge}+` : ''),
          lang,
          t.detail.needsConfirmation,
          t.detail.needsConfirmation
        );

  const cleanAreaOrAgency = primaryLocation?.areaOrAgency
    ? humanizeInternalText(primaryLocation.areaOrAgency, lang)
    : '';
  const locationLabel = primaryLocation
    ? `${humanizeInternalText(primaryLocation.jurisdiction, lang)}${
        cleanAreaOrAgency ? ` · ${cleanAreaOrAgency}` : ''
      }`
    : isEn
      ? 'Coverage under review'
      : 'Cobertura en revisión';

  const prepareRaw =
    (isEn
      ? program.eligibility?.prepareEn || program.eligibility?.prepareEs
      : program.eligibility?.prepareEs) || '';
  const docChecklistItems = splitDocumentItems(prepareRaw);

  const handleCopy = async () => {
    const url = buildCleanProgramShareUrl(program.programId, activeJurisdiction);
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(url);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const editorialBadge =
    program.editorialStatus && program.editorialStatus !== 'APROBADO'
      ? humanizeEditorialStatus(program.editorialStatus, lang)
      : program.isDraft
        ? humanizeEditorialStatus('BORRADOR', lang)
        : null;

  // Structured accordion sections — strictly backed by real documented fields
  const accordionSections: Array<{
    id: string;
    title: string;
    icon: React.ReactNode;
    defaultOpen?: boolean;
    content: React.ReactNode;
  }> = [
    {
      id: 'how-to-apply',
      title: isEn ? 'How to apply step by step' : 'Cómo solicitar paso a paso',
      icon: <ListChecks className="w-5 h-5 text-[#006A64]" aria-hidden="true" />,
      defaultOpen: true,
      content: (
        <div className="space-y-2 text-base text-[#486375] leading-relaxed">
          <p className="font-semibold text-[#0C2339]">
            <GlossaryText text={firstStep} lang={lang} />
          </p>
          {primaryLocation && (
            <p className="text-sm">
              <span className="font-bold text-[#0C2339]">
                {isEn ? 'Responsible office:' : 'Oficina responsable:'}{' '}
              </span>
              {cleanAreaOrAgency ||
                (primaryFunding?.responsible
                  ? humanizeInternalText(primaryFunding.responsible, lang)
                  : '') ||
                t.detail.needsConfirmation}
            </p>
          )}
        </div>
      ),
    },
    {
      id: 'documents',
      title: isEn ? 'Documents you may need (interactive checklist)' : 'Documentos necesarios (lista interactiva)',
      icon: <FileCheck2 className="w-5 h-5 text-[#006A64]" aria-hidden="true" />,
      defaultOpen: true,
      content: (
        <div className="space-y-3">
          {docChecklistItems.length > 0 ? (
            <>
              <p className="text-sm text-[#486375]">
                {isEn
                  ? 'Check off what you already have ready. Saved locally on this device.'
                  : 'Marca lo que ya tienes listo. Se guarda localmente en tu dispositivo.'}
              </p>
              <ul className="space-y-2">
                {docChecklistItems.map((item) => {
                  const isChecked = Boolean(checkedDocs[item]);
                  return (
                    <li key={item}>
                      <label className="flex items-center gap-3 p-3 rounded-xl bg-[#FAFBF8] border border-[#0C2339]/12 cursor-pointer hover:bg-[#E8F4F1]/50 transition-colors">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleDocItem(item)}
                          className="w-5 h-5 rounded accent-[#006A64] shrink-0 cursor-pointer"
                        />
                        <span
                          className={`text-base ${
                            isChecked
                              ? 'line-through text-[#486375]'
                              : 'font-semibold text-[#0C2339]'
                          }`}
                        >
                          {item}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </>
          ) : (
            <p className="text-base text-[#486375]">{t.detail.needsConfirmation}</p>
          )}
        </div>
      ),
    },
    {
      id: 'amount',
      title: isEn ? 'How much could you receive?' : '¿Cuánto podría recibir?',
      icon: <Calculator className="w-5 h-5 text-[#006A64]" aria-hidden="true" />,
      content: <GlossaryText text={amountText} lang={lang} />,
    },
    {
      id: 'who-can-apply',
      title: isEn ? 'Who can apply?' : '¿Quién puede solicitarla?',
      icon: <Users className="w-5 h-5 text-[#006A64]" aria-hidden="true" />,
      content: <GlossaryText text={criteria} lang={lang} />,
    },
    {
      id: 'age',
      title: isEn ? 'Age requirements' : 'Requisitos de edad',
      icon: <UserCheck className="w-5 h-5 text-[#006A64]" aria-hidden="true" />,
      content: <GlossaryText text={ageText} lang={lang} />,
    },
    {
      id: 'income',
      title: isEn ? 'Income limits' : 'Límites de ingresos',
      icon: <Wallet className="w-5 h-5 text-[#006A64]" aria-hidden="true" />,
      content: (
        <GlossaryText
          text={
            (isEn
              ? program.eligibility?.incomeLimitsEn || program.eligibility?.incomeLimitsEs
              : program.eligibility?.incomeLimitsEs) || criteria
          }
          lang={lang}
        />
      ),
    },
  ];

  const assetsText = isEn
    ? program.eligibility?.assetsEn || program.eligibility?.assetsEs
    : program.eligibility?.assetsEs;
  if (assetsText) {
    accordionSections.push({
      id: 'assets',
      title: isEn ? 'Resources and savings' : 'Recursos y ahorros',
      icon: <PiggyBank className="w-5 h-5 text-[#006A64]" aria-hidden="true" />,
      content: <GlossaryText text={assetsText} lang={lang} />,
    });
  }

  const seniorsText = isEn
    ? program.eligibility?.seniorsRulesEn || program.eligibility?.seniorsRulesEs
    : program.eligibility?.seniorsRulesEs;
  if (seniorsText) {
    accordionSections.push({
      id: 'seniors-rules',
      title: isEn ? 'Special rules for older adults' : 'Reglas especiales para adultos mayores',
      icon: <Sparkles className="w-5 h-5 text-[#006A64]" aria-hidden="true" />,
      content: <GlossaryText text={seniorsText} lang={lang} />,
    });
  }

  const immigrationText = isEn
    ? program.eligibility?.immigrationNoteEn || program.eligibility?.immigrationNoteEs
    : program.eligibility?.immigrationNoteEs;
  if (immigrationText) {
    accordionSections.push({
      id: 'immigration',
      title: isEn ? 'Immigration status notes' : 'Situación migratoria',
      icon: <Globe className="w-5 h-5 text-[#006A64]" aria-hidden="true" />,
      content: <GlossaryText text={immigrationText} lang={lang} />,
    });
  }

  const selfEmployedText = isEn
    ? program.eligibility?.selfEmployedEn || program.eligibility?.selfEmployedEs
    : program.eligibility?.selfEmployedEs;
  if (selfEmployedText || criteria.toLowerCase().includes('1099')) {
    accordionSections.push({
      id: 'self-employed',
      title: isEn ? 'Self-employment & 1099 income' : 'Trabajo independiente y 1099',
      icon: <Briefcase className="w-5 h-5 text-[#006A64]" aria-hidden="true" />,
      content: (
        <GlossaryText
          text={
            selfEmployedText ||
            (isEn
              ? 'Report self-employment / 1099 net income after allowable business expenses when requested by the agency.'
              : 'Declarar ingresos de trabajo independiente / 1099 (ingreso neto tras gastos deducibles cuando aplique según la agencia).')
          }
          lang={lang}
        />
      ),
    });
  }

  if (program.locations.length > 0) {
    accordionSections.push({
      id: 'offices',
      title: isEn ? 'Nearby offices & territorial routes' : 'Oficinas cercanas y rutas por territorio',
      icon: <Building2 className="w-5 h-5 text-[#006A64]" aria-hidden="true" />,
      content: (
        <ul className="space-y-3">
          {program.locations.map((loc, idx) => (
            <li
              key={`${loc.jurisdiction}-${idx}`}
              className="rounded-xl bg-[#FAFBF8] border border-[#0C2339]/12 p-3.5 text-sm space-y-1"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-extrabold text-[#0C2339]">
                  {humanizeInternalText(loc.jurisdiction, lang)}
                  {loc.areaOrAgency ? ` — ${humanizeInternalText(loc.areaOrAgency, lang)}` : ''}
                </span>
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#E8F4F1] text-[#006A64]">
                  {humanizeInternalText(loc.scope, lang)}
                </span>
              </div>
              <p className="text-[#486375]">
                {isEn ? loc.guidanceEn || loc.guidanceEs : loc.guidanceEs}
              </p>
              <div className="flex flex-wrap gap-3 pt-1 text-xs font-bold">
                {loc.contact && (
                  <span className="text-[#0C2339]">
                    {isEn ? 'Contact:' : 'Contacto:'} {humanizeInternalText(loc.contact, lang)}
                  </span>
                )}
                {loc.routeUrl && (
                  <a
                    href={loc.routeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#006A64] hover:underline inline-flex items-center gap-1"
                  >
                    <span>{isEn ? 'Open official portal' : 'Abrir portal oficial'}</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                )}
              </div>
            </li>
          ))}
        </ul>
      ),
    });
  }

  const renewalText = isEn
    ? program.renewalEn || program.renewalEs
    : program.renewalEs;
  if (renewalText) {
    accordionSections.push({
      id: 'renewal',
      title: isEn ? 'Renewal & recertification' : 'Renovación',
      icon: <RefreshCw className="w-5 h-5 text-[#006A64]" aria-hidden="true" />,
      content: <GlossaryText text={renewalText} lang={lang} />,
    });
  }

  const faqText = isEn ? program.faqEn || program.faqEs : program.faqEs;
  if (faqText) {
    accordionSections.push({
      id: 'faq',
      title: isEn ? 'Frequently asked questions' : 'Preguntas frecuentes',
      icon: <HelpCircle className="w-5 h-5 text-[#006A64]" aria-hidden="true" />,
      content: <GlossaryText text={faqText} lang={lang} />,
    });
  }

  const availableJurisdictions = original!.locations.length
    ? US_JURISDICTIONS.filter(j => programMatchesJurisdiction(original!, j.code))
    : [];

  return (
    <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-5">
      {/* Top Back & Quick Jurisdiction Switcher */}
      <div className="ruta55-no-print flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] inline-flex items-center gap-2 text-base font-bold text-[#006A64] hover:text-[#0C2339] cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          <span>{t.detail.backToResults}</span>
        </button>

        {onSelectJurisdiction && availableJurisdictions.length > 0 && (
          <div className="flex max-w-full items-center gap-2">
            <label
              htmlFor="detail-jurisdiction-select"
              className="text-xs font-bold uppercase tracking-wider text-[#486375]"
            >
              {isEn ? 'Territory:' : 'Territorio:'}
            </label>
            <select
              id="detail-jurisdiction-select"
              value={activeJurisdiction}
              onChange={(e) => onSelectJurisdiction(e.target.value)}
              className="min-w-0 min-h-[40px] rounded-xl border border-[#0C2339]/20 bg-white px-3 py-1.5 text-sm font-bold text-[#0C2339]"
            >
              <option value="">{isEn ? 'General / All' : 'General / Todos'}</option>
              {availableJurisdictions.map((jur) => (
                <option key={jur.code} value={jur.code}>
                  {isEn ? jur.labelEn : jur.labelEs}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* 1. HEADER + 2. VISUAL SUMMARY + 3. PRIMARY ACTIONS */}
      <header className="bg-white rounded-2xl border-2 border-[#0C2339]/12 p-5 sm:p-7 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {editorialBadge && (
              <span
                className={`px-3 py-1 rounded-full text-xs font-extrabold border ${editorialBadge.toneClass}`}
              >
                {editorialBadge.label}
              </span>
            )}
            {program.availabilityStatus === 'pending_verification' && program.checkedOn ? (
              <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-[#E8F4F1] text-[#006A64] border border-[#006A64]/30">
                {isEn
                  ? `Verified ${formatLocalizedDate(program.checkedOn, lang)} · confirm local availability`
                  : `Verificado el ${formatLocalizedDate(program.checkedOn, lang)} · disponibilidad local por confirmar`}
              </span>
            ) : (
              <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-[#E8F4F1] text-[#006A64] border border-[#006A64]/30">
                {t.availability[program.availabilityStatus]}
              </span>
            )}
            {activeJurisdiction && (
              <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-[#0C2339] text-[#F4AB24]">
                {activeJurisdiction}
              </span>
            )}
          </div>

          {program.checkedOn && program.availabilityStatus !== 'pending_verification' && (
            <span className="text-xs font-semibold text-[#486375]">
              {isEn ? 'Verified:' : 'Comprobado:'}{' '}
              {formatLocalizedDate(program.checkedOn, lang)}
            </span>
          )}
        </div>

        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0C2339] leading-tight">
            {friendlyTitle}
          </h1>
          {(isEn ? program.publicObservationEn || program.publicObservationEs : program.publicObservationEs) && (
            <div
              role="note"
              className="mt-3 rounded-xl bg-[#FFF8E6] border border-[#F4AB24]/60 px-4 py-3 text-sm text-[#0C2339]"
            >
              <span className="font-extrabold">
                {isEn ? 'Important editorial note: ' : 'Observación importante: '}
              </span>
              <span>
                {isEn
                  ? program.publicObservationEn || program.publicObservationEs
                  : program.publicObservationEs}
              </span>
            </div>
          )}
          {showSecondaryOfficialName && (
            <p className="mt-1 text-sm font-semibold text-[#486375]">
              {program.nameOfficial}{!isPrPan && program.nameOfficial !== program.programId && ` (${program.programId})`}
            </p>
          )}
          <p className="mt-3 text-base sm:text-lg text-[#0C2339]/90 leading-relaxed">
            <GlossaryText text={summary} lang={lang} />
          </p>
        </div>

        {/* 2. Compact 6-card Visual Summary */}
        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          <div className="rounded-xl bg-[#FAFBF8] border border-[#0C2339]/10 p-3 flex items-start gap-2.5">
            <Gift className="w-5 h-5 text-[#006A64] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <dt className="text-xs font-bold uppercase tracking-wide text-[#486375]">
                {isEn ? 'Type of aid' : 'Tipo de ayuda'}
              </dt>
              <dd className="text-sm font-extrabold text-[#0C2339]">{benefitTypeText}</dd>
            </div>
          </div>

          <div className="rounded-xl bg-[#FAFBF8] border border-[#0C2339]/10 p-3 flex items-start gap-2.5">
            <Calculator className="w-5 h-5 text-[#006A64] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <dt className="text-xs font-bold uppercase tracking-wide text-[#486375]">
                {isEn ? 'Amount / method' : 'Cantidad o cálculo'}
              </dt>
              <dd className="text-sm font-extrabold text-[#0C2339] line-clamp-2">
                {amountText}
              </dd>
            </div>
          </div>

          <div className="rounded-xl bg-[#FAFBF8] border border-[#0C2339]/10 p-3 flex items-start gap-2.5">
            <CalendarClock className="w-5 h-5 text-[#006A64] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <dt className="text-xs font-bold uppercase tracking-wide text-[#486375]">
                {isEn ? 'Frequency' : 'Frecuencia'}
              </dt>
              <dd className="text-sm font-extrabold text-[#0C2339] line-clamp-2">
                {frequencyText}
              </dd>
            </div>
          </div>

          <div className="rounded-xl bg-[#FAFBF8] border border-[#0C2339]/10 p-3 flex items-start gap-2.5">
            <UserCheck className="w-5 h-5 text-[#006A64] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <dt className="text-xs font-bold uppercase tracking-wide text-[#486375]">
                {isEn ? 'Age' : 'Edad'}
              </dt>
              <dd className="text-sm font-extrabold text-[#0C2339]">{ageText}</dd>
            </div>
          </div>

          <div className="rounded-xl bg-[#FAFBF8] border border-[#0C2339]/10 p-3 flex items-start gap-2.5">
            <MapPin className="w-5 h-5 text-[#006A64] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <dt className="text-xs font-bold uppercase tracking-wide text-[#486375]">
                {isEn ? 'Location' : 'Ubicación'}
              </dt>
              <dd className="text-sm font-extrabold text-[#0C2339]">{locationLabel}</dd>
            </div>
          </div>

          <div className="rounded-xl bg-[#FAFBF8] border border-[#0C2339]/10 p-3 flex items-start gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-[#006A64] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <dt className="text-xs font-bold uppercase tracking-wide text-[#486375]">
                {isEn ? 'Availability' : 'Disponibilidad'}
              </dt>
              <dd className="text-sm font-extrabold text-[#0C2339]">
                {t.availability[program.availabilityStatus]}
              </dd>
            </div>
          </div>
        </dl>

        {/* 3. Primary Actions + Accessible Read Aloud */}
        <div className="ruta55-no-print flex flex-wrap items-center gap-3 pt-1">
          {effectiveStartUrl && (
            <a
              href={effectiveStartUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[50px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#006A64] hover:bg-[#0C2339] text-white text-base font-extrabold transition-colors"
            >
              <span>{isEn ? 'Apply for help' : 'Solicitar ayuda'}</span>
              <ExternalLink className="w-4 h-4" aria-hidden="true" />
            </a>
          )}

          {hasValidPhone && (
            <a
              href={`tel:${phoneDigits}`}
              className="min-h-[50px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#0C2339] hover:bg-[#006A64] text-white text-base font-extrabold transition-colors"
            >
              <Phone className="w-4 h-4" aria-hidden="true" />
              <span>
                {isEn ? `Call: ${effectiveContact}` : `Llamar: ${effectiveContact}`}
              </span>
            </a>
          )}

          <button
            type="button"
            onClick={() => onToggleFavorite(program.programId)}
            aria-pressed={isFavorite}
            className={`min-h-[50px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border-2 text-base font-extrabold cursor-pointer transition-colors ${
              isFavorite
                ? 'border-[#006A64] bg-[#E8F4F1] text-[#006A64]'
                : 'border-[#F4AB24] bg-[#F4AB24]/15 hover:bg-[#F4AB24]/30 text-[#0C2339]'
            }`}
          >
            {isFavorite ? (
              <BookmarkCheck className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Bookmark className="w-5 h-5" aria-hidden="true" />
            )}
            <span>
              {isFavorite
                ? isEn
                  ? 'Saved in My Path'
                  : 'Guardado en Mi Ruta'
                : isEn
                  ? 'Save to My Path'
                  : 'Guardar en Mi Ruta'}
            </span>
          </button>
        </div>

        {/* Read Aloud Bar */}
        {speech.isSupported && (
          <div className="ruta55-no-print flex flex-wrap items-center gap-2.5 bg-[#FAFBF8] border border-[#0C2339]/12 rounded-xl p-2.5">
            <Volume2 className="w-4 h-4 text-[#006A64]" aria-hidden="true" />
            <span className="text-sm font-bold text-[#0C2339]">
              {isEn ? 'Listen:' : 'Escuchar:'}
            </span>
            {speech.speechState === 'idle' ? (
              <button
                type="button"
                onClick={() => {
                  const guideSpeech = guide
                    ? [
                        guide.benefitItems[0]?.body,
                        guide.requirementItems[0]?.body,
                        guide.documentItems[0]?.body,
                        guide.applicationItems[0]?.body,
                        guide.exampleItem?.body,
                      ]
                        .filter(Boolean)
                        .join('. ')
                    : '';
                  speech.speak(
                    `${friendlyTitle}. ${summary}. ${firstStep}${guideSpeech ? `. ${guideSpeech}` : ''}`
                  );
                }}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#006A64] text-white text-sm font-bold cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isEn ? 'Read aloud' : 'Leer en voz alta'}</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={speech.togglePause}
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#0C2339] text-white text-sm font-bold cursor-pointer"
                >
                  <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {speech.speechState === 'paused'
                      ? isEn
                        ? 'Resume'
                        : 'Reanudar'
                      : isEn
                        ? 'Pause'
                        : 'Pausar'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={speech.stop}
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-[#0C2339]/25 bg-white text-[#0C2339] text-sm font-bold cursor-pointer"
                >
                  <Square className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isEn ? 'Stop' : 'Detener'}</span>
                </button>
              </>
            )}
          </div>
        )}
      </header>

      {/* Suspended / Closed Notice */}
      {(program.editorialStatus === 'SUSPENDIDO' ||
        program.editorialStatus === 'CERRADO') && (
        <div className="rounded-2xl bg-rose-50 border border-rose-300 px-5 py-3.5 text-sm sm:text-base font-bold text-rose-900">
          {program.editorialStatus === 'SUSPENDIDO'
            ? isEn
              ? 'Notice: This program is currently marked as SUSPENDED and is excluded from active recommendations.'
              : 'Aviso: Este programa figura actualmente como SUSPENDIDO y está excluido de las recomendaciones activas.'
            : isEn
              ? 'Notice: This program is currently marked as CLOSED and is excluded from active recommendations.'
              : 'Aviso: Este programa figura actualmente como CERRADO y está excluido de las recomendaciones activas.'}
        </div>
      )}

      {/* 4. PERSONALIZED SECTION: "¿Por qué te mostramos esta ayuda?" */}
      <section
        aria-labelledby="why-shown-heading"
        className="bg-[#E8F4F1] rounded-2xl border border-[#006A64]/30 p-5 sm:p-6 space-y-2.5"
      >
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[#006A64]" aria-hidden="true" />
          <h2 id="why-shown-heading" className="text-lg sm:text-xl font-extrabold text-[#0C2339]">
            {isEn ? 'Why are we showing you this help?' : '¿Por qué te mostramos esta ayuda?'}
          </h2>
        </div>

        {guidance ? (
          <div className="space-y-1.5 text-sm sm:text-base text-[#0C2339]">
            <p className="font-extrabold text-[#006A64]">
              {t.eligibilityAssessment[guidance.assessment]}
            </p>
            <ul className="list-disc list-inside space-y-1 text-[#486375]">
              {(isEn ? guidance.reasonsEn : guidance.reasonsEs).map((reason, idx) => (
                <li key={idx}>{reason}</li>
              ))}
            </ul>
            {(isEn ? guidance.missingInfoEn : guidance.missingInfoEs) && (
              <p className="text-xs sm:text-sm font-semibold text-[#0C2339]/80 pt-1">
                {isEn ? guidance.missingInfoEn : guidance.missingInfoEs}
              </p>
            )}
          </div>
        ) : (
          <p className="text-sm sm:text-base text-[#486375]">
            {program.startUrl === SNAP_DIRECTORY ? firstStep : activeJurisdiction
              ? isEn
                ? `This program lists documented information for ${activeJurisdiction}. Confirm your household income and requirements directly with the responsible agency.`
                : `Este programa cuenta con información documentada para ${activeJurisdiction}. Confirma tus ingresos del hogar y requisitos directamente con la entidad responsable.`
              : isEn
                ? 'This program is part of our verified 55+ directory. Select your state or territory above to see local agency routes.'
                : 'Este programa forma parte de nuestro directorio 55+. Selecciona tu estado o territorio arriba para ver las rutas locales.'}
          </p>
        )}
      </section>

      {/* Separate Modalities (e.g. USDA 504 Loan vs 62+ Grant) */}
      {program.homeowners && program.homeowners.length > 0 && (
        <section className="bg-white rounded-2xl border-2 border-[#006A64]/25 p-5 sm:p-6 shadow-xs space-y-3">
          <h2 className="text-lg sm:text-xl font-extrabold text-[#0C2339]">
            {isEn ? 'Program modalities' : 'Modalidades del programa'}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {program.homeowners.map((hw, idx) => (
              <div
                key={`${hw.modality}-${idx}`}
                className="rounded-xl bg-[#FAFBF8] border border-[#0C2339]/12 p-4 space-y-1.5"
              >
                <p className="text-base font-extrabold text-[#006A64]">{hw.modality}</p>
                <p className="text-sm font-bold text-[#0C2339]">{hw.profile}</p>
                <p className="text-sm text-[#486375]">{hw.benefit}</p>
                {hw.conditions && <p className="text-xs text-[#486375]">{hw.conditions}</p>}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Complete Bilingual Territorial Guide (Program_Guides, strict FL vs PR separation) */}
      {guide && (
        <section
          aria-labelledby="ruta55-guide-heading"
          className="bg-white rounded-2xl border-2 border-[#006A64]/25 p-5 sm:p-6 shadow-xs space-y-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#006A64]">
                {guide.guideVariant
                  ? `${guide.guideVariant} · ${guide.jurisdictionUsed}`
                  : guide.jurisdictionUsed}
              </p>
              <h2
                id="ruta55-guide-heading"
                className="text-xl sm:text-2xl font-extrabold text-[#0C2339] mt-0.5"
              >
                {isEn
                  ? `Official Program Guide (${guide.totalSections} verified points)`
                  : `Guía completa del programa (${guide.totalSections} puntos informativos)`}
              </h2>
            </div>
            <span
              className={`px-3 py-1 rounded-full text-xs font-extrabold border ${
                guide.isPartialGuide
                  ? 'bg-amber-50 text-amber-900 border-amber-300'
                  : 'bg-[#E8F4F1] text-[#006A64] border-[#006A64]/30'
              }`}
            >
              {guide.isPartialGuide
                ? isEn
                  ? `Independent territorial guide in progress (${guide.totalSections} sections)`
                  : `Guía territorial independiente en desarrollo (${guide.totalSections} secciones)`
                : isEn
                  ? 'Complete bilingual guide'
                  : 'Guía bilingüe completa'}
            </span>
          </div>

          {guide.jurisdictionUsed === 'PR' && (
            <p className="rounded-xl bg-[#E8F4F1] border border-[#006A64]/25 px-4 py-2.5 text-sm font-semibold text-[#0C2339]">
              {isEn
                ? 'Puerto Rico territorial view (PAN / ADSEF).'
                : 'Vista territorial independiente de Puerto Rico (PAN / ADSEF).'}
            </p>
          )}

          {/* 4 Core Highlights: Beneficio, Requisitos, Documentos, Cómo solicitar */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              {
                label: isEn ? 'Benefit' : 'Beneficio',
                item: guide.benefitItems[0],
              },
              {
                label: isEn ? 'Requirements' : 'Requisitos',
                item: guide.requirementItems[0],
              },
              {
                label: isEn ? 'Documents' : 'Documentos',
                item: guide.documentItems[0],
              },
              {
                label: isEn ? 'How to apply' : 'Cómo solicitar',
                item: guide.applicationItems[0],
              },
            ]
              .filter((card) => Boolean(card.item))
              .map((card) => (
                <div
                  key={card.label}
                  className="rounded-xl bg-[#FAFBF8] border border-[#0C2339]/12 p-4 space-y-1"
                >
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#006A64]">
                    {card.label}
                  </p>
                  <p className="text-sm font-bold text-[#0C2339]">
                    {card.item!.title}
                  </p>
                  <p className="text-sm text-[#486375] leading-relaxed">
                    {card.item!.body}
                  </p>
                </div>
              ))}
          </div>

          {/* Illustrative Economic Example */}
          {guide.exampleItem && (
            <div className="rounded-2xl bg-[#FAFBF8] border-2 border-[#F4AB24] p-4 sm:p-5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base sm:text-lg font-extrabold text-[#0C2339]">
                  {guide.exampleItem.title}
                </h3>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-[#F4AB24]/25 text-[#0C2339]">
                  {isEn ? 'Illustrative · Subject to verification' : 'Orientativo · Sujeto a verificación'}
                </span>
              </div>
              <p className="text-sm sm:text-base text-[#0C2339] leading-relaxed">
                {guide.exampleItem.body}
              </p>
              <p className="text-xs font-semibold text-[#486375]">
                {isEn
                  ? 'This economic example is for orientation only and does not guarantee approval or exact benefit amounts.'
                  : 'Este ejemplo económico es únicamente orientativo, está sujeto a verificación oficial y no garantiza aprobación.'}
              </p>
            </div>
          )}

          {/* Collapsible Guide Groups (avoiding visual overload) */}
          <div className="space-y-2.5">
            {[
              {
                id: 'guide-benefit',
                title: isEn
                  ? `Benefit, amounts and availability (${guide.benefitItems.length})`
                  : `Beneficio, montos y disponibilidad (${guide.benefitItems.length})`,
                items: guide.benefitItems,
              },
              {
                id: 'guide-requirements',
                title: isEn
                  ? `Eligibility, age, income and special rules (${guide.requirementItems.length})`
                  : `Requisitos, edad, ingresos y reglas especiales (${guide.requirementItems.length})`,
                items: guide.requirementItems,
              },
              {
                id: 'guide-documents',
                title: isEn
                  ? `Required & optional documents (${guide.documentItems.length})`
                  : `Documentos obligatorios y opcionales (${guide.documentItems.length})`,
                items: guide.documentItems,
              },
              {
                id: 'guide-apply',
                title: isEn
                  ? `How to apply, processing times & appeals (${guide.applicationItems.length})`
                  : `Cómo solicitar, plazos y apelaciones (${guide.applicationItems.length})`,
                items: guide.applicationItems,
              },
              {
                id: 'guide-sources',
                title: isEn
                  ? `Official sources & review dates (${guide.sourcesAndDatesItems.length})`
                  : `Fuentes oficiales y vigencia (${guide.sourcesAndDatesItems.length})`,
                items: guide.sourcesAndDatesItems,
              },
              {
                id: 'guide-other',
                title: isEn
                  ? `Additional guide details (${guide.otherItems.length})`
                  : `Información adicional de la guía (${guide.otherItems.length})`,
                items: guide.otherItems,
              },
            ]
              .filter((group) => group.items.length > 0)
              .map((group) => (
                <details
                  key={group.id}
                  className="group bg-[#FAFBF8] rounded-2xl border border-[#0C2339]/12 overflow-hidden"
                >
                  <summary className="min-h-[52px] px-4 sm:px-5 py-3 flex items-center justify-between gap-3 cursor-pointer list-none font-extrabold text-sm sm:text-base text-[#0C2339] hover:bg-[#E8F4F1]/40">
                    <span>{group.title}</span>
                    <ChevronDown
                      className="w-5 h-5 text-[#006A64] shrink-0 transition-transform group-open:rotate-180"
                      aria-hidden="true"
                    />
                  </summary>
                  <div className="px-4 sm:px-5 pb-4 pt-2 border-t border-[#0C2339]/10 divide-y divide-[#0C2339]/10">
                    {group.items.map((item) => (
                      <div key={item.sectionKey} className="py-3 first:pt-1 last:pb-0 space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h4 className="text-sm sm:text-base font-extrabold text-[#0C2339]">
                            {item.title}
                          </h4>
                          {item.verifiedOn && (
                            <span className="text-[11px] font-semibold text-[#486375]">
                              {isEn ? 'Verified:' : 'Verificado:'}{' '}
                              {formatLocalizedDate(item.verifiedOn, lang)}
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-[#486375] leading-relaxed whitespace-pre-line break-words [overflow-wrap:anywhere]">
                          <GlossaryText text={item.body} lang={lang} />
                        </p>
                        {item.officialUrls.length > 0 && (
                          <div className="flex flex-wrap gap-2 pt-1">
                            {item.officialUrls.map((url) => (
                              <a
                                key={url}
                                href={url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-bold text-[#006A64] underline break-all"
                              >
                                <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                                <span className="break-all">{url}</span>
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </details>
              ))}
          </div>
        </section>
      )}

      {/* 5. ACCESSIBLE COLLAPSIBLE SECTIONS */}
      <section aria-label={isEn ? 'Program details' : 'Detalles del programa'} className="space-y-2.5">
        {accordionSections.map((sec) => (
          <details
            key={sec.id}
            open={sec.defaultOpen}
            className="group bg-white rounded-2xl border border-[#0C2339]/12 shadow-xs overflow-hidden"
          >
            <summary className="min-h-[54px] px-5 py-3.5 flex items-center justify-between gap-3 cursor-pointer list-none font-extrabold text-base sm:text-lg text-[#0C2339] hover:bg-[#FAFBF8] transition-colors">
              <span className="inline-flex items-center gap-2.5">
                {sec.icon}
                <span>{sec.title}</span>
              </span>
              <ChevronDown
                className="w-5 h-5 text-[#486375] transition-transform group-open:rotate-180 shrink-0"
                aria-hidden="true"
              />
            </summary>
            <div className="px-5 pb-5 pt-2 border-t border-[#0C2339]/8 text-base text-[#486375] leading-relaxed">
              {sec.content}
            </div>
          </details>
        ))}

        {/* Official Sources Accordion */}
        {program.sources.length > 0 && (
          <details className="group bg-white rounded-2xl border border-[#0C2339]/12 shadow-xs overflow-hidden">
            <summary className="min-h-[54px] px-5 py-3.5 flex items-center justify-between gap-3 cursor-pointer list-none font-extrabold text-base sm:text-lg text-[#0C2339] hover:bg-[#FAFBF8] transition-colors">
              <span className="inline-flex items-center gap-2.5">
                <ExternalLink className="w-5 h-5 text-[#006A64]" aria-hidden="true" />
                <span>{t.detail.sourcesTitle} ({program.sources.length})</span>
              </span>
              <ChevronDown
                className="w-5 h-5 text-[#486375] transition-transform group-open:rotate-180 shrink-0"
                aria-hidden="true"
              />
            </summary>
            <div className="px-5 pb-5 pt-2 border-t border-[#0C2339]/8">
              <ul className="space-y-2">
                {program.sources.map((src) => (
                  <li key={src.sourceId} className="text-sm sm:text-base">
                    <a
                      href={src.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-bold text-[#006A64] hover:underline"
                    >
                      <span>{src.title}</span>
                      <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
                    </a>
                    {src.consultedOn && (
                      <span className="text-[#486375] ml-2">({src.consultedOn})</span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </details>
        )}
      </section>

      {/* 7. SECONDARY SHARE & EXPORT ACTIONS AT THE BOTTOM */}
      <section className="ruta55-no-print bg-[#FAFBF8] rounded-2xl border border-[#0C2339]/12 p-5 space-y-3">
        <p className="text-sm font-extrabold text-[#0C2339]">
          {isEn
            ? 'Know someone who could use this help? Share or save a copy:'
            : '¿Conoces a alguien que podría necesitar esta ayuda? Compártela o guarda una copia:'}
        </p>
        <div className="flex flex-wrap gap-2">
          <a
            href={buildWhatsAppShareUrl(friendlyTitle, program.programId, lang, activeJurisdiction)}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#0C2339]/20 bg-white hover:bg-[#E8F4F1] text-[#0C2339] text-sm font-bold"
          >
            <Share2 className="w-4 h-4" aria-hidden="true" />
            <span>{t.detail.actions.shareWhatsApp}</span>
          </a>

          <a
            href={buildFacebookShareUrl(program.programId, activeJurisdiction)}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#0C2339]/20 bg-white hover:bg-[#E8F4F1] text-[#0C2339] text-sm font-bold"
          >
            <Share2 className="w-4 h-4" aria-hidden="true" />
            <span>{t.detail.actions.shareFacebook}</span>
          </a>

          <a
            href={`sms:?body=${encodeURIComponent(`${friendlyTitle} — ${buildCleanProgramShareUrl(program.programId, activeJurisdiction)}`)}`}
            className="min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#0C2339]/20 bg-white hover:bg-[#E8F4F1] text-[#0C2339] text-sm font-bold"
          >
            <MessageSquare className="w-4 h-4" aria-hidden="true" />
            <span>{isEn ? 'Text (SMS)' : 'Mensaje de texto'}</span>
          </a>

          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#0C2339]/20 bg-white hover:bg-[#E8F4F1] text-[#0C2339] text-sm font-bold cursor-pointer"
          >
            <Copy className="w-4 h-4" aria-hidden="true" />
            <span>{copied ? t.cards.linkCopied : t.detail.actions.copyLink}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              recordAnonymousMetric({ type: 'pdf_download' });
              downloadMiRutaPdf([original!], lang, undefined, activeJurisdiction);
            }}
            className="min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#0C2339]/20 bg-white hover:bg-[#E8F4F1] text-[#0C2339] text-sm font-bold cursor-pointer"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>{isEn ? 'Download PDF' : 'Descargar PDF'}</span>
          </button>

          <button
            type="button"
            onClick={() => typeof window !== 'undefined' && window.print()}
            className="min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#0C2339]/20 bg-white hover:bg-[#E8F4F1] text-[#0C2339] text-sm font-bold cursor-pointer"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            <span>{t.detail.actions.printSheet}</span>
          </button>

          {onReportIncorrect ? (
            <button
              type="button"
              onClick={() => onReportIncorrect(program.programId)}
              className="min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#0C2339]/20 bg-white hover:bg-[#FAFBF8] text-[#486375] hover:text-[#0C2339] text-sm font-bold cursor-pointer"
            >
              <Flag className="w-4 h-4" aria-hidden="true" />
              <span>{isEn ? 'Report incorrect info' : 'Reportar información incorrecta'}</span>
            </button>
          ) : (
            <a
              href={`mailto:info@perquindeleon.com?subject=${encodeURIComponent(
                isEn ? `Report correction: ${program.programId}` : `Reportar corrección: ${program.programId}`
              )}`}
              className="min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#0C2339]/20 bg-white hover:bg-[#FAFBF8] text-[#486375] hover:text-[#0C2339] text-sm font-bold"
            >
              <Flag className="w-4 h-4" aria-hidden="true" />
              <span>{isEn ? 'Report incorrect info' : 'Reportar información incorrecta'}</span>
            </a>
          )}
        </div>
      </section>

      <aside className="bg-[#E8F4F1] border border-[#006A64]/30 rounded-2xl p-4 text-sm text-[#0C2339] font-medium">
        {t.footer.disclaimer}
      </aside>
    </article>
  );
};
