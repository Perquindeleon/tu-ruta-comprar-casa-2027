import React from 'react';
import { Scale, X } from 'lucide-react';
import type { Ruta55Translations } from '../i18n/translations';
import type { ProgramRecord, Ruta55Language } from '../types';

interface ProgramComparatorProps {
  programs: ProgramRecord[];
  t: Ruta55Translations;
  lang: Ruta55Language;
  onRemove: (programId: string) => void;
  onClear: () => void;
  onOpenDetail: (programId: string) => void;
}

export const ProgramComparator: React.FC<ProgramComparatorProps> = ({
  programs,
  t,
  lang,
  onRemove,
  onClear,
  onOpenDetail,
}) => {
  const isEn = lang === 'en';
  if (programs.length === 0) return null;

  const rows: Array<{
    label: string;
    render: (p: ProgramRecord) => string;
  }> = [
    {
      label: isEn ? 'Benefit type' : 'Tipo de beneficio',
      render: (p) => p.funding[0]?.benefitType || t.detail.no,
    },
    {
      label: isEn ? 'Age' : 'Edad',
      render: (p) =>
        p.eligibility?.ageGuide ||
        (p.minAge !== null ? `${p.minAge}+` : t.detail.needsConfirmation),
    },
    {
      label: isEn ? 'Key requirements' : 'Requisitos principales',
      render: (p) =>
        (isEn
          ? p.eligibility?.criteriaEn || p.eligibility?.criteriaEs
          : p.eligibility?.criteriaEs) || t.detail.needsConfirmation,
    },
    {
      label: isEn ? 'Frequency' : 'Frecuencia',
      render: (p) =>
        (isEn
          ? p.funding[0]?.valueFrequencyEn || p.funding[0]?.valueFrequencyEs
          : p.funding[0]?.valueFrequencyEs) || t.cards.unconfirmedFrequency,
    },
    {
      label: isEn ? 'Availability' : 'Disponibilidad',
      render: (p) => t.availability[p.availabilityStatus],
    },
    {
      label: isEn ? 'Documents' : 'Documentos',
      render: (p) => p.eligibility?.prepareEs || t.detail.needsConfirmation,
    },
    {
      label: isEn ? 'Application channel' : 'Canal de solicitud',
      render: (p) =>
        (isEn ? p.firstStepEn || p.firstStepEs : p.firstStepEs) ||
        t.detail.needsConfirmation,
    },
    {
      label: isEn ? 'Responsible agency' : 'Entidad responsable',
      render: (p) =>
        p.funding[0]?.responsible ||
        p.locations[0]?.areaOrAgency ||
        t.detail.needsConfirmation,
    },
  ];

  return (
    <section
      aria-labelledby="ruta55-compare-heading"
      className="bg-white rounded-3xl border-2 border-[#006A64]/40 p-5 sm:p-6 shadow-sm space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-[#006A64]">
          <Scale className="w-6 h-6" aria-hidden="true" />
          <h3
            id="ruta55-compare-heading"
            className="text-xl font-extrabold text-[#0C2339]"
          >
            {isEn
              ? `Compare programs (${programs.length}/3)`
              : `Comparador de ayudas (${programs.length}/3)`}
          </h3>
        </div>
        <button
          type="button"
          onClick={onClear}
          className="min-h-[44px] px-4 py-2 rounded-xl border border-[#0C2339]/20 text-sm font-bold text-[#0C2339] cursor-pointer"
        >
          {isEn ? 'Close comparison' : 'Cerrar comparación'}
        </button>
      </div>

      {/* Desktop comparison table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b-2 border-[#0C2339]/15">
              <th className="py-3 pr-4 text-sm font-extrabold text-[#486375] w-48">
                {isEn ? 'Criteria' : 'Criterio'}
              </th>
              {programs.map((p) => (
                <th key={p.programId} className="py-3 px-4 align-top">
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenDetail(p.programId)}
                      className="text-base font-extrabold text-[#006A64] hover:underline text-left cursor-pointer"
                    >
                      {p.nameOfficial}
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemove(p.programId)}
                      aria-label={isEn ? 'Remove' : 'Quitar'}
                      className="p-1 rounded-lg hover:bg-slate-100 cursor-pointer shrink-0"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#0C2339]/10 text-sm">
            {rows.map((row) => (
              <tr key={row.label}>
                <th className="py-3 pr-4 font-extrabold text-[#0C2339] align-top">
                  {row.label}
                </th>
                {programs.map((p) => (
                  <td
                    key={p.programId}
                    className="py-3 px-4 text-[#486375] align-top"
                  >
                    {row.render(p)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile collapsible cards */}
      <div className="md:hidden space-y-3">
        {programs.map((p) => (
          <details
            key={p.programId}
            open
            className="rounded-2xl border border-[#0C2339]/15 bg-[#FAFBF8] p-4"
          >
            <summary className="font-extrabold text-[#0C2339] cursor-pointer flex items-center justify-between gap-2">
              <span>{p.nameOfficial}</span>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  onRemove(p.programId);
                }}
                aria-label={isEn ? 'Remove' : 'Quitar'}
                className="p-1.5 rounded-lg bg-white border border-[#0C2339]/15"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </summary>
            <dl className="mt-3 space-y-2 text-sm">
              {rows.map((row) => (
                <div key={row.label}>
                  <dt className="font-bold text-[#0C2339]">{row.label}</dt>
                  <dd className="text-[#486375]">{row.render(p)}</dd>
                </div>
              ))}
            </dl>
          </details>
        ))}
      </div>
    </section>
  );
};
