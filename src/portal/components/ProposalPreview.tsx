import React from 'react';
import {
  Calendar,
  CheckCircle2,
  Clapperboard,
  Clock,
  DollarSign,
  FileText,
  Info,
  LayoutTemplate,
  ListChecks,
  Palette,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Target,
  Users,
} from 'lucide-react';
import type { ProjectStatus, ProposalStructuredContent } from '../types';
import {
  PROJECT_STATUS_LABELS,
  extractHexColor,
  formatPortalDate,
} from '../utils/proposalSchema';

export interface ProposalPreviewMeta {
  requestCode: string;
  marca: string;
  clientName?: string;
  status: ProjectStatus;
  version?: number;
  createdAt?: string;
  statedProjectBudget?: string;
}

export interface ProposalPreviewProps {
  content: ProposalStructuredContent;
  projectMeta: ProposalPreviewMeta;
}

export const ProposalPreview: React.FC<ProposalPreviewProps> = ({
  content,
  projectMeta,
}) => {
  const versionLabel = projectMeta.version
    ? `v${projectMeta.version}`
    : 'Borrador';
  const statusLabel = PROJECT_STATUS_LABELS[projectMeta.status];

  return (
    <article
      aria-label="Vista previa de propuesta"
      className="proposal-print-surface bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-8 space-y-6 text-slate-800"
    >
      {/* Encabezado de propuesta */}
      <header className="print-avoid-break border-b border-slate-200 pb-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-[#102C46] text-[#C7E7A4]">
              {projectMeta.requestCode} · {versionLabel}
            </span>
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-[#F1F9EC] text-[#2B7A55] border border-[#C7E7A4]">
              {statusLabel}
            </span>
          </div>
          <span className="text-xs font-medium text-slate-500">
            {formatPortalDate(projectMeta.createdAt)}
          </span>
        </div>

        <div className="space-y-2">
          <p className="text-xs uppercase tracking-wider font-bold text-[#2B7A55]">
            Proyecto: {projectMeta.marca}
            {projectMeta.clientName ? ` · ${projectMeta.clientName}` : ''}
          </p>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#102C46] leading-snug">
            {content.title}
          </h2>
          <p className="text-base font-semibold text-[#2B7A55] bg-[#F1F9EC] border border-[#C7E7A4] rounded-xl px-4 py-3">
            “{content.headline}”
          </p>
        </div>

        <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
          {content.summary}
        </p>
      </header>

      {/* Público y Posicionamiento */}
      <section className="print-avoid-break grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl bg-[#F8FAFC] border border-slate-200 p-4 space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#102C46]">
            <Users className="w-4 h-4 text-[#2B7A55]" />
            <span>Público objetivo</span>
          </div>
          <p className="text-sm text-slate-700 leading-relaxed">
            {content.audience}
          </p>
        </div>

        <div className="rounded-xl bg-[#F8FAFC] border border-slate-200 p-4 space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#102C46]">
            <Target className="w-4 h-4 text-[#2B7A55]" />
            <span>Posicionamiento</span>
          </div>
          <p className="text-sm text-slate-700 leading-relaxed">
            {content.positioning}
          </p>
        </div>
      </section>

      {/* Dirección Visual: 3 colores */}
      <section className="print-avoid-break space-y-3">
        <h3 className="flex items-center gap-2 text-base font-extrabold text-[#102C46]">
          <Palette className="w-4 h-4 text-[#2B7A55]" />
          <span>Dirección visual (3 colores propuestos)</span>
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {content.colors.map((colorLabel, idx) => {
            const hex = extractHexColor(colorLabel);
            return (
              <div
                key={`${idx}-${colorLabel}`}
                className="flex items-center gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3"
              >
                <span
                  aria-hidden="true"
                  className="w-9 h-9 rounded-lg border border-slate-300 shrink-0 shadow-inner"
                  style={{
                    backgroundColor: hex ?? '#102C46',
                  }}
                />
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Color {idx + 1}
                  </p>
                  <p className="text-xs sm:text-sm font-semibold text-[#102C46] break-words">
                    {colorLabel}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Ficha diagnóstica: hechos vs pendientes */}
      <section className="print-avoid-break grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl border border-[#C7E7A4] bg-[#F1F9EC]/70 p-4 space-y-2.5">
          <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#102C46]">
            <CheckCircle2 className="w-4 h-4 text-[#2B7A55]" />
            <span>Hechos confirmados</span>
          </h3>
          <ul className="space-y-1.5 text-sm text-slate-700">
            {content.sections.facts.map((fact, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="text-[#2B7A55] font-bold mt-0.5">•</span>
                <span>{fact}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 space-y-2.5">
          <h3 className="flex items-center gap-2 text-sm font-extrabold text-amber-950">
            <Clock className="w-4 h-4 text-amber-700" />
            <span>Pendientes por confirmar</span>
          </h3>
          {content.sections.pending.length > 0 ? (
            <ul className="space-y-1.5 text-sm text-amber-950">
              {content.sections.pending.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-amber-700 font-bold mt-0.5">•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-amber-900">
              No hay pendientes críticos registrados para esta versión.
            </p>
          )}
        </div>
      </section>

      {/* Esquema de miniweb */}
      <section className="space-y-3">
        <h3 className="flex items-center gap-2 text-base font-extrabold text-[#102C46]">
          <LayoutTemplate className="w-4 h-4 text-[#2B7A55]" />
          <span>Esquema de miniweb propuesta</span>
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {content.sections.pageOutline.map((item, idx) => (
            <div
              key={idx}
              className="print-avoid-break rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5 space-y-1"
            >
              <p className="text-sm font-bold text-[#102C46]">{item.section}</p>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                {item.purpose}
              </p>
              {item.notes && (
                <p className="text-xs text-[#2B7A55] font-medium pt-0.5">
                  Nota: {item.notes}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Plan de Reels */}
      <section className="space-y-3">
        <h3 className="flex items-center gap-2 text-base font-extrabold text-[#102C46]">
          <Clapperboard className="w-4 h-4 text-[#2B7A55]" />
          <span>Plan de contenido (Reels)</span>
        </h3>
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-[#102C46] text-white text-left">
              <tr>
                <th className="px-4 py-3 font-bold text-xs uppercase tracking-wider">
                  Pieza
                </th>
                <th className="px-4 py-3 font-bold text-xs uppercase tracking-wider">
                  Gancho inicial
                </th>
                <th className="px-4 py-3 font-bold text-xs uppercase tracking-wider">
                  Desarrollo y acción
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {content.reels.map((reel, idx) => (
                <tr key={idx} className="print-table-row align-top">
                  <td className="px-4 py-3 font-bold text-[#102C46] whitespace-pre-line">
                    {reel.title}
                  </td>
                  <td className="px-4 py-3 text-slate-700 whitespace-pre-line">
                    {reel.hook}
                  </td>
                  <td className="px-4 py-3 text-slate-700 whitespace-pre-line">
                    {reel.description}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Guion de muestra y Caption */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="print-avoid-break rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-2">
          <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#102C46]">
            <FileText className="w-4 h-4 text-[#2B7A55]" />
            <span>Guion de muestra completo</span>
          </h3>
          <p className="text-xs sm:text-sm text-slate-700 whitespace-pre-line leading-relaxed">
            {content.sections.sampleScript}
          </p>
        </div>

        <div className="print-avoid-break rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-2">
          <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#102C46]">
            <Sparkles className="w-4 h-4 text-[#2B7A55]" />
            <span>Caption de muestra</span>
          </h3>
          <p className="text-xs sm:text-sm text-slate-700 whitespace-pre-line leading-relaxed">
            {content.sections.sampleCaption}
          </p>
        </div>
      </section>

      {/* Alcance y Calendario */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="print-avoid-break rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
          <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#102C46]">
            <ListChecks className="w-4 h-4 text-[#2B7A55]" />
            <span>Alcance incluido</span>
          </h3>
          <ul className="space-y-1.5 text-sm text-slate-700">
            {content.scope.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="text-[#2B7A55] font-bold mt-0.5">✓</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="print-avoid-break rounded-xl border border-slate-200 bg-white p-4 space-y-3">
          <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#102C46]">
            <Calendar className="w-4 h-4 text-[#2B7A55]" />
            <span>Calendario e hitos</span>
          </h3>
          <p className="text-xs sm:text-sm font-medium text-[#2B7A55] bg-[#F1F9EC] border border-[#C7E7A4] rounded-lg px-3 py-2">
            {content.schedule.startCondition}
          </p>
          <ul className="divide-y divide-slate-100 text-sm">
            {content.schedule.milestones.map((m, idx) => (
              <li
                key={idx}
                className="py-2 flex items-center justify-between gap-3"
              >
                <span className="font-semibold text-[#102C46]">{m.name}</span>
                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 shrink-0">
                  {m.timing}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Honorarios formales (fees) separados del presupuesto declarado */}
      <section className="print-avoid-break space-y-3">
        <div className="rounded-xl border-2 border-[#2B7A55]/30 bg-[#F1F9EC]/60 p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-base font-extrabold text-[#102C46]">
              <DollarSign className="w-4 h-4 text-[#2B7A55]" />
              <span>Honorarios y condiciones de la propuesta</span>
            </h3>
            <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-extrabold bg-[#102C46] text-[#C7E7A4]">
              {content.fees.pilotPrice} ({content.fees.currency})
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="rounded-lg bg-white border border-slate-200 p-3">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                Condiciones de pago
              </p>
              <p className="text-slate-700">{content.fees.paymentTerms}</p>
            </div>
            <div className="rounded-lg bg-white border border-slate-200 p-3">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                Gastos externos por separado
              </p>
              <p className="text-slate-700">{content.fees.externalCosts}</p>
            </div>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            {content.fees.note}
          </p>
        </div>

        {projectMeta.statedProjectBudget && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm text-amber-950 space-y-1">
              <p className="font-bold">
                Presupuesto referencial expresado en el cuestionario:{' '}
                {projectMeta.statedProjectBudget}
              </p>
              <p className="text-xs text-amber-900">
                Dato orientativo capturado en la solicitud inicial; se muestra
                separado de los honorarios formales (fees) y no constituye tarifa
                acordada.
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Exclusiones, Responsabilidades y Revisiones */}
      <section className="print-avoid-break grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-2.5">
          <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#102C46]">
            <ShieldAlert className="w-4 h-4 text-amber-600" />
            <span>Fuera de alcance (Exclusiones)</span>
          </h3>
          <ul className="space-y-1.5 text-sm text-slate-700">
            {content.exclusions.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="text-amber-600 font-bold mt-0.5">•</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-3">
          <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#102C46]">
            <RefreshCw className="w-4 h-4 text-[#2B7A55]" />
            <span>Revisiones acordadas</span>
          </h3>
          <p className="text-sm text-slate-700 leading-relaxed">
            {content.revisions}
          </p>
        </div>
      </section>

      <section className="print-avoid-break grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#102C46]">
            Aportes de la clienta
          </h4>
          <ul className="space-y-1.5 text-sm text-slate-700">
            {content.responsibilities.client.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="text-[#2B7A55] font-bold mt-0.5">•</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#102C46]">
            Responsabilidades de Perquin
          </h4>
          <ul className="space-y-1.5 text-sm text-slate-700">
            {content.responsibilities.perquin.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="text-[#102C46] font-bold mt-0.5">•</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </article>
  );
};

export default ProposalPreview;
