import React from 'react';
import { Home, Briefcase, ShieldCheck, Compass, ArrowRight, Sparkles } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface FreeToolsHubProps {
  onSelectCasa2027: () => void;
  onSelectRealtors: () => void;
  onSelectPlan50: () => void;
  onSelectRuta55?: () => void;
}

export const FreeToolsHub: React.FC<FreeToolsHubProps> = ({
  onSelectCasa2027,
  onSelectRealtors,
  onSelectPlan50,
  onSelectRuta55,
}) => {
  const { lang } = useLanguage();
  const isEn = lang === 'en';

  const handleSelectRuta55 = () => {
    if (onSelectRuta55) {
      onSelectRuta55();
      return;
    }
    if (typeof window !== 'undefined') {
      window.history.pushState(null, '', '/tu-ruta-55');
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  };

  const cards = [
    {
      id: 'casa-2027',
      icon: Home,
      badge: isEn ? 'Homebuyers • US' : 'Compradores • EE. UU.',
      title: isEn ? 'Buy Your Home in 2027' : 'Tu Ruta para Comprar Casa en 2027',
      description: isEn
        ? 'Readiness assessment, true PITI + HOA mortgage calculator, Florida builder incentives, and instant PDF plan.'
        : 'Diagnóstico de preparación, calculadora real PITI + HOA, incentivos en Florida y plan en PDF al instante.',
      cta: isEn ? 'Explore 2027 Roadmap' : 'Ir a Comprar Casa 2027',
      onClick: onSelectCasa2027,
      accent: 'border-[#2B7A55]/40 hover:border-[#2B7A55]',
      iconBg: 'bg-[#F1F9EC] text-[#2B7A55]',
      btnClass: 'bg-[#2B7A55] hover:bg-[#36986A] text-white',
    },
    {
      id: 'realtor-portal',
      icon: Briefcase,
      badge: isEn ? 'For Realtors • B2B' : 'Para Realtors • Servicios',
      title: isEn ? 'Realtor Web & Content Portal' : 'Web y Contenido para Realtors',
      description: isEn
        ? 'Request a custom landing page and short-form video strategy tailored to your real estate brand and market.'
        : 'Solicita tu propuesta personalizada de miniweb inmobiliaria, guiones y estrategia de reels para tus redes.',
      cta: isEn ? 'Request My Proposal' : 'Solicitar mi Propuesta',
      onClick: onSelectRealtors,
      accent: 'border-[#D5AD57]/50 hover:border-[#D5AD57]',
      iconBg: 'bg-amber-50 text-amber-800',
      btnClass: 'bg-[#102C46] hover:bg-[#1C4368] text-white',
    },
    {
      id: 'plan-50',
      icon: ShieldCheck,
      badge: isEn ? 'New • 50+ Protection' : 'Nuevo • Plan 50+',
      title: isEn
        ? 'Financial Survival Plan After 50'
        : 'Plan de Supervivencia Financiera después de los 50',
      description: isEn
        ? 'Calculate how long your family could live without your salary and download your personalized protection PDF.'
        : 'Calcula cuánto tiempo vivirías sin tu salario, detecta vulnerabilidades y descarga tu plan personalizado en PDF.',
      cta: isEn ? 'Create My Free Plan' : 'Crear mi Plan Gratuito',
      onClick: onSelectPlan50,
      accent: 'border-emerald-500/60 hover:border-emerald-600 ring-1 ring-emerald-500/20',
      iconBg: 'bg-emerald-100 text-emerald-800',
      btnClass: 'bg-gradient-to-r from-[#2B7A55] to-emerald-600 hover:brightness-110 text-white',
    },
    {
      id: 'tu-ruta-55',
      icon: Compass,
      badge: isEn ? 'NEW • BENEFITS & AID' : 'NUEVO · AYUDAS Y BENEFICIOS',
      title: isEn ? 'Your Path 55+' : 'Tu Ruta 55+',
      description: isEn
        ? 'Discover assistance programs for food, housing, prescription drugs, energy bills, retirement and more. Explore resources based on your age and location.'
        : 'Descubre ayudas para alimentos, vivienda, medicamentos, electricidad, retiro y mucho más. Busca las opciones disponibles según tu edad y lugar de residencia.',
      cta: isEn ? 'Find my benefits' : 'Encontrar mis ayudas',
      onClick: handleSelectRuta55,
      accent: 'border-[#006A64]/60 hover:border-[#006A64] ring-1 ring-[#006A64]/20',
      iconBg: 'bg-[#E8F4F1] text-[#006A64]',
      btnClass: 'bg-[#006A64] hover:bg-[#0C2339] text-white',
    },
  ];

  return (
    <section
      id="herramientas-gratuitas"
      aria-labelledby="free-tools-hub-heading"
      className="bg-white border-b border-slate-200 pt-10 pb-20 sm:py-12 px-4 sm:px-6 lg:px-8"
    >
      <div className="max-w-7xl mx-auto">
        <div className="text-center max-w-3xl mx-auto mb-8">
          <div className="inline-flex items-center space-x-2 bg-[#F1F9EC] border border-[#C7E7A4] text-[#2B7A55] px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              {isEn ? 'Free Financial Tools • Perquin de León' : 'Herramientas Financieras Gratuitas'}
            </span>
          </div>
          <h2
            id="free-tools-hub-heading"
            className="text-2xl sm:text-3xl font-extrabold text-[#102C46] tracking-tight"
          >
            {isEn
              ? 'Choose the tool or service you need today'
              : 'Elige la herramienta o servicio que necesitas hoy'}
          </h2>
          <p className="mt-2 text-sm sm:text-base text-slate-600">
            {isEn
              ? 'Four specialized paths: 2027 homebuying, custom web & content for realtors, financial survival planning after 50, and 55+ assistance directory.'
              : 'Cuatro rutas especializadas: compra de vivienda 2027, web y contenido para realtors, supervivencia financiera después de los 50 y directorio de ayudas 55+.'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.id}
                className={`h-full bg-[#F8FAFC] rounded-2xl p-6 border-2 ${card.accent} shadow-xs transition-all flex flex-col justify-between`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-4">
                    {card.id === 'tu-ruta-55' ? (
                      <img
                        src="/ruta55-logo.png"
                        alt="Tu Ruta 55+"
                        className="h-10 w-auto max-w-[170px] object-contain shrink-0"
                        decoding="async"
                      />
                    ) : (
                      <div className={`w-11 h-11 rounded-xl ${card.iconBg} flex items-center justify-center shrink-0`}>
                        <Icon className="w-6 h-6" />
                      </div>
                    )}
                    <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-700">
                      {card.badge}
                    </span>
                  </div>
                  <h3 className="text-lg sm:text-xl font-extrabold text-[#102C46] mb-2 leading-snug">
                    {card.title}
                  </h3>
                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed mb-6">
                    {card.description}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={card.onClick}
                  className={`w-full min-h-[46px] inline-flex items-center justify-center space-x-2 px-4 py-3 rounded-xl text-sm font-bold shadow-xs transition-all cursor-pointer ${card.btnClass}`}
                >
                  <span>{card.cta}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
