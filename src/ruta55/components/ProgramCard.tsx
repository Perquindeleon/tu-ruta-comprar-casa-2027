import React, { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Calendar,
  CheckCircle2,
  Eye,
  HelpCircle,
  MapPin,
  MoreHorizontal,
  Scale,
  Share2,
} from 'lucide-react';
import { RUTA55_CATEGORIES } from '../data/config';
import { Ruta55Translations } from '../i18n/translations';
import {
  AvailabilityStatus,
  EligibilityGuidanceResult,
  ProgramRecord,
  Ruta55Language,
} from '../types';
import { formatLocalizedDate } from '../utils/dateFormat';
import { getProgramAvailabilityForJurisdiction } from '../utils/filterEngine';
import {
  humanizeEditorialStatus,
  humanizeFrequencyShort,
  humanizeInternalText,
} from '../utils/humanizeCodes';
import { programForJurisdiction, getJurisdictionAdaptedProgram } from '../utils/programTitles';
import { buildCleanProgramShareUrl } from '../utils/share';
import { CategoryIcon } from './CategoryIcon';
import { GlossaryText } from './GlossaryText';

interface ProgramCardProps {
  program: ProgramRecord;
  t: Ruta55Translations;
  lang: Ruta55Language;
  selectedJurisdiction?: string;
  isFavorite: boolean;
  guidance?: EligibilityGuidanceResult;
  matchReason?: string;
  layout?: 'card' | 'list';
  isCompared?: boolean;
  compareDisabled?: boolean;
  onToggleCompare?: (programId: string) => void;
  onQuickPreview?: (programId: string) => void;
  onToggleFavorite: (programId: string) => void;
  onOpenDetail: (programId: string) => void;
}

const AVAILABILITY_STYLES: Record<AvailabilityStatus, string> = {
  available_confirmed: 'bg-[#E8F4F1] text-[#006A64] border-[#006A64]/30',
  open_applications: 'bg-emerald-50 text-emerald-800 border-emerald-300',
  waitlist: 'bg-amber-50 text-amber-900 border-amber-300',
  limited_funds: 'bg-orange-50 text-orange-900 border-orange-300',
  temporarily_closed: 'bg-rose-50 text-rose-900 border-rose-300',
  pending_verification: 'bg-slate-100 text-[#486375] border-slate-300',
};

export const ProgramCard: React.FC<ProgramCardProps> = ({
  program: original,
  t,
  lang,
  selectedJurisdiction = '',
  isFavorite,
  guidance,
  matchReason,
  layout = 'card',
  isCompared = false,
  compareDisabled = false,
  onToggleCompare,
  onQuickPreview,
  onToggleFavorite,
  onOpenDetail,
}) => {
  const [copied, setCopied] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const program = original && programForJurisdiction(original, selectedJurisdiction);
  const isEn = lang === 'en';

  const categoryDef = RUTA55_CATEGORIES.find(
    (c) => c.slug === program.categorySlug
  );
  const categoryLabel = categoryDef
    ? isEn
      ? categoryDef.labelEn
      : categoryDef.labelEs
    : program.categoryEs;

  const adapted = getJurisdictionAdaptedProgram(original!, lang, selectedJurisdiction);
  const effectiveAvailability = getProgramAvailabilityForJurisdiction(
    program,
    selectedJurisdiction
  );
  const summary = adapted.summary || t.cards.missingRequirements;

  const primaryLocation =
    (selectedJurisdiction
      ? program.locations.find(
          (l) =>
            l.jurisdiction.toUpperCase() === selectedJurisdiction.toUpperCase()
        )
      : undefined) || program.locations[0];
  const uniqueJurisdictions = Array.from(
    new Set(
      program.locations
        .filter(
          (l) =>
            l.scope.toUpperCase() !== 'EXCLUIDO' &&
            l.applications.toUpperCase() !== 'NO_APLICA'
        )
        .map((l) => l.jurisdiction.trim())
        .filter(Boolean)
    )
  );
  const hasUs50Scope = uniqueJurisdictions.some((j) => {
    const u = j.toUpperCase();
    return u === 'US-50+DC' || u === 'US_50_DC' || u === 'ALL_STATES' || u === 'FED';
  });
  const formattedJurisdictions = uniqueJurisdictions.map((j) => {
    const u = j.toUpperCase();
    if (u === 'US-50+DC' || u === 'US_50_DC' || u === 'ALL_STATES' || u === 'FED') {
      return isEn ? 'All 50 states + D.C.' : '50 estados + D.C.';
    }
    return j;
  });
  const locationText =
    program.locations.length > 0
      ? formattedJurisdictions.join(', ') || primaryLocation?.scope
      : t.cards.missingRequirements;

  const localRouteNote = selectedJurisdiction ? adapted.guidance : '';

  const primaryFunding = program.funding[0];
  const benefitType = humanizeInternalText(
    primaryFunding?.benefitType || t.detail.no,
    lang,
    t.detail.no,
    t.detail.no
  );
  const frequencyText =
    (isEn
      ? primaryFunding?.valueFrequencyEn || primaryFunding?.valueFrequencyEs
      : primaryFunding?.valueFrequencyEs) || t.cards.unconfirmedFrequency;

  const rawAgeGuide = (program.eligibility?.ageGuide || '').trim();
  const isNonNumericAgeGuide =
    rawAgeGuide.toLowerCase() === 'hogar' ||
    rawAgeGuide.toLowerCase() === 'variable' ||
    rawAgeGuide.toLowerCase() === 'medicare';

  const ageText =
    program.ageExceptionNoteEs && program.ageExceptionNoteEn
      ? isEn
        ? program.ageExceptionNoteEn
        : program.ageExceptionNoteEs
      : isNonNumericAgeGuide
        ? isEn
          ? 'According to household & program rules'
          : 'Según hogar y reglas del programa'
        : humanizeInternalText(
            rawAgeGuide,
            lang,
            program.minAge !== null ? `${program.minAge}+` : t.cards.missingRequirements,
            program.minAge !== null ? `${program.minAge}+` : t.cards.missingRequirements
          ) || (program.minAge !== null ? `${program.minAge}+` : t.cards.missingRequirements);

  const formattedDate = formatLocalizedDate(program.checkedOn, lang);

  const handleCopyShare = async () => {
    const url = buildCleanProgramShareUrl(program.programId, selectedJurisdiction);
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

  const hasIncompleteData =
    !program.eligibility ||
    program.locations.length === 0 ||
    program.funding.length === 0;

  const editorialBadge =
    program.editorialStatus && program.editorialStatus !== 'APROBADO'
      ? humanizeEditorialStatus(program.editorialStatus, lang)
      : program.isDraft
        ? humanizeEditorialStatus('BORRADOR', lang)
        : null;

  const isMunicipalProgram = program.programId === 'PR-BAY-AYUDA';
  const isLocalProgram =
    !hasUs50Scope &&
    (program.programId === 'FL-OSCEOLA-SENIOR-HX' ||
      program.programId === 'FL-STEPPING-STONE' ||
      program.locations.some(
        (l) => l.scope === 'PLAN_LOCAL' || l.scope === 'REFERENCIA_LOCAL'
      ));

  const cleanLocationText = humanizeInternalText(locationText, lang);
  const cleanFrequencyText = humanizeFrequencyShort(
    frequencyText,
    lang,
    t.cards.unconfirmedFrequency,
    t.cards.unconfirmedFrequency
  );

  return (
    <article className="bg-white rounded-2xl border border-[#0C2339]/12 p-5 sm:p-6 shadow-xs flex flex-col justify-between gap-4 relative">
      <div className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 text-sm font-bold text-[#006A64]">
            <span className="w-9 h-9 rounded-lg bg-[#E8F4F1] flex items-center justify-center shrink-0">
              <CategoryIcon
                name={categoryDef?.iconName || 'Compass'}
                className="w-5 h-5"
              />
            </span>
            <span>{categoryLabel}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {editorialBadge && (
              <span
                className={`px-3 py-1 rounded-full text-xs font-extrabold border ${editorialBadge.toneClass}`}
              >
                {editorialBadge.label}
              </span>
            )}
            {hasUs50Scope && (
              <span className="px-2.5 py-1 rounded-full text-sm font-bold bg-sky-50 text-sky-900 border border-sky-200">
                {isEn ? 'Federal · All 50 states + D.C.' : 'Federal · 50 estados + D.C.'}
              </span>
            )}
            {(isMunicipalProgram || isLocalProgram) && (
              <span className="px-2.5 py-1 rounded-full text-sm font-bold bg-[#0C2339]/8 text-[#0C2339] border border-[#0C2339]/15">
                {isMunicipalProgram ? 'Municipal' : 'Local'}
              </span>
            )}
            <span
              className={`px-3 py-1 rounded-full text-sm font-extrabold border ${
                AVAILABILITY_STYLES[effectiveAvailability]
              }`}
            >
              {t.availability[effectiveAvailability]}
            </span>
          </div>
        </div>

        <div>
          <h3 className="text-xl font-extrabold text-[#0C2339] leading-snug">
            {adapted.title}
          </h3>
          {adapted.title !== program.nameOfficial && (
            <p className="text-xs font-semibold text-[#486375] mt-0.5">
              {program.nameOfficial}
            </p>
          )}
          <p className="mt-2 text-base text-[#486375] leading-relaxed">
            <GlossaryText text={summary} lang={lang} />
          </p>
          {matchReason && (
            <p className="mt-1.5 text-xs font-semibold text-[#006A64]">
              {matchReason}
            </p>
          )}
        </div>

        {localRouteNote && (
          <div className="rounded-xl bg-[#E8F4F1] border border-[#006A64]/30 px-3.5 py-2.5 text-sm text-[#0C2339]">
            <span className="font-extrabold">
              {adapted.agency || selectedJurisdiction}:{' '}
            </span>
            <span>{localRouteNote}</span>
          </div>
        )}

        {(isEn ? program.publicObservationEn || program.publicObservationEs : program.publicObservationEs) && (
          <div className="rounded-xl bg-[#FFF8E6] border border-[#F4AB24]/60 px-3.5 py-2 text-xs sm:text-sm text-[#0C2339]">
            <span className="font-extrabold">
              {isEn ? 'Important note: ' : 'Observación importante: '}
            </span>
            <span>
              {isEn
                ? program.publicObservationEn || program.publicObservationEs
                : program.publicObservationEs}
            </span>
          </div>
        )}

        {guidance && (() => {
          const badgeInfo =
            effectiveAvailability === 'pending_verification' ||
            guidance.assessment === 'requires_verification'
              ? {
                  dot: '⚪',
                  label: isEn
                    ? 'Availability pending confirmation'
                    : 'Disponibilidad pendiente de confirmar',
                  icon: <AlertCircle className="w-4 h-4 text-[#486375] shrink-0" aria-hidden="true" />,
                  boxClass: 'bg-slate-50 border-slate-300',
                }
              : guidance.assessment === 'possible'
                ? {
                    dot: '🟢',
                    label: isEn
                      ? 'Might be an option for you'
                      : 'Podría ser una opción para ti',
                    icon: <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />,
                    boxClass: 'bg-emerald-50/80 border-emerald-300/70',
                  }
                : guidance.assessment === 'insufficient_status_alone'
                  ? {
                      dot: '🟡',
                      label: isEn
                        ? 'We need more information'
                        : 'Necesitamos más información',
                      icon: <HelpCircle className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />,
                      boxClass: 'bg-amber-50/80 border-amber-300/70',
                    }
                  : {
                      dot: '🔵',
                      label: isEn
                        ? 'Has special conditions'
                        : 'Tiene condiciones especiales',
                      icon: <AlertTriangle className="w-4 h-4 text-sky-700 shrink-0" aria-hidden="true" />,
                      boxClass: 'bg-sky-50/80 border-sky-300/70',
                    };

          return (
            <div className={`rounded-xl border px-3.5 py-2.5 text-sm flex items-start gap-2 ${badgeInfo.boxClass}`}>
              <span className="mt-0.5" aria-hidden="true">{badgeInfo.dot}</span>
              <div>
                <span className="font-extrabold text-[#0C2339]">{badgeInfo.label}</span>
                {(isEn ? guidance.reasonsEn[0] : guidance.reasonsEs[0]) && (
                  <span className="text-[#486375]">
                    {' '}
                    — {isEn ? guidance.reasonsEn[0] : guidance.reasonsEs[0]}
                  </span>
                )}
              </div>
            </div>
          );
        })()}

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm pt-1">
          <div className="bg-[#FAFBF8] rounded-xl px-3 py-2">
            <dt className="font-bold text-[#0C2339]">{t.cards.agePrefix}</dt>
            <dd className="text-[#486375]">{ageText}</dd>
          </div>
          <div className="bg-[#FAFBF8] rounded-xl px-3 py-2">
            <dt className="font-bold text-[#0C2339] inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-[#006A64]" aria-hidden="true" />
              <span>{t.cards.locationPrefix}</span>
            </dt>
            <dd className="text-[#486375]">{cleanLocationText}</dd>
          </div>
          <div className="bg-[#FAFBF8] rounded-xl px-3 py-2">
            <dt className="font-bold text-[#0C2339]">{t.cards.benefitPrefix}</dt>
            <dd className="text-[#486375]">{benefitType}</dd>
          </div>
          <div className="bg-[#FAFBF8] rounded-xl px-3 py-2">
            <dt className="font-bold text-[#0C2339]">{t.cards.frequencyPrefix}</dt>
            <dd className="text-[#486375]">{cleanFrequencyText}</dd>
          </div>
        </dl>

        {hasIncompleteData && (
          <div className="flex items-start gap-2 text-sm text-[#0C2339] bg-amber-50/70 border border-amber-200 rounded-xl px-3 py-2">
            <AlertCircle
              className="w-4 h-4 text-amber-700 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span>{t.cards.missingRequirements}</span>
          </div>
        )}
      </div>

      {/* Simplified 3-action footer */}
      <div className="pt-3 border-t border-[#0C2339]/10 space-y-3">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#486375]">
          <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
          <span>
            {t.cards.lastCheckedPrefix} {formattedDate || t.detail.no}
          </span>
        </div>

        <div className="flex items-center gap-2 relative">
          <button
            type="button"
            onClick={() => onOpenDetail(program.programId)}
            className="flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#006A64] hover:bg-[#0C2339] text-white text-base font-extrabold transition-colors cursor-pointer"
          >
            <span>{t.cards.viewDetails}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => onToggleFavorite(program.programId)}
            aria-pressed={isFavorite}
            className={`min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border-2 text-sm sm:text-base font-bold motion-safe:transition-all motion-safe:duration-200 cursor-pointer ${
              isFavorite
                ? 'border-[#F4AB24] bg-[#F4AB24]/25 text-[#0C2339] ring-2 ring-[#F4AB24]/45 shadow-xs'
                : 'border-[#0C2339]/20 bg-white hover:bg-[#FAFBF8] text-[#0C2339]'
            }`}
          >
            {isFavorite ? (
              <BookmarkCheck
                className="w-4 h-4 text-[#006A64]"
                aria-hidden="true"
              />
            ) : (
              <Bookmark className="w-4 h-4" aria-hidden="true" />
            )}
            <span>{isFavorite ? t.cards.saved : t.cards.save}</span>
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-label={isEn ? 'More options' : 'Más opciones'}
            className="min-h-[48px] min-w-[48px] inline-flex items-center justify-center rounded-xl border border-[#0C2339]/20 bg-white hover:bg-[#FAFBF8] text-[#0C2339] cursor-pointer"
          >
            <MoreHorizontal className="w-5 h-5" aria-hidden="true" />
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 bottom-14 z-30 w-52 bg-white rounded-2xl shadow-xl border border-[#0C2339]/15 p-2 space-y-1"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  handleCopyShare();
                  setMenuOpen(false);
                }}
                className="w-full min-h-[42px] flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[#FAFBF8] text-sm font-bold text-[#0C2339] cursor-pointer"
              >
                <Share2 className="w-4 h-4 text-[#006A64]" aria-hidden="true" />
                <span>{copied ? t.cards.linkCopied : t.cards.share}</span>
              </button>

              {onToggleCompare && (
                <button
                  type="button"
                  role="menuitem"
                  disabled={compareDisabled && !isCompared}
                  onClick={() => {
                    onToggleCompare(program.programId);
                    setMenuOpen(false);
                  }}
                  className="w-full min-h-[42px] flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[#FAFBF8] text-sm font-bold text-[#0C2339] disabled:opacity-40 cursor-pointer"
                >
                  <Scale className="w-4 h-4 text-[#006A64]" aria-hidden="true" />
                  <span>
                    {isCompared
                      ? isEn
                        ? 'Remove from compare'
                        : 'Quitar del comparador'
                      : isEn
                        ? 'Compare'
                        : 'Comparar'}
                  </span>
                </button>
              )}

              {onQuickPreview && layout === 'card' && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onQuickPreview(program.programId);
                    setMenuOpen(false);
                  }}
                  className="hidden lg:flex w-full min-h-[42px] items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[#FAFBF8] text-sm font-bold text-[#0C2339] cursor-pointer"
                >
                  <Eye className="w-4 h-4 text-[#006A64]" aria-hidden="true" />
                  <span>{isEn ? 'Quick view' : 'Vista rápida'}</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
};
