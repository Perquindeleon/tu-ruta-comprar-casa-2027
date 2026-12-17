import React from 'react';
import { Activity, RefreshCw } from 'lucide-react';
import type { Ruta55Language, SyncDiagnostics } from '../types';
import { PrivateStatsDashboard } from './PrivateStatsDashboard';

interface TechnicalDiagnosticPanelProps {
  diagnostics?: SyncDiagnostics;
  lang: Ruta55Language;
  isLoading: boolean;
  onForceRefresh: () => void;
}

export const TechnicalDiagnosticPanel: React.FC<
  TechnicalDiagnosticPanelProps
> = ({ diagnostics, lang, isLoading, onForceRefresh }) => {
  const isEn = lang === 'en';
  if (!diagnostics) return null;

  const formattedDate = diagnostics.lastSyncAt
    ? new Date(diagnostics.lastSyncAt).toLocaleString(
        isEn ? 'en-US' : 'es-ES'
      )
    : isEn
      ? 'Not synced yet'
      : 'Sin sincronizar';

  const metrics = [
    {
      label: isEn ? 'Sheets connection' : 'Conexión Google Sheets',
      value: diagnostics.connectionState,
    },
    {
      label: isEn ? 'Architecture' : 'Arquitectura',
      value: diagnostics.architecture,
    },
    {
      label: isEn ? 'Last sync' : 'Última sincronización',
      value: formattedDate,
    },
    {
      label: isEn ? 'Sync duration' : 'Duración',
      value: `${diagnostics.syncDurationMs} ms`,
    },
    {
      label: isEn ? 'Programs received' : 'Programas recibidos',
      value: String(diagnostics.rawProgramsReceived),
    },
    {
      label: isEn ? 'Unique programs' : 'Programas únicos',
      value: String(diagnostics.uniqueProgramsCount),
    },
    {
      label: isEn ? 'Drafts' : 'Borradores',
      value: String(diagnostics.draftsCount),
    },
    {
      label: isEn ? 'Approved' : 'Aprobados',
      value: String(diagnostics.approvedCount),
    },
    {
      label: isEn ? 'Sources' : 'Fuentes',
      value: String(diagnostics.sourcesCount),
    },
    {
      label: isEn ? 'Locations' : 'Ubicaciones',
      value: String(diagnostics.locationsCount),
    },
    {
      label: isEn ? 'Incomplete records' : 'Registros incompletos',
      value: String(diagnostics.incompleteRecordsCount),
    },
    {
      label: isEn ? 'Duplicates detected' : 'Duplicados detectados',
      value: String(diagnostics.duplicatesDetected),
    },
    {
      label: isEn ? 'Cache status' : 'Estado del caché',
      value: diagnostics.cacheStatus,
    },
    {
      label: isEn ? 'Immigration profiles (count)' : 'Perfiles migratorios',
      value: String(diagnostics.immigrationProfilesCount),
    },
    {
      label: isEn ? 'Rejected rows' : 'Filas rechazadas',
      value: String(diagnostics.rejectedRowsCount ?? 0),
    },
    {
      label: isEn ? 'Missing relations' : 'Relaciones faltantes',
      value: String(diagnostics.missingRelationsCount ?? 0),
    },
    {
      label: isEn ? 'Missing sources' : 'Fuentes faltantes',
      value: String(diagnostics.missingSourcesCount ?? 0),
    },
  ];

  const statusEntries = diagnostics.statusBreakdown
    ? Object.entries(diagnostics.statusBreakdown).filter(([, count]) => (count ?? 0) > 0)
    : [];

  return (
    <section
      id="ruta55-diagnostic-panel"
      aria-labelledby="ruta55-diag-heading"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4"
    >
      <div className="bg-[#0C2339] text-white rounded-2xl border-2 border-[#F4AB24] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Activity className="w-5 h-5 text-[#F4AB24]" aria-hidden="true" />
            <h2
              id="ruta55-diag-heading"
              className="text-lg font-extrabold text-[#F4AB24]"
            >
              {isEn
                ? 'Private Technical Diagnostic Panel'
                : 'Panel Técnico Privado (Diagnóstico de Integración)'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onForceRefresh}
            disabled={isLoading}
            className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#F4AB24] hover:bg-[#e09b19] text-[#0C2339] text-sm font-extrabold cursor-pointer disabled:opacity-50"
          >
            <RefreshCw
              className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{isEn ? 'Re-sync Sheets' : 'Resincronizar datos'}</span>
          </button>
        </div>

        <dl className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5 text-xs">
          {metrics.map((m) => (
            <div
              key={m.label}
              className="bg-white/10 rounded-xl px-3 py-2 space-y-0.5"
            >
              <dt className="text-[#E8F4F1]/80 font-semibold">{m.label}</dt>
              <dd className="font-extrabold text-white truncate">{m.value}</dd>
            </div>
          ))}
        </dl>

        {statusEntries.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-bold text-[#E8F4F1]/90">
              {isEn ? 'Editorial status:' : 'Estados editoriales:'}
            </span>
            {statusEntries.map(([st, cnt]) => (
              <span
                key={st}
                className="px-2.5 py-1 rounded-full bg-white/10 text-white font-bold"
              >
                {st}: {cnt}
              </span>
            ))}
          </div>
        )}

        {diagnostics.validationErrors.length > 0 && (
          <div className="bg-rose-950/60 border border-rose-400/40 rounded-xl p-3 text-xs space-y-1">
            <p className="font-extrabold text-rose-200">
              {isEn
                ? `Validation errors (${diagnostics.validationErrors.length}):`
                : `Errores de validación (${diagnostics.validationErrors.length}):`}
            </p>
            <ul className="list-disc list-inside text-rose-100">
              {diagnostics.validationErrors.slice(0, 5).map((err, i) => (
                <li key={i}>{err}</li>
              ))}
            </ul>
          </div>
        )}
        <div className="bg-white rounded-2xl p-4 sm:p-5 text-[#0C2339]">
          <PrivateStatsDashboard lang={lang} />
        </div>
      </div>
    </section>
  );
};
