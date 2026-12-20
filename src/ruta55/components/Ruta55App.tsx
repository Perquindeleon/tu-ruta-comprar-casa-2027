import { programForJurisdiction } from '../utils/programTitles';
import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUp,
  LayoutGrid,
  List,
  Map as MapIcon,
  X,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import {
  createEmptyPersonalizedProfile,
  DEFAULT_QUICK_FILTERS,
  RUTA55_CATEGORIES,
  RUTA55_CONFIG,
  US_JURISDICTIONS,
} from '../data/config';
import { useFavorites } from '../hooks/useFavorites';
import { usePrograms } from '../hooks/usePrograms';
import { useTextScale } from '../hooks/useTextScale';
import { getRuta55Copy } from '../i18n/translations';
import '../styles/ruta55.css';
import {
  DirectoryMode,
  PersonalizedProfile,
  ProgramRecord,
  QuickSearchFilters,
  ResultsViewMode,
  SortOption,
} from '../types';
import { evaluateProgramGuidance } from '../utils/eligibilityRules';
import {
  countProgramsByCategory,
  explainProgramMatch,
  filterAndSortPrograms,
  filterVisiblePrograms,
  getJurisdictionCoverageStatus,
  getProgramAvailabilityForJurisdiction,
  isDirectKeywordMatch,
  programMatchesJurisdiction,
} from '../utils/filterEngine';
import { recordAnonymousMetric } from '../services/searchTelemetry';
import {
  buildProgramDetailPath, readRuta55Territory, resolveRuta55Route, setRuta55Territory,
} from '../utils/routing';
import { applyRuta55Seo } from '../utils/seo';
import { CategoryGrid } from './CategoryGrid';
import {
  CONVERSATIONAL_NEEDS,
  type ConversationalNeedOption,
} from './ConversationalNeedsFinder';
import { FooterIntakeForm } from './FooterIntakeForm';
import { MobileBottomBar } from './MobileBottomBar';
import { MissingHelpRequestSection } from './MissingHelpRequestSection';
import { ProgramCard } from './ProgramCard';
import { ProgramComparator } from './ProgramComparator';
import { QuickDetailDrawer } from './QuickDetailDrawer';
import { QuickSearchPanel } from './QuickSearchPanel';
import { Ruta55Header } from './Ruta55Header';
import { Ruta55Hero } from './Ruta55Hero';
import { FavoritesPage } from '../pages/FavoritesPage';
import { HowItWorksPage } from '../pages/HowItWorksPage';
import { ProgramDetailPage } from '../pages/ProgramDetailPage';

const InteractiveUsMap = lazy(() => import('./InteractiveUsMap'));
const TechnicalDiagnosticPanel = lazy(() =>
  import('./TechnicalDiagnosticPanel').then((m) => ({ default: m.TechnicalDiagnosticPanel }))
);

interface Ruta55AppProps {
  onBackToMainHub: () => void;
  initialPrograms?: ProgramRecord[];
  initialMode?: DirectoryMode;
  initialPathname?: string;
}

export const Ruta55App: React.FC<Ruta55AppProps> = ({
  onBackToMainHub,
  initialPrograms,
  initialMode,
  initialPathname,
}) => {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const t = useMemo(() => getRuta55Copy(lang), [lang]);

  const [pathname, setPathname] = useState<string>(() => {
    if (initialPathname) return initialPathname;
    return typeof window !== 'undefined'
      ? window.location.pathname
      : RUTA55_CONFIG.routes.home;
  });

  const requestedMode: DirectoryMode = useMemo(() => {
    if (initialMode) return initialMode;
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('preview') === '1') {
        try {
          window.sessionStorage.setItem('ruta55_preview_session', '1');
        } catch {
          // ignore storage errors
        }
        return 'preview';
      }
      if (window.location.hostname.includes('tu-ruta-55-preview')) {
        return 'preview';
      }
      try {
        if (window.sessionStorage.getItem('ruta55_preview_session') === '1') {
          return 'preview';
        }
      } catch {
        // ignore storage errors
      }
    }
    return 'production';
  }, [initialMode]);

  useEffect(() => {
    if (typeof window === 'undefined' || initialPathname) return;
    const onPopState = () => {
      const jurisdiction = readRuta55Territory(window.location.search);
      setFilters(prev => ({ ...prev, jurisdiction }));
      setPathname(window.location.pathname);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [initialPathname]);

  useEffect(() => {
    if (typeof window !== 'undefined' && !initialPathname) {
      window.scrollTo(0, 0);
    }
  }, [pathname, initialPathname]);

  const navigate = (targetPath: string) => {
    if (typeof window !== 'undefined') {
      const hasQuery = targetPath.includes('?');
      const nextUrl =
        !hasQuery && window.location.search
          ? `${targetPath}${window.location.search}`
          : targetPath;
      window.history.pushState(null, '', nextUrl);
      setPathname(window.location.pathname);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      setPathname(targetPath);
    }
  };

  const routeMatch = useMemo(() => resolveRuta55Route(pathname), [pathname]);

  const {
    mode: serverMode,
    programs,
    isLoading,
    draftCount,
    isFallbackBackup,
    sourceStatus,
    diagnostics,
    reload,
  } = usePrograms(requestedMode, initialPrograms);

  const isSimProd =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('sim_prod') === '1';
  const mode: DirectoryMode = isSimProd
    ? 'production'
    : (initialMode ?? serverMode ?? requestedMode);

  const { favoriteIds, toggleFavorite, isFavorite, clearAllFavorites } =
    useFavorites();
  const [miRutaToast, setMiRutaToast] = useState<string | null>(null);

  const handleToggleFavoriteWithFeedback = (programId: string) => {
    const wasSaved = isFavorite(programId);
    toggleFavorite(programId);
    if (!wasSaved) {
      recordAnonymousMetric({ type: 'program_save', programId });
    }
    setMiRutaToast(
      wasSaved
        ? isEn
          ? 'Removed from My Path'
          : 'Quitado de Mi Ruta'
        : isEn
          ? 'Saved to My Path'
          : 'Guardado en Mi Ruta'
    );
    setTimeout(() => setMiRutaToast(null), 2400);
  };
  const { scale, canIncrease, canDecrease, increaseScale, decreaseScale } =
    useTextScale();

  const [highContrast, setHighContrast] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return (
        window.localStorage.getItem(RUTA55_CONFIG.highContrastStorageKey) ===
        'true'
      );
    } catch {
      return false;
    }
  });

  const toggleHighContrast = () => {
    setHighContrast((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem(
            RUTA55_CONFIG.highContrastStorageKey,
            String(next)
          );
        } catch {
          // Ignore storage errors
        }
      }
      return next;
    });
  };

  const [searchTab, setSearchTab] = useState<'quick' | 'personalized'>('quick');
  const [footerInfoTopic, setFooterInfoTopic] = useState<
    null | 'privacy' | 'terms' | 'contact' | 'report' | 'scam'
  >(null);
  const [perquinPhotoError, setPerquinPhotoError] = useState(false);
  const [resultsView, setResultsView] = useState<ResultsViewMode>('cards');
  const [filters, setFilters] = useState<QuickSearchFilters>(
    () => ({
      ...DEFAULT_QUICK_FILTERS,
      jurisdiction: typeof window === 'undefined' || initialPathname
        ? ''
        : readRuta55Territory(window.location.search),
    })
  );
  const [selectedNeedIds, setSelectedNeedIds] = useState<string[]>([]);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [quickPreviewId, setQuickPreviewId] = useState<string | null>(null);
  const [mapResetSignal, setMapResetSignal] = useState(0);
  const [searchIntentActive, setSearchIntentActive] = useState(false);
  const [exploreIntentActive, setExploreIntentActive] = useState(false);

  const pageStep =
    typeof window !== 'undefined' && window.innerWidth < 768 ? 4 : 6;
  const [visibleLimit, setVisibleLimit] = useState<number>(pageStep);
  const returnViewRef = useRef<'search' | 'explore' | 'results' | 'favorites'>('search');
  const savedScrollYRef = useRef<number>(0);

  // Ephemeral browser-only profile (never stored in localStorage/URL/cookies)
  const [personalizedProfile, setPersonalizedProfile] =
    useState<PersonalizedProfile>(() => createEmptyPersonalizedProfile());
  const [personalizedApplied, setPersonalizedApplied] = useState(false);

  const visiblePrograms = useMemo(
    () =>
      filterAndSortPrograms(programs, filters, mode, lang, {
        hasDisability: personalizedProfile.hasDisability,
        isFamilyCaregiver: personalizedProfile.isFamilyCaregiver,
      }),
    [
      programs,
      filters,
      mode,
      lang,
      personalizedProfile.hasDisability,
      personalizedProfile.isFamilyCaregiver,
    ]
  );

  const categoryCounts = useMemo(
    () => countProgramsByCategory(programs, mode),
    [programs, mode]
  );

  const allAllowedPrograms = useMemo(
    () => filterVisiblePrograms(programs, mode),
    [programs, mode]
  );

  const territory = filters.jurisdiction || personalizedProfile.jurisdiction;
  useEffect(() => {
    if (typeof window === 'undefined' || initialPathname) return;
    const url = new URL(window.location.href);
    setRuta55Territory(url.searchParams, territory);
    if (url.searchParams.get('territory') !== new URLSearchParams(window.location.search).get('territory')) {
      window.history.replaceState(window.history.state, '', url);
    }
  }, [pathname, territory, initialPathname]);

  const selectedProgram = useMemo(() => {
    if (routeMatch.view !== 'detail' || !routeMatch.programId) return undefined;
    const program = allAllowedPrograms.find(p => p.programId === routeMatch.programId);
    if (program?.programId === 'SNAP' && territory && !programMatchesJurisdiction(program, territory)) {
      return undefined;
    }
    return program;
  }, [allAllowedPrograms, routeMatch, territory]);

  const quickPreviewProgram = useMemo(
    () =>
      quickPreviewId
        ? allAllowedPrograms.find((p) => p.programId === quickPreviewId) ?? null
        : null,
    [allAllowedPrograms, quickPreviewId]
  );

  const comparedPrograms = useMemo(
    () => allAllowedPrograms.filter((p) => compareIds.includes(p.programId)).map(p => programForJurisdiction(p, territory)),
    [allAllowedPrograms, compareIds, territory]
  );

  const favoritePrograms = useMemo(
    () => allAllowedPrograms.filter((p) => favoriteIds.includes(p.programId)),
    [allAllowedPrograms, favoriteIds]
  );

  useEffect(() => {
    applyRuta55Seo({
      lang,
      view: routeMatch.view,
      program: selectedProgram && programForJurisdiction(selectedProgram, territory),
      isPreviewMode: mode === 'preview',
    });
  }, [lang, routeMatch.view, selectedProgram, mode, territory]);

  const scrollToResults = () => {
    if (typeof window !== 'undefined') {
      setTimeout(() => {
        document
          .getElementById('ruta55-results-section')
          ?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
      }, 100);
    }
  };

  const handleOpenDetailFromView = (
    id: string,
    fromView: 'search' | 'explore' | 'results' | 'favorites'
  ) => {
    returnViewRef.current = fromView;
    recordAnonymousMetric({ type: 'program_view', programId: id });
    if (typeof window !== 'undefined') {
      savedScrollYRef.current = window.scrollY || 0;
    }
    navigate(buildProgramDetailPath(id));
  };

  const handleBackFromDetail = () => {
    const targetRoute =
      returnViewRef.current === 'explore'
        ? RUTA55_CONFIG.routes.explore
        : returnViewRef.current === 'results'
          ? RUTA55_CONFIG.routes.results
          : returnViewRef.current === 'favorites'
            ? RUTA55_CONFIG.routes.favorites
            : RUTA55_CONFIG.routes.search;
    navigate(targetRoute);
    if (typeof window !== 'undefined') {
      const y = savedScrollYRef.current;
      setTimeout(() => window.scrollTo({ top: y, behavior: 'auto' }), 40);
    }
  };

  const handleToggleNeed = (need: ConversationalNeedOption) => {
    let nextIds: string[];
    if (need.isAll) {
      nextIds = selectedNeedIds.includes(need.id) ? [] : [need.id];
    } else {
      const withoutAll = selectedNeedIds.filter((id) => id !== 'all');
      nextIds = withoutAll.includes(need.id)
        ? withoutAll.filter((id) => id !== need.id)
        : [...withoutAll, need.id];
    }
    setSelectedNeedIds(nextIds);

    const slugs = new Set<string>();
    for (const id of nextIds) {
      const def = CONVERSATIONAL_NEEDS.find((n) => n.id === id);
      if (def && !def.isAll) {
        def.categorySlugs.forEach((s) => slugs.add(s));
      }
    }
    setFilters((prev) => ({
      ...prev,
      category: '',
      selectedCategories: Array.from(slugs),
    }));
    setSearchIntentActive(true);
    setVisibleLimit(pageStep);
    if (routeMatch.view === 'landing') {
      navigate(RUTA55_CONFIG.routes.search);
    }
    scrollToResults();
  };

  const handleToggleCompare = (programId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(programId)) {
        return prev.filter((id) => id !== programId);
      }
      if (prev.length >= 3) return prev;
      return [...prev, programId];
    });
  };

  const handleClearAllFilters = () => {
    setFilters(DEFAULT_QUICK_FILTERS);
    setSelectedNeedIds([]);
    setSearchIntentActive(false);
    setExploreIntentActive(false);
    setVisibleLimit(pageStep);
    setMapResetSignal((n) => n + 1);
  };

  const handleApplyPersonalized = () => {
    setPersonalizedApplied(true);
    setSearchIntentActive(true);
    setVisibleLimit(pageStep);
    setFilters((prev) => ({
      ...prev,
      jurisdiction: personalizedProfile.jurisdiction || prev.jurisdiction,
      age: personalizedProfile.age || prev.age,
    }));
    navigate(RUTA55_CONFIG.routes.results);
  };

  const handleClearPersonalized = () => {
    setPersonalizedProfile(createEmptyPersonalizedProfile());
    setPersonalizedApplied(false);
    setSearchIntentActive(false);
    setFilters(DEFAULT_QUICK_FILTERS);
    setSelectedNeedIds([]);
    setVisibleLimit(pageStep);
    setMapResetSignal((n) => n + 1);
  };

  const handleEditPersonalized = () => {
    setPersonalizedApplied(false);
    setSearchTab('personalized');
    navigate(RUTA55_CONFIG.routes.diagnostic);
  };

  const handleSelectCategory = (slug: string) => {
    setSelectedNeedIds([]);
    setFilters((prev) => ({ ...prev, category: slug, selectedCategories: [] }));
    setVisibleLimit(pageStep);
    if (routeMatch.view === 'explore') {
      setExploreIntentActive(true);
      scrollToResults();
    } else {
      setSearchIntentActive(true);
      navigate(RUTA55_CONFIG.routes.search);
      scrollToResults();
    }
  };

  const groupedResults = useMemo(() => {
    if (!personalizedApplied) {
      return {
        matched: visiblePrograms,
        exploreMore: [] as ProgramRecord[],
        needsInfo: [] as ProgramRecord[],
      };
    }
    const matched: ProgramRecord[] = [];
    const exploreMore: ProgramRecord[] = [];
    const needsInfo: ProgramRecord[] = [];
    for (const p of visiblePrograms) {
      const g = evaluateProgramGuidance(p, personalizedProfile);
      if (g.assessment === 'possible') {
        matched.push(p);
      } else if (
        g.assessment === 'conditional' ||
        g.assessment === 'insufficient_status_alone'
      ) {
        exploreMore.push(p);
      } else if (g.assessment === 'requires_verification') {
        needsInfo.push(p);
      }
    }
    return { matched, exploreMore, needsInfo };
  }, [visiblePrograms, personalizedApplied, personalizedProfile]);

  const scaleClass =
    scale === 'xlarge'
      ? 'ruta55-scale-xlarge'
      : scale === 'large'
        ? 'ruta55-scale-large'
        : 'ruta55-scale-normal';

  const hasActiveFilters =
    Boolean(filters.jurisdiction) ||
    Boolean(filters.age) ||
    Boolean(filters.category) ||
    filters.selectedCategories.length > 0 ||
    Boolean(filters.keyword);

  const renderProgramItem = (program: ProgramRecord) => (
    <ProgramCard
      key={program.programId}
      program={program}
      t={t}
      lang={lang}
      selectedJurisdiction={filters.jurisdiction}
      layout={resultsView === 'list' ? 'list' : 'card'}
      isFavorite={isFavorite(program.programId)}
      matchReason={
        hasActiveFilters ? explainProgramMatch(program, filters, lang) : undefined
      }
      isCompared={compareIds.includes(program.programId)}
      compareDisabled={compareIds.length >= 3}
      onToggleCompare={handleToggleCompare}
      onQuickPreview={(id) => setQuickPreviewId(id)}
      guidance={
        personalizedApplied
          ? evaluateProgramGuidance(program, personalizedProfile)
          : undefined
      }
      onToggleFavorite={handleToggleFavoriteWithFeedback}
      onOpenDetail={(id) =>
        handleOpenDetailFromView(
          id,
          routeMatch.view === 'explore'
            ? 'explore'
            : routeMatch.view === 'results'
              ? 'results'
              : 'search'
        )
      }
    />
  );

  const emptyStateReason = useMemo(() => {
    if (isLoading) return 'loading' as const;
    if (sourceStatus === 'error' && allAllowedPrograms.length === 0) {
      return 'error' as const;
    }
    if (
      allAllowedPrograms.length === 0 &&
      (sourceStatus === 'unconfigured' ||
        draftCount > 0 ||
        sourceStatus === 'live' ||
        sourceStatus === 'cached')
    ) {
      return 'pending_publication' as const;
    }
    if (visiblePrograms.length === 0 && filters.category) {
      return 'category_under_research' as const;
    }
    if (visiblePrograms.length === 0) {
      return 'no_filter_matches' as const;
    }
    return null;
  }, [
    isLoading,
    sourceStatus,
    allAllowedPrograms.length,
    draftCount,
    visiblePrograms.length,
    filters.category,
  ]);

  const renderResultsSection = () => (
    <section
      id="ruta55-results-section"
      aria-labelledby="ruta55-results-heading"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6"
    >
      {sourceStatus === 'backup' || isFallbackBackup ? (
        <div
          role="status"
          className="bg-amber-50 border border-amber-300 rounded-2xl p-4 flex items-start gap-3 text-[#0C2339]"
        >
          <AlertTriangle
            className="w-5 h-5 text-amber-700 shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div>
            <p className="font-extrabold">{t.search.connectionFallbackTitle}</p>
            <p className="text-sm text-[#486375]">
              {t.search.connectionFallbackBody}
            </p>
          </div>
        </div>
      ) : null}

      {/* Dynamic results header & view mode switcher */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2
            id="ruta55-results-heading"
            tabIndex={-1}
            className="text-2xl font-extrabold text-[#0C2339] focus:outline-none"
          >
            {emptyStateReason === 'loading'
              ? isEn
                ? 'Loading verified programs...'
                : 'Cargando programas verificados...'
              : emptyStateReason === 'error'
                ? isEn
                  ? 'Connection issue with directory'
                  : 'Problema de conexión con el directorio'
                : emptyStateReason === 'pending_publication'
                  ? isEn
                    ? 'Directory pending publication'
                    : 'Directorio en validación y pendiente de publicación'
                  : visiblePrograms.length > 0
                    ? isEn
                      ? 'We found options worth exploring.'
                      : 'Encontramos opciones que vale la pena explorar.'
                    : t.search.emptyTitle}
          </h2>
          {!isLoading && (visiblePrograms.length > 0 || personalizedApplied) && (
            <div className="flex flex-wrap items-center gap-3 mt-1">
              {visiblePrograms.length > 0 && (
                <p className="text-sm font-bold text-[#006A64]">
                  {t.search.resultsCount(visiblePrograms.length)}
                </p>
              )}
              {personalizedApplied && (
                <button
                  type="button"
                  onClick={handleEditPersonalized}
                  className="text-sm font-extrabold text-[#0C2339] underline hover:text-[#006A64] cursor-pointer"
                >
                  {isEn ? 'Edit answers' : 'Editar respuestas'}
                </button>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            role="group"
            aria-label={isEn ? 'Results view' : 'Vista de resultados'}
            className="inline-flex rounded-xl bg-white border border-[#0C2339]/20 p-1"
          >
            <button
              type="button"
              onClick={() => setResultsView('cards')}
              aria-pressed={resultsView === 'cards'}
              className={`min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold cursor-pointer ${
                resultsView === 'cards'
                  ? 'bg-[#0C2339] text-white'
                  : 'text-[#0C2339]'
              }`}
            >
              <LayoutGrid className="w-4 h-4" aria-hidden="true" />
              <span>{isEn ? 'Cards' : 'Tarjetas'}</span>
            </button>
            <button
              type="button"
              onClick={() => setResultsView('list')}
              aria-pressed={resultsView === 'list'}
              className={`min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold cursor-pointer ${
                resultsView === 'list'
                  ? 'bg-[#0C2339] text-white'
                  : 'text-[#0C2339]'
              }`}
            >
              <List className="w-4 h-4" aria-hidden="true" />
              <span>{isEn ? 'List' : 'Lista'}</span>
            </button>
            <button
              type="button"
              onClick={() => setResultsView('map')}
              aria-pressed={resultsView === 'map'}
              className={`min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold cursor-pointer ${
                resultsView === 'map'
                  ? 'bg-[#006A64] text-white'
                  : 'text-[#0C2339]'
              }`}
            >
              <MapIcon className="w-4 h-4" aria-hidden="true" />
              <span>{isEn ? 'Map' : 'Mapa'}</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor="ruta55-sort"
              className="text-sm font-bold text-[#0C2339] whitespace-nowrap"
            >
              {t.search.sortLabel}
            </label>
            <select
              id="ruta55-sort"
              value={filters.sortBy}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  sortBy: e.target.value as SortOption,
                }))
              }
              className="min-h-[44px] px-3 py-2 rounded-xl border border-[#0C2339]/25 bg-white text-[#0C2339] text-sm font-bold"
            >
              <option value="relevance">{t.search.sortRelevance}</option>
              <option value="category">{t.search.sortCategory}</option>
              <option value="name">{t.search.sortName}</option>
              <option value="updated">{t.search.sortUpdated}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Active filter chips (all 4 filter dimensions shown & individually removable) */}
      {hasActiveFilters && (
        <div className="flex flex-wrap items-center gap-2">
          {filters.jurisdiction && (
            <button
              type="button"
              onClick={() =>
                setFilters((p) => ({ ...p, jurisdiction: '' }))
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#E8F4F1] text-[#006A64] text-sm font-bold cursor-pointer"
            >
              <span>{filters.jurisdiction}</span>
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
          {filters.age && (
            <button
              type="button"
              onClick={() => setFilters((p) => ({ ...p, age: '' }))}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#E8F4F1] text-[#006A64] text-sm font-bold cursor-pointer"
            >
              <span>
                {isEn ? `Age ${filters.age}` : `Edad ${filters.age}`}
              </span>
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
          {filters.category && (
            <button
              type="button"
              onClick={() => setFilters((p) => ({ ...p, category: '' }))}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#E8F4F1] text-[#006A64] text-sm font-bold cursor-pointer"
            >
              <span>
                {(() => {
                  const cat = RUTA55_CATEGORIES.find(
                    (c) => c.slug === filters.category
                  );
                  return cat
                    ? isEn
                      ? cat.labelEn
                      : cat.labelEs
                    : filters.category;
                })()}
              </span>
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
          {filters.selectedCategories.map((slug) => {
            const cat = RUTA55_CATEGORIES.find((c) => c.slug === slug);
            return (
              <button
                key={slug}
                type="button"
                onClick={() =>
                  setFilters((p) => ({
                    ...p,
                    selectedCategories: p.selectedCategories.filter(
                      (s) => s !== slug
                    ),
                  }))
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#E8F4F1] text-[#006A64] text-sm font-bold cursor-pointer"
              >
                <span>{cat ? (isEn ? cat.labelEn : cat.labelEs) : slug}</span>
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            );
          })}
          {filters.keyword.trim() && (
            <button
              type="button"
              onClick={() => setFilters((p) => ({ ...p, keyword: '' }))}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#E8F4F1] text-[#006A64] text-sm font-bold cursor-pointer"
            >
              <span>&ldquo;{filters.keyword.trim()}&rdquo;</span>
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      {/* Comparator (up to 3 programs) */}
      <ProgramComparator
        programs={comparedPrograms}
        t={t}
        lang={lang}
        onRemove={(id) =>
          setCompareIds((prev) => prev.filter((item) => item !== id))
        }
        onClear={() => setCompareIds([])}
        onOpenDetail={(id) => navigate(buildProgramDetailPath(id))}
      />

      {/* Interactive Map View (lazy-loaded) */}
      {resultsView === 'map' && (
        <Suspense
          fallback={
            <div className="h-64 rounded-3xl bg-white border border-[#0C2339]/10 animate-pulse" />
          }
        >
          <InteractiveUsMap
            programs={programs}
            mode={mode}
            lang={lang}
            selectedJurisdiction={filters.jurisdiction}
            resetSignal={mapResetSignal}
            onSelectJurisdiction={(code) =>
              setFilters((prev) => ({ ...prev, jurisdiction: code }))
            }
          />
        </Suspense>
      )}

      {isLoading && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6" aria-busy="true">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-56 rounded-2xl bg-white border border-[#0C2339]/10 animate-pulse"
            />
          ))}
        </div>
      )}

      {!isLoading && emptyStateReason === 'error' ? (
        <div className="bg-rose-50 rounded-2xl border border-rose-200 p-8 text-center space-y-3">
          <p className="text-xl font-extrabold text-[#0C2339]">
            {isEn
              ? 'We could not reach the programs database right now'
              : 'No pudimos conectar con la base de datos en este momento'}
          </p>
          <p className="text-base text-[#486375] max-w-xl mx-auto">
            {isEn
              ? 'Please try again in a few moments.'
              : 'Por favor intenta recargar en unos momentos.'}
          </p>
          <button
            type="button"
            onClick={() => reload(false)}
            className="min-h-[48px] px-5 py-2.5 rounded-xl bg-[#0C2339] text-white font-bold cursor-pointer"
          >
            {isEn ? 'Retry' : 'Reintentar'}
          </button>
        </div>
      ) : !isLoading && emptyStateReason === 'pending_publication' ? (
        <div className="bg-white rounded-2xl border border-[#006A64]/25 p-8 text-center space-y-2">
          <p className="text-xl font-extrabold text-[#0C2339]">
            {isEn
              ? 'Programs are currently under review before public release'
              : 'Los programas están en revisión interna antes de su publicación'}
          </p>
          <p className="text-base text-[#486375] max-w-xl mx-auto">
            {draftCount > 0
              ? isEn
                ? `${draftCount} programs are currently in draft review.`
                : `Actualmente hay ${draftCount} programas en etapa de borrador y verificación.`
              : isEn
                ? 'Approved programs will appear here as soon as verification is complete.'
                : 'Los programas aprobados aparecerán aquí en cuanto finalice la verificación oficial.'}
          </p>
        </div>
      ) : !isLoading && emptyStateReason === 'category_under_research' ? (
        <div className="bg-white rounded-2xl border border-[#0C2339]/15 p-8 text-center space-y-3">
          <p className="text-xl font-extrabold text-[#0C2339]">
            {isEn
              ? 'This category is currently under research'
              : 'Categoría en investigación'}
          </p>
          <p className="text-base text-[#486375] max-w-xl mx-auto">
            {isEn
              ? 'We are verifying programs for this category. Try exploring other categories.'
              : 'Estamos verificando programas para esta categoría. Puedes explorar otras categorías disponibles.'}
          </p>
          <button
            type="button"
            onClick={handleClearAllFilters}
            className="min-h-[48px] px-5 py-2.5 rounded-xl bg-[#006A64] text-white font-bold cursor-pointer"
          >
            {t.search.clearButton}
          </button>
        </div>
      ) : !isLoading && visiblePrograms.length === 0 ? (
        (() => {
          const jurCode = (filters.jurisdiction || '').trim().toUpperCase();
          const jurMeta = jurCode
            ? US_JURISDICTIONS.find((j) => j.code.toUpperCase() === jurCode)
            : undefined;
          const jurLabel = jurMeta
            ? isEn
              ? jurMeta.labelEn
              : jurMeta.labelEs
            : jurCode;
          return (
            <div className="bg-white rounded-2xl border-2 border-[#0C2339]/10 p-8 text-center space-y-3">
              <p className="text-xl font-extrabold text-[#0C2339]">
                {jurLabel
                  ? isEn
                    ? `We are still working on ${jurLabel}`
                    : `Aún estamos trabajando en ${jurLabel}`
                  : t.search.emptyTitle}
              </p>
              <p className="text-base text-[#486375] max-w-xl mx-auto">
                {jurLabel
                  ? isEn
                    ? `No state-specific programs are published for ${jurLabel} yet, or applicable federal programs are still under editorial review. Verified coverage is currently live in Florida and Puerto Rico.`
                    : `Todavía no hay ayudas publicadas para ${jurLabel}, o los programas federales aplicables siguen en revisión editorial. Actualmente tenemos cobertura activa en Florida y Puerto Rico.`
                  : t.search.emptyBody}
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleClearAllFilters}
                  className="min-h-[48px] px-5 py-2.5 rounded-xl bg-[#006A64] text-white font-bold cursor-pointer"
                >
                  {t.search.clearButton}
                </button>
              )}
            </div>
          );
        })()
      ) : !isLoading ? (
        <div className="space-y-8">
          {(() => {
            const jurCode = (filters.jurisdiction || personalizedProfile.jurisdiction || '')
              .trim()
              .toUpperCase();
            if (!jurCode) return null;
            const cov = getJurisdictionCoverageStatus(allAllowedPrograms, jurCode, mode);
            if (cov.level !== 'partial') return null;
            const jurMeta = US_JURISDICTIONS.find(
              (j) => j.code.toUpperCase() === jurCode
            );
            const jurLabel = jurMeta
              ? isEn
                ? jurMeta.labelEn
                : jurMeta.labelEs
              : jurCode;
            return (
              <div
                role="status"
                className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm font-semibold text-sky-950"
              >
                {isEn
                  ? `Showing federal programs available in all 50 states + D.C. for ${jurLabel}. We continue verifying and adding state and local programs.`
                  : `Mostrando programas federales disponibles en los 50 estados + D.C. para ${jurLabel}. Seguimos trabajando para sumar ayudas estatales y locales específicas.`}
              </div>
            );
          })()}
          {personalizedApplied && groupedResults.matched.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-lg font-extrabold text-[#006A64]">
                {isEn
                  ? 'Programs that best match your profile'
                  : 'Ayudas que mejor coinciden contigo'}
              </h3>
              <div
                className={
                  resultsView === 'list'
                    ? 'space-y-4'
                    : 'grid grid-cols-1 lg:grid-cols-2 gap-6'
                }
              >
                {groupedResults.matched.slice(0, visibleLimit).map(renderProgramItem)}
              </div>
            </div>
          )}

          {personalizedApplied && groupedResults.exploreMore.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-lg font-extrabold text-[#0C2339]">
                {isEn
                  ? 'Other programs you could explore'
                  : 'Otras ayudas que podrías explorar'}
              </h3>
              <div
                className={
                  resultsView === 'list'
                    ? 'space-y-4'
                    : 'grid grid-cols-1 lg:grid-cols-2 gap-6'
                }
              >
                {groupedResults.exploreMore.slice(0, visibleLimit).map(renderProgramItem)}
              </div>
            </div>
          )}

          {personalizedApplied && groupedResults.needsInfo.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-lg font-extrabold text-[#486375]">
                {isEn
                  ? 'Programs requiring additional information'
                  : 'Ayudas que requieren información adicional'}
              </h3>
              <div
                className={
                  resultsView === 'list'
                    ? 'space-y-4'
                    : 'grid grid-cols-1 lg:grid-cols-2 gap-6'
                }
              >
                {groupedResults.needsInfo.slice(0, visibleLimit).map(renderProgramItem)}
              </div>
            </div>
          )}

          {visiblePrograms.length > 0 && visiblePrograms.length <= 3 && (
            <div className="rounded-2xl border border-[#0C2339]/15 bg-[#FFF9EC] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-sm font-semibold text-[#0C2339]">
                {isEn
                  ? 'Want to see more options? Try clearing the keyword or changing the category.'
                  : '¿Quieres ver más opciones? Prueba ampliar quitando la palabra clave o cambiando la categoría.'}
              </p>
              <button
                type="button"
                onClick={handleClearAllFilters}
                className="min-h-[40px] px-4 py-1.5 rounded-xl bg-white border border-[#0C2339]/20 text-sm font-extrabold text-[#006A64] hover:bg-[#E8F4F1] cursor-pointer shrink-0"
              >
                {isEn ? 'Broaden search' : 'Ampliar búsqueda'}
              </button>
            </div>
          )}

          {!personalizedApplied && (() => {
            const activeJur =
              filters.jurisdiction || personalizedProfile.jurisdiction;
            const hasKeyword = filters.keyword.trim() !== '';
            const confirmed = hasKeyword
              ? visiblePrograms.filter((p) => isDirectKeywordMatch(p, filters.keyword))
              : visiblePrograms.filter(
                  (p) =>
                    getProgramAvailabilityForJurisdiction(p, activeJur) !==
                    'pending_verification'
                );
            const pendingAvailability = hasKeyword
              ? []
              : visiblePrograms.filter(
                  (p) =>
                    getProgramAvailabilityForJurisdiction(p, activeJur) ===
                    'pending_verification'
                );
            const directConfirmed = confirmed;
            const complementaryConfirmed = hasKeyword
              ? visiblePrograms.filter((p) => !isDirectKeywordMatch(p, filters.keyword))
              : [];
            return (
              <div className="space-y-8">
                {directConfirmed.length > 0 && (
                  <div className="space-y-4">
                    {hasKeyword && complementaryConfirmed.length > 0 && (
                      <h3 className="text-lg font-extrabold text-[#006A64]">
                        {isEn
                          ? `Directly related results (${directConfirmed.length})`
                          : `Resultados directamente relacionados (${directConfirmed.length})`}
                      </h3>
                    )}
                    <div
                      className={
                        resultsView === 'list'
                          ? 'space-y-4'
                          : 'grid grid-cols-1 lg:grid-cols-2 gap-6'
                      }
                    >
                      {directConfirmed.slice(0, visibleLimit).map(renderProgramItem)}
                    </div>
                    {directConfirmed.length > visibleLimit && (
                      <div className="text-center pt-2">
                        <button
                          type="button"
                          onClick={() => setVisibleLimit((prev) => prev + pageStep)}
                          className="min-h-[50px] inline-flex items-center justify-center gap-2 px-7 py-3 rounded-2xl bg-[#0C2339] hover:bg-[#006A64] text-white text-base font-extrabold transition-colors cursor-pointer"
                        >
                          <span>
                            {isEn
                              ? `Show more programs (${visibleLimit} of ${directConfirmed.length})`
                              : `Ver más programas (${visibleLimit} de ${directConfirmed.length})`}
                          </span>
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {complementaryConfirmed.length > 0 && (
                  <div className="space-y-4 pt-2 border-t border-[#0C2339]/10">
                    <h3 className="text-lg font-extrabold text-[#0C2339]">
                      {isEn
                        ? `Complementary alternatives (${complementaryConfirmed.length})`
                        : `Alternativas complementarias (${complementaryConfirmed.length})`}
                    </h3>
                    <div
                      className={
                        resultsView === 'list'
                          ? 'space-y-4'
                          : 'grid grid-cols-1 lg:grid-cols-2 gap-6'
                      }
                    >
                      {complementaryConfirmed.slice(0, pageStep).map(renderProgramItem)}
                    </div>
                  </div>
                )}

                {pendingAvailability.length > 0 && (
                  <div className="space-y-4 pt-2 border-t border-[#0C2339]/10">
                    <div className="rounded-2xl bg-[#FAFBF8] border border-[#0C2339]/15 px-4 py-3 text-sm text-[#0C2339]">
                      <p className="font-extrabold">
                        {isEn
                          ? `Options with availability to confirm (${pendingAvailability.length})`
                          : `Opciones con disponibilidad por confirmar (${pendingAvailability.length})`}
                      </p>
                      <p className="text-[#486375] mt-0.5">
                        {confirmed.length === 0
                          ? isEn
                            ? 'These programs are listed in our directory, and their current funding or application window requires direct confirmation with the responsible agency.'
                            : 'Estas ayudas figuran en el directorio, pero su disponibilidad actual o apertura de solicitudes requiere confirmación directa con la entidad.'
                          : isEn
                            ? 'Shown separately from confirmed-availability programs.'
                            : 'Mostradas por separado respecto a las opciones con disponibilidad confirmada.'}
                      </p>
                    </div>
                    <div
                      className={
                        resultsView === 'list'
                          ? 'space-y-4'
                          : 'grid grid-cols-1 lg:grid-cols-2 gap-6'
                      }
                    >
                      {pendingAvailability
                        .slice(0, visibleLimit)
                        .map(renderProgramItem)}
                    </div>
                    {pendingAvailability.length > visibleLimit && (
                      <div className="text-center pt-2">
                        <button
                          type="button"
                          onClick={() => setVisibleLimit((prev) => prev + pageStep)}
                          className="min-h-[50px] inline-flex items-center justify-center gap-2 px-7 py-3 rounded-2xl bg-[#0C2339] hover:bg-[#006A64] text-white text-base font-extrabold transition-colors cursor-pointer"
                        >
                          <span>
                            {isEn
                              ? `Show more programs (${visibleLimit} of ${pendingAvailability.length})`
                              : `Ver más programas (${visibleLimit} de ${pendingAvailability.length})`}
                          </span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      ) : null}
    </section>
  );

  return (
    <div
      className={`ruta55-root min-h-screen flex flex-col ${scaleClass} ${
        highContrast ? 'ruta55-high-contrast' : ''
      }`}
    >
      <Ruta55Header
        t={t}
        activeView={routeMatch.view}
        favoritesCount={favoriteIds.length}
        mode={mode}
        textScale={scale}
        highContrast={highContrast}
        canIncreaseText={canIncrease}
        canDecreaseText={canDecrease}
        onToggleHighContrast={toggleHighContrast}
        onIncreaseText={increaseScale}
        onDecreaseText={decreaseScale}
        onNavigate={navigate}
        onBackToMainHub={onBackToMainHub}
      />

      <main id="ruta55-main" className="flex-1">
        {routeMatch.view === 'landing' && (
          <>
            <Ruta55Hero
              t={t}
              lang={lang}
              heroSearchForm={
                <QuickSearchPanel
                  t={t}
                  lang={lang}
                  variant="hero"
                  activeTab="quick"
                  onTabChange={() => {}}
                  filters={filters}
                  onFiltersChange={setFilters}
                  onClearFilters={handleClearAllFilters}
                  onSubmitSearch={() => {
                    recordAnonymousMetric({
                      type: 'search',
                      category: filters.category || undefined,
                      jurisdiction: filters.jurisdiction || undefined,
                      resultCount: visiblePrograms.length,
                    });
                    setSearchIntentActive(true);
                    setVisibleLimit(pageStep);
                    navigate(RUTA55_CONFIG.routes.search);
                    scrollToResults();
                  }}
                  onStartGuided={() => {
                    setSearchTab('personalized');
                    navigate(RUTA55_CONFIG.routes.diagnostic);
                  }}
                  onExploreAll={() => {
                    handleClearAllFilters();
                    setExploreIntentActive(true);
                    setVisibleLimit(pageStep);
                    navigate(RUTA55_CONFIG.routes.explore);
                  }}
                  profile={personalizedProfile}
                  personalizedApplied={personalizedApplied}
                  onChangeProfile={setPersonalizedProfile}
                  onClearProfile={handleClearPersonalized}
                  onApplyPersonalized={handleApplyPersonalized}
                  onEditPersonalized={handleEditPersonalized}
                />
              }
            />

            {/* Author Note: "¿Por qué creé Tu Ruta 55+?" */}
            <section
              aria-labelledby="ruta55-author-note-heading"
              className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8"
            >
              <div className="bg-white rounded-3xl border border-[#0C2339]/12 p-6 sm:p-8 shadow-xs flex flex-col md:flex-row items-center gap-6">
                <div className="shrink-0">
                  {!perquinPhotoError ? (
                    <img
                      src="/perquin-portrait.webp"
                      alt="Perquin de León"
                      onError={() => setPerquinPhotoError(true)}
                      className="w-24 h-24 sm:w-28 sm:h-28 rounded-full object-cover object-top grayscale border-2 border-[#0C2339]/20 shadow-xs"
                    />
                  ) : (
                    <div
                      aria-hidden="true"
                      className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-[#0C2339] text-[#F4AB24] flex items-center justify-center text-2xl font-extrabold border-2 border-[#F4AB24]/40 shadow-xs"
                    >
                      PL
                    </div>
                  )}
                </div>
                <div className="space-y-2.5 text-left">
                  <h2
                    id="ruta55-author-note-heading"
                    className="text-xl sm:text-2xl font-extrabold text-[#0C2339]"
                  >
                    {isEn ? 'Why did I create Your Path 55+?' : '¿Por qué creé Tu Ruta 55+?'}
                  </h2>
                  <p className="text-sm sm:text-base font-bold text-[#006A64]">
                    {isEn ? "I'm Perquin de León." : 'Soy Perquin de León.'}
                  </p>
                  <p className="text-sm sm:text-base text-[#0C2339]/85 leading-relaxed max-w-4xl">
                    {isEn
                      ? 'Many people spend years working, paying taxes, and raising their families without knowing about the benefits that could be within their reach.'
                      : 'Muchas personas pasan años trabajando, pagando impuestos y sacando adelante a sus familias sin conocer las ayudas que podrían tener a su alcance.'}
                  </p>
                  <p className="text-sm sm:text-base text-[#0C2339]/85 leading-relaxed max-w-4xl">
                    {isEn
                      ? 'I created Your Path 55+ so you and your family can find that information simply, for free, and in your language.'
                      : 'Creé Tu Ruta 55+ para que tú y tu familia puedan encontrar esa información de manera sencilla, gratuita y en su idioma.'}
                  </p>
                  <p className="text-sm sm:text-base font-extrabold text-[#0C2339]">
                    {isEn
                      ? 'Because knowing your options is also part of taking care of your future.'
                      : 'Porque conocer tus opciones también es parte de cuidar tu futuro.'}
                  </p>
                </div>
              </div>
            </section>

            {/* Unified Needs & Categories section (hides 0-program categories) */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#006A64]">
                {isEn ? 'My 55+ Benefits Checkup' : 'Mi chequeo de beneficios 55+'}
              </p>
              <p className="text-sm sm:text-base text-[#486375] mt-1">
                {isEn
                  ? 'What are you concerned about right now? Select a category to view matching programs.'
                  : '¿Qué te preocupa en este momento? Elige una categoría con programas disponibles para explorar opciones.'}
              </p>
              <p className="text-xs sm:text-sm font-semibold text-[#006A64] mt-1.5">
                {isEn
                  ? 'Free expanding directory. We continue adding new benefits and programs.'
                  : 'Directorio gratuito en expansión. Continuamos incorporando nuevas ayudas y programas.'}
              </p>
            </div>
            <CategoryGrid
              t={t}
              lang={lang}
              countsByCategory={categoryCounts}
              hasProgramsData={allAllowedPrograms.length > 0}
              selectedCategory={filters.category}
              onSelectCategory={handleSelectCategory}
            />

            {/* Brief 3-step How It Works section */}
            <section
              aria-labelledby="ruta55-landing-steps-heading"
              className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10"
            >
              <div className="bg-white rounded-3xl border border-[#0C2339]/10 p-6 sm:p-8 shadow-xs space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2
                    id="ruta55-landing-steps-heading"
                    className="text-2xl sm:text-3xl font-extrabold text-[#0C2339]"
                  >
                    {isEn ? 'How it works in 3 simple steps' : 'Cómo funciona en 3 pasos'}
                  </h2>
                  <button
                    type="button"
                    onClick={() => navigate(RUTA55_CONFIG.routes.howItWorks)}
                    className="text-sm font-extrabold text-[#006A64] hover:underline cursor-pointer"
                  >
                    {isEn ? 'Learn more →' : 'Más información →'}
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {[
                    {
                      num: '1',
                      title: isEn ? 'Tell us your situation' : 'Cuéntanos qué necesitas',
                      desc: isEn
                        ? 'Choose your state, age or what matters most today without registering.'
                        : 'Elige tu estado, edad o necesidad sin crear cuenta ni dar datos sensibles.',
                    },
                    {
                      num: '2',
                      title: isEn ? 'Review verified options' : 'Descubre opciones reales',
                      desc: isEn
                        ? 'See clear rules, territorial routes (US & PR) and official contacts.'
                        : 'Consulta requisitos claros, rutas locales y teléfonos oficiales verificados.',
                    },
                    {
                      num: '3',
                      title: isEn ? 'Build your path' : 'Prepara tu ruta',
                      desc: isEn
                        ? 'Save programs, check off documents and download your personalized PDF.'
                        : 'Guarda ayudas en Mi Ruta, marca tus documentos y descarga tu guía PDF.',
                    },
                  ].map((step) => (
                    <div
                      key={step.num}
                      className="rounded-2xl bg-[#FAFBF8] border border-[#0C2339]/10 p-5 space-y-2"
                    >
                      <span className="inline-flex w-8 h-8 rounded-full bg-[#006A64] text-white font-extrabold text-sm items-center justify-center">
                        {step.num}
                      </span>
                      <h3 className="text-lg font-extrabold text-[#0C2339]">{step.title}</h3>
                      <p className="text-sm sm:text-base text-[#486375] leading-relaxed">
                        {step.desc}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </>
        )}

        {routeMatch.view === 'search' && (
          <>
            <QuickSearchPanel
              t={t}
              lang={lang}
              activeTab="quick"
              onTabChange={(tab) => {
                if (tab === 'personalized') {
                  setSearchTab('personalized');
                  navigate(RUTA55_CONFIG.routes.diagnostic);
                } else {
                  setSearchTab('quick');
                }
              }}
              filters={filters}
              onFiltersChange={(nextFilters) => {
                setFilters(nextFilters);
                if (
                  nextFilters.jurisdiction ||
                  nextFilters.age ||
                  nextFilters.category ||
                  nextFilters.selectedCategories.length > 0 ||
                  nextFilters.keyword.trim()
                ) {
                  setSearchIntentActive(true);
                  setVisibleLimit(pageStep);
                }
              }}
              onClearFilters={handleClearAllFilters}
              onSubmitSearch={() => {
                setSearchIntentActive(true);
                setVisibleLimit(pageStep);
                scrollToResults();
              }}
              profile={personalizedProfile}
              personalizedApplied={personalizedApplied}
              onChangeProfile={setPersonalizedProfile}
              onClearProfile={handleClearPersonalized}
              onApplyPersonalized={handleApplyPersonalized}
              onEditPersonalized={handleEditPersonalized}
            />

            {!searchIntentActive && !hasActiveFilters ? (
              <>
                <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
                  <div className="bg-white rounded-3xl border-2 border-[#006A64]/20 p-6 sm:p-8 text-center space-y-4 shadow-xs">
                    <p className="text-lg sm:text-xl font-extrabold text-[#0C2339]">
                      {isEn
                        ? 'Tell us what you need and where you live to find benefits that may interest you.'
                        : 'Cuéntanos qué necesitas y dónde vives para encontrar ayudas que podrían interesarte.'}
                    </p>
                    <p className="text-xs sm:text-sm font-semibold text-[#006A64]">
                      {isEn
                        ? 'Free expanding directory. We continue adding new benefits and programs.'
                        : 'Directorio gratuito en expansión. Continuamos incorporando nuevas ayudas y programas.'}
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setSearchTab('personalized');
                          navigate(RUTA55_CONFIG.routes.diagnostic);
                        }}
                        className="min-h-[48px] px-6 py-2.5 rounded-2xl bg-[#F4AB24] hover:bg-[#e09b19] text-[#0C2339] text-base font-extrabold cursor-pointer"
                      >
                        {isEn ? 'Start personalized guide' : 'Usar orientador paso a paso'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          handleClearAllFilters();
                          setExploreIntentActive(true);
                          navigate(RUTA55_CONFIG.routes.explore);
                        }}
                        className="min-h-[48px] px-6 py-2.5 rounded-2xl border-2 border-[#0C2339]/20 bg-white hover:bg-[#FAFBF8] text-[#0C2339] text-base font-bold cursor-pointer"
                      >
                        {isEn ? 'Explore all programs' : 'Explorar el directorio'}
                      </button>
                    </div>
                  </div>
                </section>
                {(RUTA55_CONFIG.formsPublicEnabled || mode === 'preview') && (
                  <MissingHelpRequestSection
                    lang={lang}
                    defaultJurisdiction={territory}
                  />
                )}
              </>
            ) : (
              <>
                {renderResultsSection()}
                {(RUTA55_CONFIG.formsPublicEnabled || mode === 'preview') && (
                  <MissingHelpRequestSection
                    lang={lang}
                    defaultJurisdiction={territory}
                  />
                )}
              </>
            )}
          </>
        )}

        {routeMatch.view === 'explore' && (
          <>
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-4">
              <div className="bg-white rounded-3xl border border-[#0C2339]/12 p-5 sm:p-6 shadow-xs flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0C2339]">
                    {isEn ? 'Explore benefits directory' : 'Explorar el directorio de ayudas'}
                  </h1>
                  <p className="text-sm sm:text-base text-[#486375] mt-1">
                    {isEn
                      ? 'Browse by interactive map, category, state or view all available programs.'
                      : 'Navega por mapa interactivo, categoría, estado o solicita ver todos los programas.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    handleClearAllFilters();
                    setExploreIntentActive(true);
                    setVisibleLimit(pageStep);
                    scrollToResults();
                  }}
                  className="min-h-[48px] px-5 py-2.5 rounded-2xl bg-[#006A64] hover:bg-[#0C2339] text-white text-base font-extrabold cursor-pointer"
                >
                  {isEn ? 'View all programs' : 'Ver todos los programas'}
                </button>
              </div>

              <Suspense
                fallback={
                  <div className="h-64 rounded-3xl bg-white border border-[#0C2339]/10 animate-pulse" />
                }
              >
                <InteractiveUsMap
                  programs={programs}
                  mode={mode}
                  lang={lang}
                  selectedJurisdiction={filters.jurisdiction}
                  resetSignal={mapResetSignal}
                  onSelectJurisdiction={(code) => {
                    setFilters((prev) => ({ ...prev, jurisdiction: code }));
                    setExploreIntentActive(true);
                    setVisibleLimit(pageStep);
                    scrollToResults();
                  }}
                />
              </Suspense>
            </section>

            <CategoryGrid
              t={t}
              lang={lang}
              countsByCategory={categoryCounts}
              hasProgramsData={allAllowedPrograms.length > 0}
              selectedCategory={filters.category}
              onSelectCategory={handleSelectCategory}
            />

            {(exploreIntentActive || hasActiveFilters) && renderResultsSection()}
          </>
        )}

        {routeMatch.view === 'diagnostic' && (
          <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <QuickSearchPanel
              t={t}
              lang={lang}
              activeTab="personalized"
              onTabChange={(tab) => {
                if (tab === 'quick') {
                  setSearchTab('quick');
                  navigate(RUTA55_CONFIG.routes.search);
                }
              }}
              filters={filters}
              onFiltersChange={setFilters}
              onClearFilters={handleClearAllFilters}
              onSubmitSearch={() => {}}
              profile={personalizedProfile}
              personalizedApplied={personalizedApplied}
              onChangeProfile={setPersonalizedProfile}
              onClearProfile={handleClearPersonalized}
              onApplyPersonalized={handleApplyPersonalized}
              onEditPersonalized={handleEditPersonalized}
            />
          </section>
        )}

        {routeMatch.view === 'results' && (
          <>
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
              <div className="bg-[#E8F4F1] border border-[#006A64]/30 rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl sm:text-2xl font-extrabold text-[#0C2339]">
                    {isEn ? 'Your personalized results' : 'Tus resultados personalizados'}
                  </h1>
                  <p className="text-sm text-[#486375]">
                    {isEn
                      ? 'Organized by match level using documented program rules.'
                      : 'Organizados según coincidencia con tus respuestas y reglas documentadas.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleEditPersonalized}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-white border border-[#0C2339]/20 text-sm font-extrabold text-[#0C2339] hover:bg-[#FAFBF8] cursor-pointer"
                >
                  {isEn ? 'Modify answers' : 'Modificar respuestas'}
                </button>
              </div>
            </section>
            {renderResultsSection()}
          </>
        )}

        {routeMatch.view === 'admin' && (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            {mode === 'preview' ? (
              <Suspense fallback={<div className="h-40 rounded-2xl bg-[#0C2339]/10 animate-pulse" />}>
                <TechnicalDiagnosticPanel
                  diagnostics={diagnostics}
                  lang={lang}
                  isLoading={isLoading}
                  onForceRefresh={() => reload(true)}
                />
              </Suspense>
            ) : (
              <div className="bg-white rounded-2xl border border-[#0C2339]/15 p-8 text-center">
                <p className="text-base font-bold text-[#0C2339]">
                  {isEn
                    ? 'This diagnostic view is restricted to authorized internal preview sessions.'
                    : 'Esta vista técnica está restringida a sesiones internas autorizadas.'}
                </p>
              </div>
            )}
          </section>
        )}

        {routeMatch.view === 'detail' && (
          <ProgramDetailPage
            program={selectedProgram}
            isLoading={isLoading}
            t={t}
            lang={lang}
            selectedJurisdiction={territory}
            onSelectJurisdiction={(jur) => {
              setFilters((prev) => ({ ...prev, jurisdiction: jur }));
              if (!jur) setPersonalizedProfile(prev => ({ ...prev, jurisdiction: '' }));
            }}
            guidance={
              selectedProgram && (personalizedApplied || filters.jurisdiction)
                ? evaluateProgramGuidance(selectedProgram, {
                    ...personalizedProfile,
                    jurisdiction: territory,
                    age: personalizedProfile.age || filters.age,
                  })
                : undefined
            }
            isFavorite={
              selectedProgram ? isFavorite(selectedProgram.programId) : false
            }
            onToggleFavorite={handleToggleFavoriteWithFeedback}
            onBack={handleBackFromDetail}
            onReportIncorrect={() => setFooterInfoTopic('report')}
          />
        )}

        {routeMatch.view === 'favorites' && (
          <FavoritesPage
            t={t}
            lang={lang}
            favoritePrograms={favoritePrograms}
            selectedJurisdiction={territory}
            favoriteIds={favoriteIds}
            onToggleFavorite={handleToggleFavoriteWithFeedback}
            onClearAll={clearAllFavorites}
            onOpenDetail={(id) => navigate(buildProgramDetailPath(id))}
            onBrowsePrograms={() => navigate(RUTA55_CONFIG.routes.search)}
            showAlertsForm={RUTA55_CONFIG.formsPublicEnabled || mode === 'preview'}
          />
        )}

        {routeMatch.view === 'how-it-works' && (
          <HowItWorksPage
            t={t}
            onStartSearch={() => navigate(RUTA55_CONFIG.routes.search)}
          />
        )}
      </main>

      <QuickDetailDrawer
        program={quickPreviewProgram && programForJurisdiction(quickPreviewProgram, territory)}
        t={t}
        lang={lang}
        onClose={() => setQuickPreviewId(null)}
        onOpenFullPage={(id) => {
          setQuickPreviewId(null);
          navigate(buildProgramDetailPath(id));
        }}
      />

      <footer className="brand-footer ruta55-no-print bg-[#0C2339] text-white py-10 px-4 sm:px-6 lg:px-8 mt-12 border-t-4 border-[#F4AB24]">
        <div className="max-w-7xl mx-auto space-y-6">
          <div className="rounded-2xl bg-[#006A64]/35 border border-[#F4AB24]/50 p-4 sm:p-5">
            <p className="text-sm sm:text-base font-extrabold text-white leading-relaxed">
              {isEn
                ? 'Using Your Path 55+ is completely free. We will never ask for your Social Security number, bank information, or payments to browse this directory.'
                : 'Consultar Tu Ruta 55+ es completamente gratis. Nunca te pediremos tu número de Seguro Social, información bancaria ni pagos para consultar este directorio.'}
            </p>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 text-left">
              <p className="text-base font-extrabold text-[#F4AB24]">
                {t.footer.credit}
              </p>
              <p className="text-sm text-white/95">{t.footer.disclaimer}</p>
              <p className="text-sm text-white/90">{t.footer.privacyNote}</p>

              <nav
                aria-label={isEn ? 'Transparency and safety links' : 'Enlaces de transparencia y seguridad'}
                className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-2"
              >
                <button
                  type="button"
                  onClick={() => setFooterInfoTopic('privacy')}
                  className="min-h-[44px] inline-flex items-center text-sm font-bold text-[#FAFBF8] hover:text-[#F4AB24] underline cursor-pointer"
                >
                  {isEn ? 'Privacy Policy' : 'Política de privacidad'}
                </button>
                <button
                  type="button"
                  onClick={() => setFooterInfoTopic('terms')}
                  className="min-h-[44px] inline-flex items-center text-sm font-bold text-[#FAFBF8] hover:text-[#F4AB24] underline cursor-pointer"
                >
                  {isEn ? 'Terms of Use' : 'Términos de uso'}
                </button>
                <button
                  type="button"
                  onClick={() => setFooterInfoTopic('contact')}
                  className="min-h-[44px] inline-flex items-center text-sm font-bold text-[#FAFBF8] hover:text-[#F4AB24] underline cursor-pointer"
                >
                  {isEn ? 'Contact' : 'Contacto'}
                </button>
                <button
                  type="button"
                  onClick={() => navigate(RUTA55_CONFIG.routes.howItWorks)}
                  className="min-h-[44px] inline-flex items-center text-sm font-bold text-[#FAFBF8] hover:text-[#F4AB24] underline cursor-pointer"
                >
                  {isEn ? 'How we verify information' : 'Cómo verificamos la información'}
                </button>
                <button
                  type="button"
                  onClick={() => setFooterInfoTopic('report')}
                  className="min-h-[44px] inline-flex items-center text-sm font-bold text-[#FAFBF8] hover:text-[#F4AB24] underline cursor-pointer"
                >
                  {isEn ? 'Report incorrect information' : 'Reportar información incorrecta'}
                </button>
                <button
                  type="button"
                  onClick={() => setFooterInfoTopic('scam')}
                  className="min-h-[44px] inline-flex items-center text-sm font-bold text-[#F4AB24] hover:text-white underline cursor-pointer"
                >
                  {isEn ? 'Scam prevention' : 'Prevención de estafas'}
                </button>
              </nav>

              {mode === 'preview' && (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => navigate(RUTA55_CONFIG.routes.admin)}
                    className="min-h-[44px] inline-flex items-center text-xs font-bold text-[#F4AB24] underline cursor-pointer"
                  >
                    {isEn ? 'Technical Diagnostics (Preview)' : 'Diagnóstico técnico (Preview)'}
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() =>
                typeof window !== 'undefined' &&
                window.scrollTo({ top: 0, behavior: 'smooth' })
              }
              className="min-h-[48px] self-start lg:self-end inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-[#0C2339] hover:bg-[#F4AB24] text-sm font-extrabold cursor-pointer shrink-0"
            >
              <ArrowUp className="w-4 h-4" aria-hidden="true" />
              <span>{isEn ? 'Back to top' : 'Volver arriba'}</span>
            </button>
          </div>
        </div>
      </footer>

      {footerInfoTopic && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ruta55-footer-dialog-title"
          className="fixed inset-0 z-50 bg-[#0C2339]/60 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl border border-[#0C2339]/15">
            <div className="flex items-start justify-between gap-3">
              <h2
                id="ruta55-footer-dialog-title"
                className="text-xl font-extrabold text-[#0C2339]"
              >
                {footerInfoTopic === 'privacy'
                  ? isEn
                    ? 'Privacy Policy'
                    : 'Política de privacidad'
                  : footerInfoTopic === 'terms'
                    ? isEn
                      ? 'Terms of Use'
                      : 'Términos de uso'
                    : footerInfoTopic === 'contact'
                      ? isEn
                        ? 'Contact & Official Channels'
                        : 'Contacto y canales oficiales'
                      : footerInfoTopic === 'report'
                        ? isEn
                          ? 'Report Incorrect Information'
                          : 'Reportar información incorrecta'
                        : isEn
                          ? 'Scam Prevention'
                          : 'Prevención de estafas'}
              </h2>
              <button
                type="button"
                onClick={() => setFooterInfoTopic(null)}
                aria-label={isEn ? 'Close' : 'Cerrar'}
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-[#0C2339]/20 text-[#0C2339] cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <p className="text-sm sm:text-base text-[#0C2339] leading-relaxed">
              {footerInfoTopic === 'privacy'
                ? isEn
                  ? 'Your Path 55+ processes your guided questionnaire answers only inside your browser. Sensitive immigration, financial, or health answers are never saved in cookies, server logs, databases, or shared PDFs.'
                  : 'Tu Ruta 55+ procesa tus respuestas del orientador únicamente en tu navegador. Nunca guardamos datos migratorios, financieros o de salud en cookies, registros del servidor, bases de datos ni PDFs.'
                : footerInfoTopic === 'terms'
                  ? isEn
                    ? 'Your Path 55+ is an independent educational resource created by Perquin de León and is not affiliated with or endorsed by any government agency. Eligibility and benefit approvals are determined exclusively by each official entity.'
                    : 'Tu Ruta 55+ es un recurso educativo independiente creado por Perquin de León y no está afiliado ni respaldado por organismos gubernamentales. La elegibilidad y aprobación corresponden exclusivamente a cada entidad oficial.'
                  : footerInfoTopic === 'contact'
                    ? isEn
                      ? 'Public contact: info@perquindeleon.com. To apply or confirm benefits, always use the official phone numbers and websites listed inside each program card. Perquin de León does not process applications on behalf of agencies.'
                      : 'Contacto público: info@perquindeleon.com. Para solicitar o confirmar ayudas, utiliza siempre los teléfonos y enlaces oficiales indicados dentro de cada ficha. Perquin de León no tramita solicitudes en nombre de agencias.'
                    : footerInfoTopic === 'report'
                      ? isEn
                        ? 'Each program sheet displays its verification date and official source links. Editorial updates are reviewed periodically before public release.'
                        : 'Cada ficha muestra su fecha de revisión y fuentes oficiales. Las actualizaciones editoriales se revisan periódicamente antes de su publicación.'
                      : isEn
                        ? 'Using Your Path 55+ is 100% free. Never share your Social Security number, bank routing numbers, or payment cards with anyone claiming to charge to apply for government programs.'
                        : 'Consultar Tu Ruta 55+ es 100% gratis. Nunca compartas tu número de Seguro Social, cuentas bancarias ni tarjetas para solicitar ayudas públicas.'}
            </p>
            {(RUTA55_CONFIG.formsPublicEnabled || mode === 'preview') &&
              (footerInfoTopic === 'report' || footerInfoTopic === 'contact') && (
              <FooterIntakeForm
                kind={footerInfoTopic === 'report' ? 'report_incorrect' : 'general_contact'}
                lang={lang}
                programId={selectedProgram?.programId}
              />
            )}
            <div className="pt-2 text-right">
              <button
                type="button"
                onClick={() => setFooterInfoTopic(null)}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-[#0C2339] text-white text-sm font-extrabold cursor-pointer"
              >
                {isEn ? 'Close' : 'Cerrar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {miRutaToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 bg-[#0C2339] text-[#F4AB24] px-5 py-2.5 rounded-full shadow-lg text-sm font-extrabold border border-[#F4AB24]/40"
        >
          {miRutaToast}
        </div>
      )}

      <MobileBottomBar
        lang={lang}
        activeView={routeMatch.view}
        favoritesCount={favoriteIds.length}
        onNavigate={navigate}
        onExplore={() => {
          setResultsView('map');
          if (routeMatch.view !== 'search') {
            navigate(RUTA55_CONFIG.routes.search);
          } else {
            document
              .getElementById('ruta55-results-section')
              ?.scrollIntoView?.({ behavior: 'smooth' });
          }
        }}
      />
    </div>
  );
};

export default Ruta55App;
