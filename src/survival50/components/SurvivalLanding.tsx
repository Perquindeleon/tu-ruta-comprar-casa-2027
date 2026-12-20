import React from 'react';
import {
  CheckCircle2,
  ArrowRight,
  Lock,
  FileText,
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
      <section className="tool-cover">
        <div className="wrap">
          <span className="kicker">{copy.landing.eyebrow}</span>
          <h1>{copy.landing.headline}</h1>
          <p>{copy.landing.subtitle}</p>
          <div className="actions justify-center">
            <button className="primary" onClick={onStartPlan}>{copy.landing.ctaPrimary}<ArrowRight size={18}/></button>
            <button className="secondary" onClick={scrollToSteps}>{copy.landing.ctaSecondary}</button>
          </div>
        </div>
      </section>
      <div className="wrap benefits">
          {/* Benefits Card */}
          <div className="text-left">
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


          {/* Privacy Guarantee Box */}
          <div className="flex items-start gap-3">
            <Lock className="w-5 h-5 text-emerald-800 shrink-0 mt-1" />
            <div className="text-sm sm:text-base text-slate-700 leading-relaxed">
              <strong className="block text-emerald-800 mb-1">
                {copy.landing.privacyNoteTitle}
              </strong>
              <span>{copy.landing.privacyNote}</span>
            </div>
          </div>

      </div>
      {/* 6-Step Overview Section */}
      <section
        id="plan50-steps-preview"
        className="max-w-5xl mx-auto py-8 px-4 sm:px-6 lg:px-8"
      >
        <div className="text-center mb-6">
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
              className="border-t border-slate-300 pt-4"
            >
              <div className="float-left mr-3 text-emerald-800 font-bold text-lg">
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
