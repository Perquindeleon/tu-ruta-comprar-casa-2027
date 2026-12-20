import React from 'react';
import { ArrowRight, Calculator, CheckCircle2, ShieldCheck, Sparkles } from 'lucide-react';
import { getAppConfig } from '../data/config';
import { useLanguage } from '../context/LanguageContext';

interface HeroProps {
  onNavigate: (id: string) => void;
  onStartDiagnostic: () => void;
  onGoToCalculator: () => void;
  onGoToFloridaIncentives?: () => void;
}

export const Hero: React.FC<HeroProps> = ({ onNavigate, onStartDiagnostic, onGoToCalculator, onGoToFloridaIncentives }) => {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const appConfig = getAppConfig(lang);

  return (
    <div>
      <section className="tool-cover">
        <div className="wrap">
          <span className="kicker">{isEn ? 'Independent educational tool' : 'Herramienta educativa independiente'}</span>
          <h1>{isEn ? 'Are you ready to buy your next home?' : '¿Estás preparado para comprar tu próxima casa?'}</h1>
          <p>{isEn ? 'Set your budget, understand the real costs and find out what you need to take the next step.' : 'Calcula tu presupuesto, conoce los gastos reales y descubre qué necesitas para dar el próximo paso.'}</p>
          <div className="actions justify-center">
            <button className="primary" onClick={onGoToCalculator}><Calculator size={19}/>{isEn ? 'Calculate what I can afford' : 'Calcular cuánto puedo pagar'}</button>
            <button className="secondary" onClick={onStartDiagnostic}>{isEn ? 'Check if I’m ready' : 'Evaluar si estoy preparado'}<ArrowRight size={18}/></button>
          </div>
          {/* Feature Badges */}
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs sm:text-sm text-white font-medium border-t border-slate-700 mt-6 pt-5 max-w-3xl mx-auto">
            <div className="flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-amber-400" />
              <span>{isEn ? '100% Free & No Sign-Up Required' : '100% Gratuito y Sin Registro'}</span>
            </div>
            <div className="flex items-center space-x-2">
              <ShieldCheck className="w-4 h-4 text-amber-400" />
              <span>{isEn ? '100% Private: Stored Only on Your Device' : '100% Privado: Se Guarda Solo en tu Dispositivo'}</span>
            </div>
            <div className="flex items-center space-x-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>{isEn ? 'Instant PDF Download' : 'Descarga en PDF al Instante'}</span>
            </div>
          </div>

        </div>
      </section>
      <nav className="shortcuts wrap" aria-label={isEn ? 'Quick links' : 'Accesos directos'}>
        <button onClick={() => onNavigate('checklist')}>{isEn ? 'Buying process' : 'Proceso de compra'}</button>
        <button onClick={() => onNavigate('cierre')}>{isEn ? 'Closing costs' : 'Gastos de cierre'}</button>
        <button onClick={() => onNavigate('asistencia')}>{isEn ? 'Buyer assistance' : 'Ayudas para compradores'}</button>
        <button onClick={onGoToFloridaIncentives}>{isEn ? 'Florida builder incentives' : 'Incentivos de constructoras en Florida'}</button>
        <button onClick={() => onNavigate('preguntas')}>{isEn ? 'FAQs' : 'Preguntas frecuentes'}</button>
        <button onClick={() => onNavigate('biblioteca')}>{isEn ? 'Resources' : 'Recursos'}</button>
      </nav>
      <details className="buyer-group">
        <summary>{isEn ? 'Five steps to prepare for a home purchase' : 'Cinco pasos para preparar tu compra'}</summary>
        <p className="text-center px-5 italic">{appConfig.slogan} — {appConfig.brandName}</p>
      {/* Five Steps Roadmap Section on Clean Light Background (High Contrast) */}
      <div className="bg-slate-100 border-b border-slate-200 py-6 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#102C46]">
              {isEn ? 'Getting ready to buy' : 'Preparación para la compra'}
            </h2>
            <p className="text-slate-700 text-sm sm:text-base mt-2 font-medium max-w-2xl mx-auto">
              {isEn
                ? 'A clear, structured roadmap to take control of your finances before signing any contract.'
                : 'Una ruta clara y estructurada para que tomes el control de tus finanzas antes de firmar cualquier contrato.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-200/90 text-slate-800 hover:shadow-md transition-shadow">
              <div className="w-9 h-9 rounded-lg bg-[#102C46] text-[#C7E7A4] flex items-center justify-center font-bold text-sm mb-3">
                1
              </div>
              <h3 className="font-bold text-base text-[#102C46] mb-1.5">
                {isEn ? 'Assessment' : 'Diagnóstico'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                {isEn
                  ? 'Evaluate your credit starting point, savings, and optimal timeline to buy.'
                  : 'Evalúa tu punto de partida crediticio, tus ahorros y el plazo óptimo para comprar.'}
              </p>
            </div>

            <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-200/90 text-slate-800 hover:shadow-md transition-shadow">
              <div className="w-9 h-9 rounded-lg bg-[#2B7A55] text-white flex items-center justify-center font-bold text-sm mb-3">
                2
              </div>
              <h3 className="font-bold text-base text-[#102C46] mb-1.5">
                {isEn ? 'True Cost' : 'Costo Real'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                {isEn
                  ? 'Calculate your full monthly payment (PITI + HOA) and total cash needed to close.'
                  : 'Calcula el pago mensual completo (PITI + HOA) y el efectivo real necesario para cerrar.'}
              </p>
            </div>

            <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-200/90 text-slate-800 hover:shadow-md transition-shadow">
              <div className="w-9 h-9 rounded-lg bg-[#D5AD57] text-[#102C46] flex items-center justify-center font-bold text-sm mb-3">
                3
              </div>
              <h3 className="font-bold text-base text-[#102C46] mb-1.5">
                {isEn ? 'Checklist' : 'Checklist'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                {isEn
                  ? '38 tasks across 4 stages from today until you get the keys.'
                  : '38 tareas divididas en 4 etapas desde hoy hasta la entrega de llaves.'}
              </p>
            </div>

            <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-200/90 text-slate-800 hover:shadow-md transition-shadow">
              <div className="w-9 h-9 rounded-lg bg-[#102C46] text-[#C7E7A4] flex items-center justify-center font-bold text-sm mb-3">
                4
              </div>
              <h3 className="font-bold text-base text-[#102C46] mb-1.5">
                {isEn ? 'Assistance' : 'Asistencia'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                {isEn
                  ? 'Find official government programs (HUD, FHA, VA, USDA, and state agencies).'
                  : 'Localiza programas oficiales del gobierno (HUD, FHA, VA, USDA y agencias estatales).'}
              </p>
            </div>

            <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-200/90 text-slate-800 hover:shadow-md transition-shadow">
              <div className="w-9 h-9 rounded-lg bg-[#2B7A55] text-[#C7E7A4] flex items-center justify-center font-bold text-sm mb-3">
                5
              </div>
              <h3 className="font-bold text-base text-[#102C46] mb-1.5">
                {isEn ? 'PDF Plan' : 'Plan en PDF'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                {isEn
                  ? 'Generate your full report with your numbers, questions for pros, and official links.'
                  : 'Genera tu informe completo con tus números, preguntas para profesionales y recursos.'}
              </p>
            </div>
          </div>
        </div>
      </div>
      </details>
    </div>
  );
};
