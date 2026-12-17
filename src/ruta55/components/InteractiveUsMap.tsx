import React, { useMemo, useState } from 'react';
import { geoAlbersUsa, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import statesTopology from 'us-atlas/states-10m.json';
import { AlertCircle, MapPin, RotateCcw, Search, ZoomIn, ZoomOut } from 'lucide-react';
import { US_JURISDICTIONS } from '../data/config';
import type { DirectoryMode, ProgramRecord, Ruta55Language } from '../types';
import {
  filterVisiblePrograms,
  getJurisdictionCoverageStatus,
  programMatchesJurisdiction,
  type CoverageLevel,
} from '../utils/filterEngine';
import { resolveJurisdictionFromZip } from '../utils/zipLookup';

const FIPS_TO_CODE: Record<string, string> = {
  '01': 'AL', '02': 'AK', '04': 'AZ', '05': 'AR', '06': 'CA',
  '08': 'CO', '09': 'CT', '10': 'DE', '11': 'DC', '12': 'FL',
  '13': 'GA', '15': 'HI', '16': 'ID', '17': 'IL', '18': 'IN',
  '19': 'IA', '20': 'KS', '21': 'KY', '22': 'LA', '23': 'ME',
  '24': 'MD', '25': 'MA', '26': 'MI', '27': 'MN', '28': 'MS',
  '29': 'MO', '30': 'MT', '31': 'NE', '32': 'NV', '33': 'NH',
  '34': 'NJ', '35': 'NM', '36': 'NY', '37': 'NC', '38': 'ND',
  '39': 'OH', '40': 'OK', '41': 'OR', '42': 'PA', '44': 'RI',
  '45': 'SC', '46': 'SD', '47': 'TN', '48': 'TX', '49': 'UT',
  '50': 'VT', '51': 'VA', '53': 'WA', '54': 'WV', '55': 'WI',
  '56': 'WY',
};

const COVERAGE_COLORS: Record<
  CoverageLevel,
  { fill: string; hover: string; stroke: string }
> = {
  verified: { fill: '#006A64', hover: '#0C2339', stroke: '#FAFBF8' },
  partial: { fill: '#F4AB24', hover: '#d9951a', stroke: '#0C2339' },
  pending: { fill: '#DCEBE7', hover: '#c2ded7', stroke: '#486375' },
};

interface InteractiveUsMapProps {
  programs: ProgramRecord[];
  mode: DirectoryMode;
  lang: Ruta55Language;
  selectedJurisdiction: string;
  resetSignal?: number;
  onSelectJurisdiction: (code: string) => void;
}

export const InteractiveUsMap: React.FC<InteractiveUsMapProps> = ({
  programs,
  mode,
  lang,
  selectedJurisdiction,
  resetSignal = 0,
  onSelectJurisdiction,
}) => {
  const isEn = lang === 'en';
  const [zipInput, setZipInput] = useState('');
  const [zipError, setZipError] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [hoveredCode, setHoveredCode] = useState<string | null>(null);

  // Clear ZIP input & error ONLY when parent triggers an explicit filter reset
  React.useEffect(() => {
    if (resetSignal > 0) {
      setZipInput('');
      setZipError(null);
    }
  }, [resetSignal]);

  const statePaths = useMemo(() => {
    const topo = statesTopology as unknown as Topology<{
      states: GeometryCollection;
    }>;
    const geojson = feature(topo, topo.objects.states);
    const projection = geoAlbersUsa().fitSize([900, 520], geojson);
    const pathGenerator = geoPath(projection);

    return geojson.features
      .map((feat) => {
        const fips = String(feat.id ?? '').padStart(2, '0');
        const code = FIPS_TO_CODE[fips];
        if (!code) return null;
        const d = pathGenerator(feat);
        if (!d) return null;
        return { code, d };
      })
      .filter((item): item is { code: string; d: string } => item !== null);
  }, []);

  const visiblePrograms = useMemo(
    () => filterVisiblePrograms(programs, mode),
    [programs, mode]
  );

  const coverageMap = useMemo(() => {
    const out: Record<
      string,
      { level: CoverageLevel; count: number; localCount: number; federalCount: number }
    > = {};
    for (const j of US_JURISDICTIONS) {
      const cov = getJurisdictionCoverageStatus(programs, j.code, mode);
      let localCount = 0;
      let federalCount = 0;
      for (const p of visiblePrograms) {
        if (!programMatchesJurisdiction(p, j.code)) continue;
        const isSpecific = p.locations.some(
          (l) => l.jurisdiction.trim().toUpperCase() === j.code
        );
        if (isSpecific) localCount += 1;
        else federalCount += 1;
      }
      out[j.code] = { ...cov, localCount, federalCount };
    }
    return out;
  }, [programs, visiblePrograms, mode]);

  const activeInfoCode = hoveredCode || selectedJurisdiction;
  const activeInfo = activeInfoCode ? coverageMap[activeInfoCode] : null;
  const activeJurisdictionLabel = useMemo(() => {
    if (!activeInfoCode) return '';
    const found = US_JURISDICTIONS.find((j) => j.code === activeInfoCode);
    return found ? (isEn ? found.labelEn : found.labelEs) : activeInfoCode;
  }, [activeInfoCode, isEn]);

  const handleZipQuickLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = zipInput.trim();
    if (!clean) {
      setZipError(null);
      return;
    }
    const res = resolveJurisdictionFromZip(clean);
    if (!res.valid || !res.jurisdiction) {
      setZipError(
        isEn
          ? `ZIP "${clean}" could not be matched. Please select a state or Puerto Rico manually.`
          : `No pudimos ubicar el código postal "${clean}". Selecciona tu estado o Puerto Rico manualmente.`
      );
      onSelectJurisdiction('');
      return;
    }
    setZipError(null);
    onSelectJurisdiction(res.jurisdiction);
  };

  const hasProgramsData = visiblePrograms.length > 0;

  const prCov = coverageMap['PR'] ?? {
    level: 'pending',
    count: 0,
    localCount: 0,
    federalCount: 0,
  };
  const dcCov = coverageMap['DC'] ?? {
    level: 'pending',
    count: 0,
    localCount: 0,
    federalCount: 0,
  };

  return (
    <section
      aria-labelledby="ruta55-map-heading"
      className="bg-white rounded-3xl border border-[#0C2339]/12 p-5 sm:p-8 shadow-xs space-y-5"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h3
            id="ruta55-map-heading"
            className="text-xl sm:text-2xl font-extrabold text-[#0C2339]"
          >
            {isEn
              ? 'Geographic map: 50 states, D.C. & Puerto Rico'
              : 'Mapa geográfico: 50 estados, Washington D.C. y Puerto Rico'}
          </h3>
          <p className="text-sm sm:text-base text-[#486375] mt-1">
            {isEn
              ? 'Select a state, Washington D.C., or Puerto Rico to filter programs instantly.'
              : 'Selecciona un estado, Washington D.C. o Puerto Rico para actualizar los resultados.'}
          </p>
        </div>

        {/* Mobile/alternative selector & ZIP */}
        <form
          onSubmit={handleZipQuickLookup}
          className="flex flex-wrap items-center gap-2"
        >
          <select
            aria-label={isEn ? 'Select state or territory' : 'Seleccionar estado o territorio'}
            value={selectedJurisdiction}
            onChange={(e) => onSelectJurisdiction(e.target.value)}
            className="min-h-[46px] px-3.5 py-2 rounded-xl border border-[#0C2339]/25 bg-white text-[#0C2339] text-sm font-bold"
          >
            <option value="">
              {isEn ? 'All states & Puerto Rico' : 'Todos los estados y PR'}
            </option>
            {US_JURISDICTIONS.map((j) => (
              <option key={j.code} value={j.code}>
                {isEn ? j.labelEn : j.labelEs}
              </option>
            ))}
          </select>

          <div className="inline-flex items-center">
            <input
              type="text"
              inputMode="numeric"
              maxLength={5}
              value={zipInput}
              onChange={(e) => {
                setZipInput(e.target.value);
                setZipError(null);
              }}
              placeholder={isEn ? 'ZIP (e.g. 00901)' : 'Código postal'}
              aria-label={isEn ? 'Search by ZIP code' : 'Buscar por código postal'}
              aria-invalid={Boolean(zipError)}
              className={`w-32 min-h-[46px] px-3 py-2 rounded-l-xl border bg-white text-sm ${
                zipError ? 'border-rose-500' : 'border-[#0C2339]/25'
              }`}
            />
            <button
              type="submit"
              aria-label={isEn ? 'Go to ZIP jurisdiction' : 'Buscar código postal'}
              className="min-h-[46px] px-3.5 py-2 rounded-r-xl bg-[#0C2339] text-[#F4AB24] cursor-pointer"
            >
              <Search className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </form>
      </div>

      {zipError && (
        <div
          role="alert"
          className="bg-rose-50 border border-rose-300 text-rose-900 rounded-xl px-4 py-2.5 text-sm font-bold flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{zipError}</span>
        </div>
      )}

      {/* Legend & Zoom Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm font-bold">
          <span className="inline-flex items-center gap-2">
            <span className="w-4 h-4 rounded-sm bg-[#006A64] inline-block" />
            <span>{isEn ? 'Verified local/state coverage' : 'Cobertura local/estatal verificada'}</span>
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="w-4 h-4 rounded-sm bg-[#F4AB24] inline-block" />
            <span>
              {isEn
                ? 'General federal only'
                : 'Solo cobertura federal general'}
            </span>
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="w-4 h-4 rounded-sm bg-[#DCEBE7] border border-[#486375] inline-block" />
            <span>{isEn ? 'Research pending' : 'Investigación pendiente'}</span>
          </span>
        </div>

        <div className="inline-flex items-center gap-1" role="group" aria-label="Zoom">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))}
            aria-label={isEn ? 'Zoom out' : 'Alejar'}
            className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg border border-[#0C2339]/20 cursor-pointer"
          >
            <ZoomOut className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2, Number((z + 0.25).toFixed(2))))}
            aria-label={isEn ? 'Zoom in' : 'Acercar'}
            className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg border border-[#0C2339]/20 cursor-pointer"
          >
            <ZoomIn className="w-4 h-4" aria-hidden="true" />
          </button>
          {zoom > 1 && (
            <button
              type="button"
              onClick={() => setZoom(1)}
              aria-label="Reset"
              className="min-h-[38px] px-2.5 inline-flex items-center gap-1 rounded-lg border border-[#0C2339]/20 text-xs font-bold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>100%</span>
            </button>
          )}
        </div>
      </div>

      {/* Real US Geographic Map + Prominent Puerto Rico & D.C. Callouts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        <div className="lg:col-span-9 overflow-auto rounded-2xl bg-[#FAFBF8] border border-[#0C2339]/10 p-2">
          <svg
            viewBox="0 0 900 520"
            style={{
              transform: `scale(${zoom})`,
              transformOrigin: 'center center',
            }}
            className="w-full h-auto transition-transform duration-200 select-none"
            role="group"
            aria-label={
              isEn
                ? 'Interactive geographic map of the United States'
                : 'Mapa geográfico interactivo de Estados Unidos'
            }
          >
            {statePaths.map(({ code, d }) => {
              const cov = coverageMap[code] ?? { level: 'pending', count: 0 };
              const palette = COVERAGE_COLORS[cov.level];
              const isSelected = selectedJurisdiction === code;
              const isHovered = hoveredCode === code;
              const accessibleLabel = hasProgramsData
                ? cov.count === 1
                  ? `${code}: 1 ${isEn ? 'program' : 'programa'}`
                  : `${code}: ${cov.count} ${isEn ? 'programs' : 'programas'}`
                : `${code}: ${
                    isEn ? 'Count pending confirmation' : 'Conteo por confirmar'
                  }`;

              return (
                <path
                  key={code}
                  d={d}
                  fill={isSelected || isHovered ? palette.hover : palette.fill}
                  stroke={isSelected ? '#F4AB24' : palette.stroke}
                  strokeWidth={isSelected ? 2.8 : 0.9}
                  tabIndex={0}
                  role="button"
                  aria-pressed={isSelected}
                  aria-label={accessibleLabel}
                  onMouseEnter={() => setHoveredCode(code)}
                  onMouseLeave={() => setHoveredCode(null)}
                  onFocus={() => setHoveredCode(code)}
                  onBlur={() => setHoveredCode(null)}
                  onClick={() =>
                    onSelectJurisdiction(isSelected ? '' : code)
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectJurisdiction(isSelected ? '' : code);
                    }
                  }}
                  className="cursor-pointer transition-colors focus:outline-none"
                />
              );
            })}
          </svg>
        </div>

        {/* Dedicated Prominent Puerto Rico & Washington D.C. Selection Panel */}
        <div className="lg:col-span-3 space-y-3">
          <button
            type="button"
            onClick={() =>
              onSelectJurisdiction(selectedJurisdiction === 'PR' ? '' : 'PR')
            }
            aria-pressed={selectedJurisdiction === 'PR'}
            className={`w-full text-left p-4 rounded-2xl border-2 transition-all cursor-pointer space-y-2 ${
              selectedJurisdiction === 'PR'
                ? 'border-[#F4AB24] bg-[#0C2339] text-white shadow-md'
                : 'border-[#006A64]/40 bg-[#E8F4F1] hover:border-[#006A64] text-[#0C2339]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#F4AB24] bg-[#0C2339] px-2.5 py-0.5 rounded-full">
                Puerto Rico (PR)
              </span>
              <span className="text-sm font-extrabold">
                {hasProgramsData
                  ? prCov.count === 1
                    ? isEn
                      ? '1 program'
                      : '1 programa'
                    : `${prCov.count} ${isEn ? 'programs' : 'programas'}`
                  : isEn
                    ? 'Pending count'
                    : 'Conteo por confirmar'}
              </span>
            </div>
            {/* Stylized geographic silhouette of Puerto Rico */}
            <svg
              viewBox="0 0 180 64"
              className="w-full h-12"
              aria-hidden="true"
            >
              <path
                d="M14 28 L34 20 L68 18 L112 20 L146 24 L154 34 L140 44 L104 46 L62 48 L26 44 L12 36 Z"
                fill={selectedJurisdiction === 'PR' ? '#F4AB24' : '#006A64'}
              />
              <circle cx="164" cy="36" r="4" fill="#F4AB24" />
              <circle cx="170" cy="28" r="2.5" fill="#F4AB24" />
            </svg>
            <p className="text-xs font-semibold opacity-90">
              {isEn
                ? 'Direct selection for territorial programs in PR'
                : 'Selección directa para programas territoriales en PR'}
            </p>
          </button>

          <button
            type="button"
            onClick={() =>
              onSelectJurisdiction(selectedJurisdiction === 'DC' ? '' : 'DC')
            }
            aria-pressed={selectedJurisdiction === 'DC'}
            className={`w-full text-left p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-center justify-between ${
              selectedJurisdiction === 'DC'
                ? 'border-[#F4AB24] bg-[#0C2339] text-white'
                : 'border-[#0C2339]/20 bg-[#FAFBF8] hover:border-[#006A64] text-[#0C2339]'
            }`}
          >
            <div>
              <span className="block text-sm font-extrabold">
                Washington, D.C.
              </span>
              <span className="block text-xs opacity-80">
                {isEn ? 'District programs' : 'Programas del Distrito'}
              </span>
            </div>
            <span className="text-sm font-extrabold">
              {hasProgramsData ? dcCov.count : '—'}
            </span>
          </button>
        </div>
      </div>

      {/* Accessible Info Popover / Status Bar */}
      {activeInfoCode && activeInfo && (
        <div
          role="status"
          aria-live="polite"
          className="bg-[#FAFBF8] border border-[#0C2339]/15 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-2.5">
            <MapPin className="w-5 h-5 text-[#006A64] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-extrabold text-[#0C2339]">
                {activeJurisdictionLabel} —{' '}
                {hasProgramsData
                  ? activeInfo.count === 1
                    ? isEn
                      ? '1 program'
                      : '1 programa'
                    : `${activeInfo.count} ${isEn ? 'programs' : 'programas'}`
                  : isEn
                    ? 'Program count pending data connection'
                    : 'Conteo por confirmar con el catálogo'}
              </p>
              {hasProgramsData && (
                <p className="text-sm text-[#486375]">
                  {isEn
                    ? `Local/State: ${activeInfo.localCount} · Federal general: ${activeInfo.federalCount}`
                    : `Local/Estatal: ${activeInfo.localCount} · Federal general: ${activeInfo.federalCount}`}
                </p>
              )}
            </div>
          </div>

          {selectedJurisdiction && (
            <button
              type="button"
              onClick={() => {
                setZipInput('');
                setZipError(null);
                onSelectJurisdiction('');
              }}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-[#0C2339]/20 bg-white text-sm font-bold text-[#0C2339] cursor-pointer"
            >
              {isEn ? 'Show all' : 'Ver todos'}
            </button>
          )}
        </div>
      )}
    </section>
  );
};

export default InteractiveUsMap;
