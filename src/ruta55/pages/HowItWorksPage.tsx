import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { Ruta55Translations } from '../i18n/translations';

interface HowItWorksPageProps {
  t: Ruta55Translations;
  onStartSearch: () => void;
}

export const HowItWorksPage: React.FC<HowItWorksPageProps> = ({
  t,
  onStartSearch,
}) => {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[#0C2339]">
          {t.howItWorks.title}
        </h1>
        <p className="text-lg text-[#486375]">{t.howItWorks.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {t.howItWorks.pillars.map((pillar) => (
          <div
            key={pillar.title}
            className="bg-white rounded-2xl border-2 border-[#0C2339]/10 p-6 shadow-xs space-y-2.5"
          >
            <h2 className="text-lg font-extrabold text-[#0C2339]">
              {pillar.title}
            </h2>
            <p className="text-base text-[#486375] leading-relaxed">
              {pillar.body}
            </p>
          </div>
        ))}
      </div>

      <aside className="bg-[#E8F4F1] border border-[#006A64]/30 rounded-2xl p-6 space-y-2">
        <div className="flex items-center gap-2 text-[#006A64]">
          <ShieldCheck className="w-6 h-6" aria-hidden="true" />
          <h2 className="text-lg font-extrabold text-[#0C2339]">
            {t.howItWorks.disclaimerTitle}
          </h2>
        </div>
        <p className="text-base text-[#0C2339]">{t.howItWorks.disclaimerBody}</p>
      </aside>

      <div>
        <button
          type="button"
          onClick={onStartSearch}
          className="min-h-[52px] px-7 py-3 rounded-xl bg-[#006A64] hover:bg-[#0C2339] text-white text-base font-extrabold cursor-pointer transition-colors"
        >
          {t.hero.primaryCta}
        </button>
      </div>
    </div>
  );
};
