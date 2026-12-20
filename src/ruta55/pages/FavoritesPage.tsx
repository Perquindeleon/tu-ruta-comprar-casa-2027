import React, { useEffect, useState } from 'react';
import { Bell, Bookmark, CheckSquare, Download, Printer, Search, Square, Trash2 } from 'lucide-react';
import { RUTA55_CATEGORIES, US_JURISDICTIONS } from '../data/config';
import { useMiRutaTasks } from '../hooks/useMiRutaTasks';
import { Ruta55Translations } from '../i18n/translations';
import { MI_RUTA_TASK_KEYS } from '../services/miRutaService';
import {
  MiRutaTaskKey,
  ProgramRecord,
  Ruta55Language,
} from '../types';
import { downloadMiRutaPdf } from '../utils/ruta55Pdf';
import { recordAnonymousMetric } from '../services/searchTelemetry';
import { ProgramCard } from '../components/ProgramCard';

interface FavoritesPageProps {
  t: Ruta55Translations;
  lang: Ruta55Language;
  selectedJurisdiction?: string;
  favoritePrograms: ProgramRecord[];
  favoriteIds: string[];
  onToggleFavorite: (programId: string) => void;
  onClearAll: () => void;
  onOpenDetail: (programId: string) => void;
  onBrowsePrograms: () => void;
  showAlertsForm?: boolean;
}

export const FavoritesPage: React.FC<FavoritesPageProps> = ({
  t,
  lang,
  selectedJurisdiction,
  favoritePrograms,
  favoriteIds,
  onToggleFavorite,
  onClearAll,
  onOpenDetail,
  onBrowsePrograms,
  showAlertsForm = true,
}) => {
  const isEn = lang === 'en';
  const { progressMap, toggleTask, getTasksForProgram, countCompletedForPrograms } =
    useMiRutaTasks();

  const [alertPrefs, setAlertPrefs] = useState<{
    jurisdiction: string;
    category: string;
    changeType: string;
  }>(() => {
    if (typeof window === 'undefined') {
      return { jurisdiction: '', category: '', changeType: '' };
    }
    try {
      const saved = window.localStorage.getItem('ruta55_local_alert_prefs');
      return saved
        ? (JSON.parse(saved) as { jurisdiction: string; category: string; changeType: string })
        : { jurisdiction: '', category: '', changeType: '' };
    } catch {
      return { jurisdiction: '', category: '', changeType: '' };
    }
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem('ruta55_local_alert_prefs', JSON.stringify(alertPrefs));
    } catch {
      // ignore storage errors
    }
  }, [alertPrefs]);
  const progress = countCompletedForPrograms(
    favoritePrograms.map((p) => p.programId)
  );
  const progressPct =
    progress.total > 0
      ? Math.round((progress.completed / progress.total) * 100)
      : 0;

  const taskLabels: Record<MiRutaTaskKey, { es: string; en: string }> = {
    review_requirements: { es: 'Revisar requisitos', en: 'Review requirements' },
    gather_documents: { es: 'Reunir documentos', en: 'Gather documents' },
    contact_agency: { es: 'Contactar a la agencia', en: 'Contact the agency' },
    complete_application: { es: 'Completar solicitud', en: 'Complete application' },
    follow_up: { es: 'Dar seguimiento', en: 'Follow up' },
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      {/* Saved programs section */}
      <section aria-labelledby="ruta55-favorites-title" className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1
              id="ruta55-favorites-title"
              className="text-2xl sm:text-3xl font-extrabold text-[#0C2339]"
            >
              {isEn ? 'My Benefits Path' : 'Mi Ruta de Ayudas'}
            </h1>
            <p className="mt-1 text-base text-[#486375]">{t.favorites.subtitle}</p>
            <p className="mt-1 text-sm font-semibold text-[#006A64]">
              {t.favorites.privacyNote}
            </p>
          </div>

          {favoriteIds.length > 0 && (
            <div className="ruta55-no-print flex flex-wrap gap-2.5">
              {favoritePrograms.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      recordAnonymousMetric({ type: 'pdf_download' });
                      downloadMiRutaPdf(favoritePrograms, lang, progressMap, selectedJurisdiction);
                    }}
                    className="min-h-[48px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#006A64] hover:bg-[#0C2339] text-white text-sm font-extrabold cursor-pointer"
                  >
                    <Download className="w-4 h-4" aria-hidden="true" />
                    <span>{isEn ? 'Download PDF Plan' : 'Descargar PDF'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => typeof window !== 'undefined' && window.print()}
                    className="min-h-[48px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#0C2339]/25 bg-white text-[#0C2339] text-sm font-bold cursor-pointer"
                  >
                    <Printer className="w-4 h-4" aria-hidden="true" />
                    <span>{isEn ? 'Print' : 'Imprimir'}</span>
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={onClearAll}
                className="min-h-[48px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#0C2339]/25 bg-white hover:bg-rose-50 text-[#0C2339] text-sm font-bold cursor-pointer"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
                <span>{t.favorites.clearAll}</span>
              </button>
            </div>
          )}
        </div>

        {favoriteIds.length > favoritePrograms.length && (
          <div
            role="status"
            className="rounded-2xl bg-[#FFF8E6] border border-[#F4AB24]/50 p-4 text-sm text-[#0C2339] flex flex-wrap items-center justify-between gap-3"
          >
            <p className="font-semibold">
              {isEn
                ? `${favoriteIds.length - favoritePrograms.length} saved program(s) are currently suspended, closed, or under editorial review and are hidden from active recommendations.`
                : `${favoriteIds.length - favoritePrograms.length} programa(s) guardado(s) figuran actualmente como suspendidos, cerrados o en revisión editorial y no se muestran en las recomendaciones activas.`}
            </p>
          </div>
        )}

        {favoritePrograms.length > 0 && (
          <div className="bg-white rounded-2xl border border-[#0C2339]/15 p-4 space-y-2">
            <div className="flex items-center justify-between text-sm font-extrabold">
              <span className="text-[#0C2339]">
                {isEn ? 'Your action plan progress' : 'Progreso de tu plan de acción'}
              </span>
              <span className="text-[#006A64]">
                {progress.completed}/{progress.total} ({progressPct}%)
              </span>
            </div>
            <div className="w-full h-3 rounded-full bg-[#0C2339]/10 overflow-hidden">
              <div
                className="h-full bg-[#006A64] rounded-full transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {favoritePrograms.length === 0 ? (
          <div className="bg-white rounded-2xl border-2 border-[#0C2339]/10 p-8 text-center space-y-4">
            <Bookmark className="w-10 h-10 text-[#006A64] mx-auto" aria-hidden="true" />
            <h2 className="text-xl font-extrabold text-[#0C2339]">
              {t.favorites.emptyTitle}
            </h2>
            <p className="text-base text-[#486375] max-w-xl mx-auto">
              {t.favorites.emptyBody}
            </p>
            <button
              type="button"
              onClick={onBrowsePrograms}
              className="min-h-[50px] inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#006A64] hover:bg-[#0C2339] text-white text-base font-extrabold cursor-pointer"
            >
              <Search className="w-5 h-5" aria-hidden="true" />
              <span>{t.favorites.browseButton}</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {favoritePrograms.map((program) => {
              const tasks = getTasksForProgram(program.programId);
              return (
                <div key={program.programId} className="space-y-3">
                  <ProgramCard
                    selectedJurisdiction={selectedJurisdiction}
                    program={program}
                    t={t}
                    lang={lang}
                    isFavorite={favoriteIds.includes(program.programId)}
                    onToggleFavorite={onToggleFavorite}
                    onOpenDetail={onOpenDetail}
                  />
                  <div className="bg-white rounded-2xl border border-[#0C2339]/15 p-4 space-y-2.5">
                    <p className="text-sm font-extrabold text-[#0C2339]">
                      {isEn ? 'Action checklist:' : 'Lista de tareas:'}
                    </p>
                    <ul className="space-y-1.5">
                      {MI_RUTA_TASK_KEYS.map((taskKey) => {
                        const checked = tasks[taskKey];
                        return (
                          <li key={taskKey}>
                            <button
                              type="button"
                              onClick={() => toggleTask(program.programId, taskKey)}
                              aria-pressed={checked}
                              className="w-full min-h-[42px] flex items-center gap-2.5 px-3 py-1.5 rounded-xl hover:bg-[#FAFBF8] text-left cursor-pointer"
                            >
                              {checked ? (
                                <CheckSquare
                                  className="w-5 h-5 text-[#006A64] shrink-0"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Square
                                  className="w-5 h-5 text-[#486375] shrink-0"
                                  aria-hidden="true"
                                />
                              )}
                              <span
                                className={`text-sm font-semibold ${
                                  checked
                                    ? 'line-through text-[#486375]'
                                    : 'text-[#0C2339]'
                                }`}
                              >
                                {isEn
                                  ? taskLabels[taskKey].en
                                  : taskLabels[taskKey].es}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Voluntary Local Alert Preferences Preview (hidden in Launch Mode A) */}
      {showAlertsForm && (
        <section
          aria-labelledby="ruta55-alerts-title"
          className="bg-white rounded-2xl border border-[#0C2339]/12 p-6 sm:p-8 shadow-xs space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2.5 text-[#006A64]">
            <Bell className="w-5 h-5" aria-hidden="true" />
            <h2 id="ruta55-alerts-title" className="text-xl font-extrabold text-[#0C2339]">
              {t.favorites.alertsTitle}
            </h2>
          </div>
          <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-[#FAFBF8] border border-[#0C2339]/15 text-[#486375]">
            {isEn
              ? 'Alerts in preparation. No messages will be sent yet.'
              : 'Avisos en preparación. Aún no se enviarán mensajes.'}
          </span>
        </div>

        <p className="text-sm sm:text-base text-[#486375]">
          {isEn
            ? 'Save your optional local preferences on this device. No email address is collected in this phase.'
            : 'Guarda tus preferencias locales opcionales en este dispositivo. En esta fase no se solicitan correos electrónicos.'}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor="alert-pref-jur" className="block text-xs font-bold text-[#0C2339] mb-1">
              {isEn ? 'State or territory' : 'Estado o territorio'}
            </label>
            <select
              id="alert-pref-jur"
              value={alertPrefs.jurisdiction}
              onChange={(e) => setAlertPrefs((p) => ({ ...p, jurisdiction: e.target.value }))}
              className="w-full min-h-[44px] rounded-xl border border-[#0C2339]/20 bg-white px-3 text-sm text-[#0C2339]"
            >
              <option value="">{isEn ? 'All' : 'Todos'}</option>
              {US_JURISDICTIONS.map((j) => (
                <option key={j.code} value={j.code}>
                  {isEn ? j.labelEn : j.labelEs}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="alert-pref-cat" className="block text-xs font-bold text-[#0C2339] mb-1">
              {isEn ? 'Category' : 'Categoría'}
            </label>
            <select
              id="alert-pref-cat"
              value={alertPrefs.category}
              onChange={(e) => setAlertPrefs((p) => ({ ...p, category: e.target.value }))}
              className="w-full min-h-[44px] rounded-xl border border-[#0C2339]/20 bg-white px-3 text-sm text-[#0C2339]"
            >
              <option value="">{isEn ? 'Any category' : 'Cualquier categoría'}</option>
              {RUTA55_CATEGORIES.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {isEn ? c.labelEn : c.labelEs}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="alert-pref-type" className="block text-xs font-bold text-[#0C2339] mb-1">
              {isEn ? 'Type of update' : 'Tipo de cambio'}
            </label>
            <select
              id="alert-pref-type"
              value={alertPrefs.changeType}
              onChange={(e) => setAlertPrefs((p) => ({ ...p, changeType: e.target.value }))}
              className="w-full min-h-[44px] rounded-xl border border-[#0C2339]/20 bg-white px-3 text-sm text-[#0C2339]"
            >
              <option value="">{isEn ? 'All updates' : 'Todos los cambios'}</option>
              <option value="openings">{isEn ? 'New application openings' : 'Apertura de solicitudes'}</option>
              <option value="new_programs">{isEn ? 'Newly added programs' : 'Nuevas ayudas incorporadas'}</option>
              <option value="rule_changes">{isEn ? 'Important rule updates' : 'Cambios importantes de reglas'}</option>
            </select>
          </div>
        </div>

        {(alertPrefs.jurisdiction || alertPrefs.category || alertPrefs.changeType) && (
          <button
            type="button"
            onClick={() => setAlertPrefs({ jurisdiction: '', category: '', changeType: '' })}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl border border-[#0C2339]/20 text-xs font-bold text-[#0C2339] hover:bg-[#FAFBF8] cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isEn ? 'Clear preferences' : 'Borrar preferencias'}</span>
          </button>
        )}
        </section>
      )}
    </div>
  );
};
