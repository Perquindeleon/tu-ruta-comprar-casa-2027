import React, { useEffect, useState } from 'react';
import { ArrowLeft, Globe } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { getSurvival50Copy } from '../i18n';
import { SurvivalLanding } from './SurvivalLanding';
import { SurvivalQuestionnaire } from './SurvivalQuestionnaire';

interface SurvivalPageProps {
  onBackToHome: () => void;
}

export const SurvivalPage: React.FC<SurvivalPageProps> = ({ onBackToHome: _onBackToHome }) => {
  const { lang, setLang } = useLanguage();
  const isEn = lang === 'en';
  const copy = getSurvival50Copy(lang);
  const [view, setView] = useState<'landing' | 'questionnaire'>('landing');

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.lang = lang;
    document.title = copy.seo.title;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute('content', copy.seo.description);
    }
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) {
      ogTitle.setAttribute('content', copy.seo.title);
    }
    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) {
      ogDesc.setAttribute('content', copy.seo.description);
    }
  }, [lang, copy.seo.title, copy.seo.description]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-50 bg-[#102C46] text-white shadow-md border-b border-slate-800">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 min-h-16 py-2 flex flex-wrap items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 sm:gap-3">
            <a
              href="/"
              className="flex items-center gap-2 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4AB24] shrink-0"
            >
              <img
                src="/perquin-portrait.webp"
                alt="Perquin de León"
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-full object-cover object-top grayscale border-2 border-[#F4AB24]"
              />
              <div className="text-left">
                <span className="font-extrabold text-sm sm:text-base text-white block leading-tight">
                  Perquin de León
                </span>
                <span className="text-[11px] font-bold text-[#C7E7A4] block leading-tight">
                  {copy.nav.badge}
                </span>
              </div>
            </a>

            <a
              href="/"
              className="min-h-[44px] inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-lg bg-[#0B1E30] hover:bg-[#1C4368] border border-[#F4AB24]/40 text-[#F4AB24] text-xs sm:text-sm font-extrabold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4AB24]"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              <span>{isEn ? "Perquin’s home" : 'Inicio de Perquin'}</span>
            </a>
          </div>

          {/* ES / EN Language Switcher */}
          <div
            role="group"
            aria-label={isEn ? 'Change language' : 'Cambiar idioma'}
            className="inline-flex items-center bg-[#0B1E30] border border-[#1C4368] rounded-lg p-1 text-xs font-bold"
          >
            <Globe className="w-3.5 h-3.5 text-[#C7E7A4] ml-1.5 mr-1" />
            <button
              type="button"
              onClick={() => setLang('es')}
              aria-pressed={!isEn}
              className={`min-h-[44px] min-w-[44px] px-2.5 py-1 rounded-md text-base transition-colors cursor-pointer ${
                !isEn ? 'bg-[#2B7A55] text-white shadow-xs' : 'text-slate-300 hover:text-white'
              }`}
            >
              ES
            </button>
            <button
              type="button"
              onClick={() => setLang('en')}
              aria-pressed={isEn}
              className={`min-h-[44px] min-w-[44px] px-2.5 py-1 rounded-md text-base transition-colors cursor-pointer ${
                isEn ? 'bg-[#2B7A55] text-white shadow-xs' : 'text-slate-300 hover:text-white'
              }`}
            >
              EN
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {view === 'landing' ? (
          <SurvivalLanding
            onStartPlan={() => {
              setView('questionnaire');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        ) : (
          <SurvivalQuestionnaire onBackToOverview={() => setView('landing')} />
        )}
      </main>
    </div>
  );
};

export default SurvivalPage;
