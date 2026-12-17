import React, { useEffect, useState } from 'react';
import { BarChart3, Calendar, Download, RefreshCw } from 'lucide-react';
import type { Ruta55Language } from '../types';

interface StatsResponse {
  period: 'day' | 'week' | 'month';
  from: string;
  to: string;
  collectionActive: boolean;
  databaseConnected: boolean;
  privacyMinimized: boolean;
  dailySeries: Array<{
    date: string;
    visits: number;
    pdfDownloads: number;
    saves: number;
    officialClicks: number;
  }>;
  metrics: {
    visits: number;
    previousPeriodVisits?: number;
    growthPct?: number | null;
    confirmedSubscriptions?: number;
    pendingRequests?: number;
    topProgramsViewed: Record<string, number>;
    topCategoriesSearched: Record<string, number>;
    zeroResultCategories: Record<string, number>;
    selectedJurisdictions: Record<string, number>;
    programsSaved: Record<string, number>;
    pdfDownloads: number;
    officialAgencyClicks: Record<string, number>;
    advisorUsage: { started: number; completed: number };
    languageSplit: Record<string, number>;
    campaignSources: Record<string, number>;
  };
}

const SYNTHETIC_DEMO_STATS: StatsResponse = {
  period: 'week',
  from: '2026-12-09',
  to: '2026-12-15',
  collectionActive: false,
  databaseConnected: false,
  privacyMinimized: true,
  dailySeries: [
    { date: '2026-12-10', visits: 42, pdfDownloads: 8, saves: 14, officialClicks: 19 },
    { date: '2026-12-11', visits: 58, pdfDownloads: 11, saves: 21, officialClicks: 24 },
    { date: '2026-12-12', visits: 64, pdfDownloads: 15, saves: 23, officialClicks: 29 },
    { date: '2026-12-13', visits: 51, pdfDownloads: 9, saves: 17, officialClicks: 20 },
    { date: '2026-12-14', visits: 79, pdfDownloads: 18, saves: 28, officialClicks: 34 },
    { date: '2026-12-15', visits: 93, pdfDownloads: 22, saves: 35, officialClicks: 41 },
  ],
  metrics: {
    visits: 387,
    previousPeriodVisits: 310,
    growthPct: 25,
    confirmedSubscriptions: 42,
    pendingRequests: 7,
    topProgramsViewed: { SNAP: 124, MEDICARE: 98, RET: 71, SHIP: 54, LIFE: 40 },
    topCategoriesSearched: {
      alimentacion: 146,
      'medicare-medicaid': 112,
      'seguro-social-discapacidad': 68,
      'internet-telefonia': 41,
    },
    zeroResultCategories: { 'servicios-basicos': 29, 'reparaciones-accesibilidad': 18 },
    selectedJurisdictions: { FL: 241, PR: 118, NY: 16, TX: 12 },
    programsSaved: { SNAP: 48, MEDICARE: 39, RET: 27, SHIP: 24 },
    pdfDownloads: 83,
    officialAgencyClicks: { SNAP: 62, MEDICARE: 51, RET: 31, SHIP: 23 },
    advisorUsage: { started: 94, completed: 67 },
    languageSplit: { es: 312, en: 75 },
    campaignSources: { instagram_reel: 184, direct: 121, whatsapp_share: 54, youtube: 28 },
  },
};

function BarList({
  title,
  data,
  barColor = 'bg-[#006A64]',
}: {
  title: string;
  data: Record<string, number>;
  barColor?: string;
}) {
  const entries = Object.entries(data)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);
  const maxVal = entries.length > 0 ? Math.max(...entries.map(([, v]) => v), 1) : 1;

  return (
    <div className="rounded-xl bg-[#FAFBF8] border border-[#0C2339]/10 p-3.5 space-y-2">
      <p className="text-xs font-extrabold uppercase tracking-wider text-[#0C2339]">{title}</p>
      {entries.length === 0 ? (
        <p className="text-xs text-[#486375]">—</p>
      ) : (
        <div className="space-y-1.5">
          {entries.map(([key, val]) => (
            <div key={key} className="space-y-0.5">
              <div className="flex justify-between text-xs font-semibold text-[#0C2339]">
                <span className="truncate">{key}</span>
                <span>{val}</span>
              </div>
              <div className="h-2 rounded-full bg-[#0C2339]/10 overflow-hidden">
                <div
                  className={`h-full rounded-full ${barColor}`}
                  style={{ width: `${Math.round((val / maxVal) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export const PrivateStatsDashboard: React.FC<{ lang: Ruta55Language }> = ({ lang }) => {
  const isEn = lang === 'en';
  const [period, setPeriod] = useState<'day' | 'week' | 'month'>('week');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [useSynthetic, setUseSynthetic] = useState(false);
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [loading, setLoading] = useState(false);

  const loadStats = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ period });
      if (fromDate) params.set('from', fromDate);
      if (toDate) params.set('to', toDate);
      const res = await fetch(`/api/ruta55/stats?${params.toString()}`);
      if (res.ok) {
        setStats((await res.json()) as StatsResponse);
      }
    } catch {
      // ignore offline preview errors
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadStats();
  }, [period]);

  const activeData = useSynthetic ? SYNTHETIC_DEMO_STATS : stats;
  const maxDailyVisits = activeData?.dailySeries.length
    ? Math.max(...activeData.dailySeries.map((d) => d.visits), 1)
    : 1;

  return (
    <div className="pt-4 border-t border-[#0C2339]/15 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-[#006A64]" aria-hidden="true" />
          <h3 className="text-base sm:text-lg font-extrabold text-[#0C2339]">
            {isEn
              ? 'Private Aggregated Analytics (Zero PII)'
              : 'Estadísticas Privadas Agregadas (Sin datos personales)'}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setUseSynthetic((v) => !v)}
            className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-extrabold border cursor-pointer ${
              useSynthetic
                ? 'bg-[#F4AB24] text-[#0C2339] border-[#F4AB24]'
                : 'bg-white text-[#0C2339] border-[#0C2339]/20'
            }`}
          >
            {useSynthetic
              ? isEn
                ? 'Showing Synthetic Data'
                : 'Mostrando datos sintéticos'
              : isEn
                ? 'Preview Synthetic Charts'
                : 'Simular con datos sintéticos'}
          </button>

          <select
            aria-label={isEn ? 'Period' : 'Período'}
            value={period}
            onChange={(e) => setPeriod(e.target.value as 'day' | 'week' | 'month')}
            className="min-h-[38px] px-2.5 rounded-lg border border-[#0C2339]/20 bg-white text-xs font-bold text-[#0C2339]"
          >
            <option value="day">{isEn ? 'Day' : 'Día'}</option>
            <option value="week">{isEn ? 'Week (7d)' : 'Semana (7d)'}</option>
            <option value="month">{isEn ? 'Month (30d)' : 'Mes (30d)'}</option>
          </select>

          <div className="flex items-center gap-1 text-xs">
            <Calendar className="w-3.5 h-3.5 text-[#486375]" aria-hidden="true" />
            <input
              type="date"
              aria-label={isEn ? 'From date' : 'Desde'}
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="min-h-[38px] px-2 rounded-lg border border-[#0C2339]/20 bg-white text-xs text-[#0C2339]"
            />
            <input
              type="date"
              aria-label={isEn ? 'To date' : 'Hasta'}
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="min-h-[38px] px-2 rounded-lg border border-[#0C2339]/20 bg-white text-xs text-[#0C2339]"
            />
          </div>

          <button
            type="button"
            onClick={() => void loadStats()}
            disabled={loading}
            className="min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0C2339] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{isEn ? 'Refresh' : 'Consultar'}</span>
          </button>

          {activeData && (
            <button
              type="button"
              onClick={() => {
                const rows: string[] = [
                  'section,key,value',
                  `summary,visits,${activeData.metrics.visits}`,
                  `summary,growth_pct,${activeData.metrics.growthPct ?? ''}`,
                  `summary,confirmed_subscriptions,${activeData.metrics.confirmedSubscriptions ?? 0}`,
                  `summary,pending_requests,${activeData.metrics.pendingRequests ?? 0}`,
                  `summary,pdf_downloads,${activeData.metrics.pdfDownloads}`,
                  ...activeData.dailySeries.map(
                    (d) => `daily_visits,${d.date},${d.visits}`
                  ),
                  ...Object.entries(activeData.metrics.topProgramsViewed).map(
                    ([k, v]) => `program_view,${k},${v}`
                  ),
                  ...Object.entries(activeData.metrics.topCategoriesSearched).map(
                    ([k, v]) => `category_search,${k},${v}`
                  ),
                  ...Object.entries(activeData.metrics.selectedJurisdictions).map(
                    ([k, v]) => `jurisdiction,${k},${v}`
                  ),
                  ...Object.entries(activeData.metrics.zeroResultCategories).map(
                    ([k, v]) => `zero_result_category,${k},${v}`
                  ),
                ];
                const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `ruta55-stats-${activeData.from}-${activeData.to}.csv`;
                a.click();
                URL.revokeObjectURL(url);
              }}
              className="min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#006A64]/30 bg-[#E8F4F1] text-[#006A64] text-xs font-extrabold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isEn ? 'Export CSV' : 'Exportar CSV'}</span>
            </button>
          )}
        </div>
      </div>

      {activeData && (
        <>
          <div className="flex flex-wrap gap-2 text-xs font-bold">
            <span
              className={`px-2.5 py-1 rounded-full ${
                activeData.collectionActive
                  ? 'bg-emerald-100 text-emerald-900'
                  : 'bg-amber-100 text-amber-900'
              }`}
            >
              {activeData.collectionActive
                ? isEn
                  ? 'Collection: ACTIVE'
                  : 'Recopilación real: ACTIVA'
                : isEn
                  ? 'Collection: DISABLED (pending privacy approval)'
                  : 'Recopilación real: DESACTIVADA (pendiente aprobación privacidad)'}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-[#E8F4F1] text-[#006A64]">
              {isEn ? `Window: ${activeData.from} → ${activeData.to}` : `Rango: ${activeData.from} → ${activeData.to}`}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="rounded-xl bg-[#FAFBF8] border border-[#0C2339]/10 p-3">
              <p className="text-[11px] font-bold text-[#486375] uppercase">
                {isEn ? 'Visits' : 'Visitas'}
              </p>
              <p className="text-xl font-extrabold text-[#0C2339]">{activeData.metrics.visits}</p>
              {activeData.metrics.growthPct !== null && activeData.metrics.growthPct !== undefined && (
                <p className="text-[11px] font-bold text-[#006A64]">
                  {activeData.metrics.growthPct >= 0 ? '+' : ''}
                  {activeData.metrics.growthPct}% {isEn ? 'vs prev' : 'vs ant.'}
                </p>
              )}
            </div>
            <div className="rounded-xl bg-[#FAFBF8] border border-[#0C2339]/10 p-3">
              <p className="text-[11px] font-bold text-[#486375] uppercase">
                {isEn ? 'PDF Downloads' : 'Descargas PDF'}
              </p>
              <p className="text-xl font-extrabold text-[#006A64]">
                {activeData.metrics.pdfDownloads}
              </p>
            </div>
            <div className="rounded-xl bg-[#FAFBF8] border border-[#0C2339]/10 p-3">
              <p className="text-[11px] font-bold text-[#486375] uppercase">
                {isEn ? 'Confirmed Alerts' : 'Suscripciones'}
              </p>
              <p className="text-xl font-extrabold text-[#0C2339]">
                {activeData.metrics.confirmedSubscriptions ?? 0}
              </p>
            </div>
            <div className="rounded-xl bg-[#FAFBF8] border border-[#0C2339]/10 p-3">
              <p className="text-[11px] font-bold text-[#486375] uppercase">
                {isEn ? 'Pending Requests' : 'Solicitudes pend.'}
              </p>
              <p className="text-xl font-extrabold text-[#0C2339]">
                {activeData.metrics.pendingRequests ?? 0}
              </p>
            </div>
            <div className="rounded-xl bg-[#FAFBF8] border border-[#0C2339]/10 p-3">
              <p className="text-[11px] font-bold text-[#486375] uppercase">
                {isEn ? 'Advisor (Start / Done)' : 'Orientador (Inicio / Fin)'}
              </p>
              <p className="text-xl font-extrabold text-[#0C2339]">
                {activeData.metrics.advisorUsage.started} / {activeData.metrics.advisorUsage.completed}
              </p>
            </div>
            <div className="rounded-xl bg-[#FAFBF8] border border-[#0C2339]/10 p-3">
              <p className="text-[11px] font-bold text-[#486375] uppercase">
                {isEn ? 'Language ES / EN' : 'Idioma ES / EN'}
              </p>
              <p className="text-xl font-extrabold text-[#0C2339]">
                {activeData.metrics.languageSplit.es ?? 0} / {activeData.metrics.languageSplit.en ?? 0}
              </p>
            </div>
          </div>

          {activeData.dailySeries.length > 0 && (
            <div className="rounded-xl bg-[#FAFBF8] border border-[#0C2339]/10 p-4 space-y-2">
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#0C2339]">
                {isEn ? 'Daily Visits Trend' : 'Tendencia diaria de visitas'}
              </p>
              <div className="flex items-end gap-2 h-28 pt-2">
                {activeData.dailySeries.map((pt) => (
                  <div key={pt.date} className="flex-1 flex flex-col items-center gap-1">
                    <span className="text-[10px] font-bold text-[#0C2339]">{pt.visits}</span>
                    <div
                      className="w-full max-w-[36px] rounded-t-md bg-[#006A64]"
                      style={{
                        height: `${Math.max(8, Math.round((pt.visits / maxDailyVisits) * 76))}px`,
                      }}
                    />
                    <span className="text-[10px] text-[#486375]">{pt.date.slice(5)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <BarList
              title={isEn ? 'Top Programs Viewed' : 'Programas más consultados'}
              data={activeData.metrics.topProgramsViewed}
            />
            <BarList
              title={isEn ? 'Top Categories Searched' : 'Categorías más buscadas'}
              data={activeData.metrics.topCategoriesSearched}
              barColor="bg-[#0C2339]"
            />
            <BarList
              title={isEn ? 'States / Territories' : 'Estados y territorios'}
              data={activeData.metrics.selectedJurisdictions}
              barColor="bg-[#F4AB24]"
            />
            <BarList
              title={isEn ? 'Zero-Result Categories' : 'Sin resultados (categorías)'}
              data={activeData.metrics.zeroResultCategories}
              barColor="bg-amber-600"
            />
            <BarList
              title={isEn ? 'Saved & Official Clicks' : 'Guardados y clics oficiales'}
              data={activeData.metrics.officialAgencyClicks}
            />
            <BarList
              title={isEn ? 'Campaign Sources' : 'Procedencia de campañas'}
              data={activeData.metrics.campaignSources}
              barColor="bg-[#0C2339]"
            />
          </div>
        </>
      )}
    </div>
  );
};
