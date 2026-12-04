import React from 'react';
import {
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  Lock,
  FileText,
  Clock,
  AlertCircle,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { getSurvival50Copy } from '../i18n';

interface SurvivalLandingProps {
  onStartPlan: () => void;
}

export const SurvivalLanding: React.FC<SurvivalLandingProps> = ({ onStartPlan }) => {
  const { lang } = useLanguage();
  const copy = getSurvival50Copy(lang);

  const scrollToSteps = () => {
    const el = document.getElementById('plan50-steps-preview');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="bg-[#F8FAFC]">
      {/* High-contrast Hero Banner */}
      <section className="relative bg-gradient-to-b from-[#102C46] to-[#0B1E30] text-white pt-10 pb-14 sm:pt-14 sm:pb-20 px-4 sm:px-6 lg:px-8 overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-6xl h-80 bg-gradient-to-r from-[#2B7A55]/20 via-[#C7E7A4]/10 to-transparent blur-3xl pointer-events-none" />

        <div className="max-w-4xl mx-auto relative z-10 text-center">
          <div className="inline-flex items-center space-x-2 bg-[#1C4368] border border-[#C7E7A4]/40 px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold text-[#C7E7A4] mb-6 shadow-sm">
            <ShieldCheck className="w-4 h-4 text-[#D5AD57]" />
            <span>{copy.landing.eyebrow}</span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white mb-6 leading-tight">
            {copy.landing.headline}
          </h1>

          <p className="max-w-3xl mx-auto text-lg sm:text-xl text-slate-100 mb-8 leading-relaxed">
            {copy.landing.subtitle}
          </p>

          {/* Benefits Card */}
          <div className="max-w-2xl mx-auto bg-white text-slate-900 rounded-2xl p-6 sm:p-8 shadow-xl text-left border border-slate-200 mb-8">
            <h2 className="text-lg sm:text-xl font-extrabold text-[#102C46] mb-4 flex items-center space-x-2">
              <FileText className="w-5 h-5 text-[#2B7A55] shrink-0" />
              <span>{copy.landing.benefitsTitle}</span>
            </h2>
            <ul className="space-y-3">
              {copy.landing.benefits.map((benefit, index) => (
                <li key={index} className="flex items-start space-x-3 text-base sm:text-lg text-slate-800 font-medium">
                  <CheckCircle2 className="w-6 h-6 text-[#2B7A55] shrink-0 mt-0.5" />
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Primary & Secondary CTAs */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-8">
            <button
              type="button"
              onClick={onStartPlan}
              className="w-full sm:w-auto min-h-[52px] inline-flex items-center justify-center space-x-3 bg-[#2B7A55] hover:bg-[#36986A] text-white px-8 py-4 rounded-xl text-lg font-bold shadow-lg shadow-[#2B7A55]/30 transition-all transform hover:-translate-y-0.5 focus:outline-none focus:ring-4 focus:ring-[#C7E7A4] cursor-pointer"
            >
              <span>{copy.landing.ctaPrimary}</span>
              <ArrowRight className="w-5 h-5 text-[#C7E7A4]" />
            </button>

            <button
              type="button"
              onClick={scrollToSteps}
              className="w-full sm:w-auto min-h-[52px] inline-flex items-center justify-center space-x-2 bg-white/10 hover:bg-white/20 text-white border border-white/30 px-6 py-4 rounded-xl text-base sm:text-lg font-semibold transition-all focus:outline-none focus:ring-4 focus:ring-slate-300 cursor-pointer"
            >
              <Clock className="w-5 h-5 text-[#D5AD57]" />
              <span>{copy.landing.ctaSecondary}</span>
            </button>
          </div>

          {/* Privacy Guarantee Box */}
          <div className="max-w-3xl mx-auto bg-[#163654]/90 border border-[#C7E7A4]/30 rounded-xl p-4 sm:p-5 text-left flex items-start space-x-3">
            <Lock className="w-5 h-5 text-[#C7E7A4] shrink-0 mt-1" />
            <div className="text-sm sm:text-base text-slate-100 leading-relaxed">
              <strong className="block text-[#C7E7A4] mb-1">
                {copy.landing.privacyNoteTitle}
              </strong>
              <span>{copy.landing.privacyNote}</span>
            </div>
          </div>
        </div>
      </section>

      {/* 6-Step Overview Section */}
      <section
        id="plan50-steps-preview"
        className="max-w-5xl mx-auto py-12 sm:py-16 px-4 sm:px-6 lg:px-8"
      >
        <div className="text-center mb-10">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#102C46] mb-3">
            {copy.questionnairePreview.title}
          </h2>
          <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto">
            {copy.questionnairePreview.subtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {copy.questionnairePreview.steps.map((step) => (
            <div
              key={step.number}
              className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs hover:border-[#2B7A55] transition-colors"
            >
              <div className="w-10 h-10 rounded-full bg-[#102C46] text-[#C7E7A4] font-extrabold text-lg flex items-center justify-center mb-4">
                {step.number}
              </div>
              <h3 className="text-lg font-bold text-[#102C46] mb-2">{step.title}</h3>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                {step.description}
              </p>
            </div>
          ))}
        </div>

        {/* Educational Disclaimer */}
        <div className="mt-10 bg-amber-50 border border-amber-200 rounded-xl p-4 sm:p-5 flex items-start space-x-3 text-sm sm:text-base text-amber-950">
          <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <p>{copy.landing.disclaimer}</p>
        </div>
      </section>
    </div>
  );
};
