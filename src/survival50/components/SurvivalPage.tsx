import React, { useEffect, useState } from 'react';
import { ArrowLeft, Globe, Menu, X } from 'lucide-react';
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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
        <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 min-h-16 py-2 flex items-center justify-between gap-2 sm:gap-3">
          {/* Left: Area marker (1st place) + secondary signature + ← Inicio */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setView('landing')}
              className="flex flex-col items-start text-left rounded-lg px-1 py-0.5 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4AB24] shrink-0"
            >
              <span className="font-extrabold text-sm sm:text-base text-white block leading-tight whitespace-nowrap">
                {copy.nav.badge}
              </span>
              <span className="hidden sm:block text-[11px] font-medium text-[#C7E7A4] leading-tight whitespace-nowrap">
                {isEn ? 'By Perquin de León' : 'Por Perquin de León'}
              </span>
            </button>

            <a
              href="/"
              aria-label={isEn ? 'Home — perquindeleon.com' : 'Inicio — perquindeleon.com'}
              className="min-h-[44px] inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-xl bg-[#0B1E30] hover:bg-[#1C4368] border border-[#F4AB24]/40 text-[#F4AB24] text-xs sm:text-sm font-extrabold transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4AB24]"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{isEn ? 'Home' : 'Inicio'}</span>
            </a>
          </div>

          {/* Desktop ES / EN Language Switcher */}
          <div
            role="group"
            aria-label={isEn ? 'Change language' : 'Cambiar idioma'}
            className="hidden md:inline-flex items-center bg-[#0B1E30] border border-[#1C4368] rounded-lg p-1 text-xs font-bold"
          >
            <Globe className="w-3.5 h-3.5 text-[#C7E7A4] ml-1.5 mr-1" aria-hidden="true" />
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

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-expanded={mobileMenuOpen}
            aria-label={isEn ? 'Menu' : 'Menú'}
            className="md:hidden inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 rounded-xl border border-[#1C4368] bg-[#0B1E30] text-white text-xs font-extrabold cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4AB24]"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" aria-hidden="true" /> : <Menu className="w-4 h-4" aria-hidden="true" />}
            <span>{isEn ? 'Menu' : 'Menú'}</span>
          </button>
        </div>

        {/* Mobile Menu Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#1C4368] bg-[#0B1E30] px-4 py-3 space-y-2.5">
            <p className="text-xs font-semibold text-[#C7E7A4]">
              {isEn ? 'By Perquin de León' : 'Por Perquin de León'}
            </p>
            <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#102C46]">
              <span className="text-xs font-bold text-slate-200 inline-flex items-center gap-1.5">
                <Globe className="w-4 h-4 text-[#C7E7A4]" aria-hidden="true" />
                <span>{isEn ? 'Language' : 'Idioma'}</span>
              </span>
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setLang('es')}
                  aria-pressed={!isEn}
                  className={`min-h-[40px] px-3 rounded-lg text-xs font-extrabold cursor-pointer ${
                    !isEn ? 'bg-[#2B7A55] text-white' : 'text-slate-300'
                  }`}
                >
                  ES
                </button>
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  aria-pressed={isEn}
                  className={`min-h-[40px] px-3 rounded-lg text-xs font-extrabold cursor-pointer ${
                    isEn ? 'bg-[#2B7A55] text-white' : 'text-slate-300'
                  }`}
                >
                  EN
                </button>
              </div>
            </div>
          </div>
        )}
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
