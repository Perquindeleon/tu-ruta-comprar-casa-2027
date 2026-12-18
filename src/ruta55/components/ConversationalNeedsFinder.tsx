import React from 'react';
import {
  Briefcase,
  CheckCircle2,
  Compass,
  HeartHandshake,
  HeartPulse,
  Home,
  Pill,
  ShieldCheck,
  Sparkles,
  Utensils,
  Zap,
} from 'lucide-react';
import type { Ruta55Language } from '../types';

export interface ConversationalNeedOption {
  id: string;
  labelEs: string;
  labelEn: string;
  hintEs: string;
  hintEn: string;
  categorySlugs: string[];
  icon: React.ComponentType<{ className?: string }>;
  isAll?: boolean;
}

export const CONVERSATIONAL_NEEDS: ConversationalNeedOption[] = [
  {
    id: 'food',
    labelEs: 'Alimentos.',
    labelEn: 'Food & groceries.',
    hintEs: 'SNAP, PAN, despensas y nutrición',
    hintEn: 'SNAP, PAN, food pantries & nutrition',
    categorySlugs: ['alimentacion'],
    icon: Utensils,
  },
  {
    id: 'housing',
    labelEs: 'Vivienda.',
    labelEn: 'Housing.',
    hintEs: 'Alquiler, propietarios e impuestos',
    hintEn: 'Rent, homeowners & property taxes',
    categorySlugs: ['alquiler-vivienda', 'propietarios', 'impuestos-propiedad'],
    icon: Home,
  },
  {
    id: 'meds',
    labelEs: 'Medicamentos.',
    labelEn: 'Medications.',
    hintEs: 'Recetas, visión, audición y dental',
    hintEn: 'Prescriptions, vision, hearing & dental',
    categorySlugs: ['medicamentos-vision-dental'],
    icon: Pill,
  },
  {
    id: 'electricity',
    labelEs: 'Electricidad.',
    labelEn: 'Electricity & utilities.',
    hintEs: 'Luz, agua, gas y calefacción',
    hintEn: 'Power, water, gas & heating',
    categorySlugs: ['servicios-basicos'],
    icon: Zap,
  },
  {
    id: 'retirement',
    labelEs: 'Ingresos durante el retiro.',
    labelEn: 'Retirement income.',
    hintEs: 'Seguro Social, SSI y créditos fiscales',
    hintEn: 'Social Security, SSI & tax credits',
    categorySlugs: ['seguro-social-discapacidad', 'creditos-fiscales'],
    icon: ShieldCheck,
  },
  {
    id: 'medical',
    labelEs: 'Cobertura médica.',
    labelEn: 'Medical coverage.',
    hintEs: 'Medicare, Medicaid y Plan Vital',
    hintEn: 'Medicare, Medicaid & Plan Vital',
    categorySlugs: ['medicare-medicaid'],
    icon: HeartPulse,
  },
  {
    id: 'caregiver',
    labelEs: 'Cuidado de familiares.',
    labelEn: 'Family caregiving.',
    hintEs: 'Cuidadores y asistencia en el hogar',
    hintEn: 'Caregivers & in-home support',
    categorySlugs: ['cuidadores-familiares', 'cuidado-hogar'],
    icon: HeartHandshake,
  },
  {
    id: 'jobs',
    labelEs: 'Empleo.',
    labelEn: 'Employment.',
    hintEs: 'Trabajo, capacitación y 55+',
    hintEn: 'Jobs, training & 55+ programs',
    categorySlugs: ['empleo-capacitacion'],
    icon: Briefcase,
  },
  {
    id: 'all',
    labelEs: 'Todas las opciones.',
    labelEn: 'All options.',
    hintEs: 'Explorar todo el directorio',
    hintEn: 'Explore the entire directory',
    categorySlugs: [],
    icon: Compass,
    isAll: true,
  },
];

interface ConversationalNeedsFinderProps {
  lang: Ruta55Language;
  selectedNeedIds: string[];
  matchingCount: number;
  hasProgramsData: boolean;
  onToggleNeed: (need: ConversationalNeedOption) => void;
  onStartAssistant: () => void;
  onViewResults: () => void;
}

export const ConversationalNeedsFinder: React.FC<
  ConversationalNeedsFinderProps
> = ({
  lang,
  selectedNeedIds,
  matchingCount,
  hasProgramsData,
  onToggleNeed,
  onStartAssistant,
  onViewResults,
}) => {
  const isEn = lang === 'en';

  return (
    <section
      aria-labelledby="ruta55-conversational-heading"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10"
    >
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#0C2339]/10 pb-5">
          <div className="space-y-1.5">
            <span className="text-xs font-extrabold uppercase tracking-widest text-[#006A64]">
              {isEn ? 'My 55+ Benefits Checkup' : 'Mi chequeo de beneficios 55+'}
            </span>
            <h2
              id="ruta55-conversational-heading"
              className="text-2xl sm:text-3xl font-extrabold text-[#0C2339]"
            >
              {isEn
                ? 'What is on your mind right now?'
                : '¿Qué te preocupa en este momento?'}
            </h2>
            <p className="text-base text-[#486375]">
              {isEn
                ? 'Choose one or more areas — I will guide you to the right programs.'
                : 'Elige una o varias áreas y te orientaremos paso a paso.'}
            </p>
          </div>

          <button
            type="button"
            onClick={onStartAssistant}
            className="min-h-[50px] shrink-0 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[#0C2339] hover:bg-[#006A64] text-[#F4AB24] text-base font-extrabold transition-colors cursor-pointer"
          >
            <Sparkles className="w-5 h-5" aria-hidden="true" />
            <span>
              {isEn
                ? 'Start guided assistant'
                : 'Iniciar orientador paso a paso'}
            </span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {CONVERSATIONAL_NEEDS.map((need) => {
            const Icon = need.icon;
            const isSelected = selectedNeedIds.includes(need.id);
            return (
              <button
                key={need.id}
                type="button"
                onClick={() => onToggleNeed(need)}
                aria-pressed={isSelected}
                className={`min-h-[68px] text-left px-4 py-3.5 rounded-2xl transition-all flex items-center gap-3.5 cursor-pointer ${
                  isSelected
                    ? 'bg-[#006A64] text-white shadow-sm ring-2 ring-[#F4AB24]'
                    : 'bg-white hover:bg-[#E8F4F1]/65 text-[#0C2339] border border-[#0C2339]/10'
                }`}
              >
                <span
                  className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                    isSelected
                      ? 'bg-[#F4AB24] text-[#0C2339]'
                      : 'bg-[#E8F4F1] text-[#006A64]'
                  }`}
                >
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block text-base font-extrabold leading-snug">
                    {isEn ? need.labelEn : need.labelEs}
                  </span>
                  <span
                    className={`block text-sm mt-0.5 leading-snug ${
                      isSelected ? 'text-[#E8F4F1]' : 'text-[#486375]'
                    }`}
                  >
                    {isEn ? need.hintEn : need.hintEs}
                  </span>
                </span>
                {isSelected && (
                  <CheckCircle2
                    className="w-5 h-5 text-[#F4AB24] shrink-0"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>

        {selectedNeedIds.length > 0 && hasProgramsData && (
          <div className="ruta55-animate-in flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#E8F4F1] rounded-2xl p-4">
            <p className="text-base font-bold text-[#0C2339]">
              {isEn
                ? `${matchingCount} verified programs match your selection.`
                : `${matchingCount} programas coinciden con tu selección.`}
            </p>
            <button
              type="button"
              onClick={onViewResults}
              className="min-h-[48px] px-6 py-2.5 rounded-xl bg-[#F4AB24] hover:bg-[#e09b19] text-[#0C2339] font-extrabold cursor-pointer transition-colors"
            >
              {isEn ? 'See matching options' : 'Ver opciones para mí →'}
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
