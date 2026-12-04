import React, { useEffect, useState } from 'react';
import { ArrowLeft, Globe } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { getSurvival50Copy } from '../i18n';
import { SurvivalLanding } from './SurvivalLanding';
import { SurvivalQuestionnaire } from './SurvivalQuestionnaire';

interface SurvivalPageProps {
  onBackToHome: () => void;
}

export const SurvivalPage: React.FC<SurvivalPageProps> = ({ onBackToHome }) => {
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
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 min-h-16 py-2 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <button
              type="button"
              onClick={onBackToHome}
              className="min-h-[44px] inline-flex items-center space-x-1.5 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-[#C7E7A4] hover:text-white text-sm font-bold transition-colors focus:outline-none focus:ring-2 focus:ring-[#C7E7A4] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{copy.nav.backToHub}</span>
            </button>

            <div className="hidden sm:flex items-center space-x-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#2B7A55] to-[#102C46] border border-[#C7E7A4]/30 flex items-center justify-center font-bold text-sm text-[#C7E7A4]">
                PL
              </div>
              <span className="font-bold text-sm text-white">Perquin de León</span>
              <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#2B7A55] text-white">
                {copy.nav.badge}
              </span>
            </div>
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
