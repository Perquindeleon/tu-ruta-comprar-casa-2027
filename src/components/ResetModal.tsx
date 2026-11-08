import React from 'react';
import { RotateCcw, Trash2, Sparkles, X, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface ResetModalProps {
  isOpen: boolean;
  onClose: () => void;
  onResetWithFloridaDefaults: () => void;
  onResetToBlank: () => void;
}

export const ResetModal: React.FC<ResetModalProps> = ({
  isOpen,
  onClose,
  onResetWithFloridaDefaults,
  onResetToBlank,
}) => {
  const { lang } = useLanguage();
  const isEn = lang === 'en';

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div 
        className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden transform transition-all animate-in fade-in duration-200"
        role="dialog"
        aria-modal="true"
        aria-labelledby="reset-modal-title"
      >
        {/* Header */}
        <div className="bg-[#102C46] px-6 py-4 flex items-center justify-between text-white border-b border-slate-700">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#2B7A55] flex items-center justify-center text-[#C7E7A4]">
              <RotateCcw className="w-4 h-4" />
            </div>
            <div>
              <h3 id="reset-modal-title" className="text-base font-bold text-white leading-tight">
                {isEn ? 'Start New Simulation' : 'Nueva Simulación / Reiniciar'}
              </h3>
              <span className="text-[11px] text-[#C7E7A4] font-medium block">
                {isEn ? '100% private: stored only on your device' : '100% privado: guardado solo en tu dispositivo'}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close dialog' : 'Cerrar ventana'}
            className="text-slate-300 hover:text-white p-1 rounded-lg hover:bg-[#1C4368] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5">
          <div className="flex items-start space-x-3 p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-950">
            <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              <strong className="block font-bold mb-0.5">
                {isEn ? 'Clean restart for your next client or calculation:' : 'Reinicio limpio para atender a un nuevo cliente o cálculo:'}
              </strong>
              {isEn
                ? 'This will clear all questionnaire responses, interactive checklist boxes, and reset the calculator. Your device memory (localStorage) will be purged.'
                : 'Esta acción borrará todas las respuestas del diagnóstico, las casillas de tu checklist y reiniciará la calculadora. Se limpiará la memoria local de tu dispositivo.'}
            </div>
          </div>

          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            {isEn
              ? 'Choose how you want to start your new simulation:'
              : 'Selecciona cómo deseas comenzar tu nueva simulación:'}
          </p>

          <div className="space-y-3">
            {/* Option 1: Florida Defaults (Recommended) */}
            <button
              type="button"
              onClick={onResetWithFloridaDefaults}
              className="w-full text-left p-4 rounded-xl border-2 border-[#2B7A55] bg-[#F1F9EC] hover:bg-[#e4f3dc] transition-all group flex items-start space-x-3.5 shadow-xs cursor-pointer"
            >
              <div className="p-2.5 bg-[#2B7A55] text-white rounded-lg group-hover:scale-105 transition-transform shrink-0">
                <Sparkles className="w-5 h-5 text-[#C7E7A4]" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-sm text-[#102C46]">
                    {isEn ? 'Reset with Realistic Florida Estimates' : 'Reiniciar con Estimados Típicos de Florida'}
                  </span>
                  <span className="text-[10px] uppercase font-black bg-[#2B7A55] text-white px-2 py-0.5 rounded-full">
                    {isEn ? 'Recommended' : 'Recomendado'}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1 leading-snug">
                  {isEn
                    ? 'Clears assessment & checklist. Pre-loads $400k home with 5% down, 6.75% rate, Florida property tax (~1.2%), insurance (~$220/mo), PMI, and HOA fees ($120/mo).'
                    : 'Limpia cuestionario y checklist. Carga vivienda de $400k con 5% pronto, tasa 6.75%, impuestos FL (~1.2%), seguro (~$220/mes), PMI y HOA ($120/mes).'}
                </p>
              </div>
            </button>

            {/* Option 2: Completely Blank */}
            <button
              type="button"
              onClick={onResetToBlank}
              className="w-full text-left p-4 rounded-xl border border-slate-300 hover:border-red-400 bg-white hover:bg-red-50/50 transition-all group flex items-start space-x-3.5 shadow-2xs cursor-pointer"
            >
              <div className="p-2.5 bg-slate-100 group-hover:bg-red-100 text-slate-600 group-hover:text-red-700 rounded-lg group-hover:scale-105 transition-transform shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <span className="font-bold text-sm text-slate-900 group-hover:text-red-900 block">
                  {isEn ? 'Wipe Everything Completely Blank ($0)' : 'Borrar Todo a Cero (Completamente en Blanco)'}
                </span>
                <p className="text-xs text-slate-500 mt-1 leading-snug">
                  {isEn
                    ? 'Purges all inputs to $0 so you or your client can fill every field manually from scratch.'
                    : 'Deja todos los valores numéricos en $0 para ingresar todo manualmente desde cero.'}
                </p>
              </div>
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-slate-50 px-6 py-3.5 flex justify-end items-center space-x-3 border-t border-slate-200">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs sm:text-sm font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-200/60 rounded-lg transition-colors cursor-pointer"
          >
            {isEn ? 'Cancel' : 'Cancelar'}
          </button>
        </div>
      </div>
    </div>
  );
};
