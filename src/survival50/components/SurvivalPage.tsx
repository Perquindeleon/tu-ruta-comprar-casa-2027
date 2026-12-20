import React, { useEffect, useState } from 'react';
import { BrandHeader, BrandFooter } from '../../components/Brand';
import { useLanguage } from '../../context/LanguageContext';
import { getSurvival50Copy } from '../i18n';
import { SurvivalLanding } from './SurvivalLanding';
import { SurvivalQuestionnaire } from './SurvivalQuestionnaire';

interface SurvivalPageProps {
  onBackToHome: () => void;
}

export const SurvivalPage: React.FC<SurvivalPageProps> = ({ onBackToHome: _onBackToHome }) => {
  const { lang } = useLanguage();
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
    <div className="finance-page min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900">
      <BrandHeader tool="finance" onHome={_onBackToHome} onStart={() => {
        setView('landing');
        window.scrollTo(0, 0);
      }}>
        <button onClick={() => { setView('landing'); window.scrollTo(0, 0); }}>{isEn ? 'Overview' : 'Resumen'}</button>
        <button onClick={() => { setView('questionnaire'); window.scrollTo(0, 0); }}>{isEn ? 'My assessment' : 'Mi diagnóstico'}</button>
        <a href="/mi-historia">{isEn ? 'My story' : 'Mi historia'}</a>
      </BrandHeader>
      <main id="inicio" className="flex-1">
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
      <BrandFooter/>
    </div>
  );
};

export default SurvivalPage;
