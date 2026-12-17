import React from 'react';
import { ArrowRight, ExternalLink, Phone, X } from 'lucide-react';
import type { Ruta55Translations } from '../i18n/translations';
import type { ProgramRecord, Ruta55Language } from '../types';
import { GlossaryText } from './GlossaryText';

interface QuickDetailDrawerProps {
  program: ProgramRecord | null;
  t: Ruta55Translations;
  lang: Ruta55Language;
  onClose: () => void;
  onOpenFullPage: (programId: string) => void;
}

export const QuickDetailDrawer: React.FC<QuickDetailDrawerProps> = ({
  program,
  t,
  lang,
  onClose,
  onOpenFullPage,
}) => {
  if (!program) return null;
  const isEn = lang === 'en';

  const summary =
    (isEn ? program.summaryEn || program.summaryEs : program.summaryEs) ||
    t.detail.needsConfirmation;
  const criteria =
    (isEn
      ? program.eligibility?.criteriaEn || program.eligibility?.criteriaEs
      : program.eligibility?.criteriaEs) || t.detail.needsConfirmation;

  return (
    <aside
      aria-label={program.nameOfficial}
      className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-white shadow-2xl border-l-2 border-[#0C2339]/15 p-6 overflow-y-auto flex flex-col justify-between gap-6"
    >
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-[#E8F4F1] text-[#006A64]">
            {t.availability[program.availabilityStatus]}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close quick details' : 'Cerrar vista rápida'}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-[#0C2339]/20 cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <h3 className="text-2xl font-extrabold text-[#0C2339]">
          {program.nameOfficial}
        </h3>

        <p className="text-base text-[#486375] leading-relaxed">
          <GlossaryText text={summary} lang={lang} />
        </p>

        <div className="bg-[#FAFBF8] rounded-2xl p-4 space-y-2 border border-[#0C2339]/10">
          <p className="text-sm font-extrabold text-[#0C2339]">
            {t.detail.questions.whoCanApply}
          </p>
          <p className="text-sm text-[#486375]">
            <GlossaryText text={criteria} lang={lang} />
          </p>
        </div>

        {program.contact && (
          <p className="text-sm font-bold text-[#0C2339] inline-flex items-center gap-2">
            <Phone className="w-4 h-4 text-[#006A64]" aria-hidden="true" />
            <span>{program.contact}</span>
          </p>
        )}
      </div>

      <div className="space-y-3 pt-4 border-t border-[#0C2339]/10">
        <button
          type="button"
          onClick={() => onOpenFullPage(program.programId)}
          className="w-full min-h-[50px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#006A64] hover:bg-[#0C2339] text-white font-extrabold cursor-pointer"
        >
          <span>{t.cards.viewDetails}</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
        {program.startUrl && (
          <a
            href={program.startUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-[#0C2339]/25 text-[#0C2339] font-bold"
          >
            <span>{t.detail.actions.officialSite}</span>
            <ExternalLink className="w-4 h-4" aria-hidden="true" />
          </a>
        )}
      </div>
    </aside>
  );
};
