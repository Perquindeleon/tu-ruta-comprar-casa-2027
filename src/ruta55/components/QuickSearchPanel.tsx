import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { RUTA55_CATEGORIES, US_JURISDICTIONS } from '../data/config';
import { Ruta55Translations } from '../i18n/translations';
import {
  PersonalizedProfile,
  QuickSearchFilters,
  Ruta55Language,
} from '../types';
import { validateAgeInput } from '../utils/zipLookup';
import { PersonalizedSearchWizard } from './PersonalizedSearchWizard';

interface QuickSearchPanelProps {
  t: Ruta55Translations;
  lang: Ruta55Language;
  variant?: 'hero' | 'full';
  activeTab: 'quick' | 'personalized';
  onTabChange: (tab: 'quick' | 'personalized') => void;
  filters: QuickSearchFilters;
  onFiltersChange: (next: QuickSearchFilters) => void;
  onClearFilters: () => void;
  onSubmitSearch: () => void;
  onStartGuided?: () => void;
  onExploreAll?: () => void;
  profile: PersonalizedProfile;
  personalizedApplied?: boolean;
  onChangeProfile: (next: PersonalizedProfile) => void;
  onClearProfile: () => void;
  onApplyPersonalized: () => void;
  onEditPersonalized?: () => void;
}

export const QuickSearchPanel: React.FC<QuickSearchPanelProps> = ({
  t,
  lang,
  variant = 'full',
  activeTab,
  onTabChange,
  filters,
  onFiltersChange,
  onClearFilters,
  onSubmitSearch,
  onStartGuided,
  onExploreAll,
  profile,
  personalizedApplied = false,
  onChangeProfile,
  onClearProfile,
  onApplyPersonalized,
  onEditPersonalized,
}) => {
  const isEn = lang === 'en';
  const [ageDraft, setAgeDraft] = useState(filters.age);
  const [ageError, setAgeError] = useState<string | null>(null);
  const [emptyCriteriaHint, setEmptyCriteriaHint] = useState(false);
  const [showMoreHeroFilters, setShowMoreHeroFilters] = useState(false);

  const isForFamily =
    profile.recipient === 'partner' ||
    profile.recipient === 'parents' ||
    profile.recipient === 'other_family';

  const whereLabel = isEn
    ? isForFamily
      ? 'Where do they live?'
      : 'Where do you live?'
    : isForFamily
      ? '¿Dónde vive?'
      : '¿Dónde vives?';

  const ageQuestionLabel = isEn
    ? isForFamily
      ? 'How old are they? (optional)'
      : 'How old are you? (optional)'
    : isForFamily
      ? '¿Qué edad tiene? (opcional)'
      : '¿Qué edad tienes? (opcional)';

  const helpLabel = isEn
    ? isForFamily
      ? 'What help do they need?'
      : 'What help do you need?'
    : isForFamily
      ? '¿Qué ayuda necesita?'
      : '¿Qué ayuda necesitas?';

  // Sync draft when filters.age is cleared externally
  React.useEffect(() => {
    setAgeDraft(filters.age);
    if (!filters.age) setAgeError(null);
  }, [filters.age]);

  const handleAgeChange = (val: string) => {
    setAgeDraft(val);
    const check = validateAgeInput(val);
    if (!check.valid) {
      setAgeError(
        isEn
          ? 'Enter a whole age between 18 and 115 (or leave blank).'
          : 'Ingresa una edad entera entre 18 y 115 años (o déjalo vacío).'
      );
      // Do NOT apply invalid age to active filters or chips
      onFiltersChange({ ...filters, age: '' });
      return;
    }
    setAgeError(null);
    onFiltersChange({ ...filters, age: val.trim() });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateAgeInput(ageDraft).valid) {
      setAgeError(
        isEn
          ? 'Enter a whole age between 18 and 115 (or leave blank).'
          : 'Ingresa una edad entera entre 18 y 115 años (o déjalo vacío).'
      );
      return;
    }
    const hasAnyCriterion =
      Boolean(filters.jurisdiction) ||
      Boolean(ageDraft.trim()) ||
      Boolean(filters.category) ||
      filters.selectedCategories.length > 0 ||
      Boolean(filters.keyword.trim());

    if (!hasAnyCriterion) {
      setEmptyCriteriaHint(true);
      return;
    }
    setEmptyCriteriaHint(false);
    onSubmitSearch();
  };

  const quickFormContent = (
    <form onSubmit={handleSubmit} noValidate className="space-y-2.5 sm:space-y-4">
      {/* Recipient toggle: Para mí / Para un familiar */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-extrabold uppercase tracking-wider text-[#486375] mr-1">
          {isEn ? 'Searching for:' : 'Buscando para:'}
        </span>
        <div
          role="group"
          aria-label={isEn ? 'Who needs help' : 'Para quién buscas ayuda'}
          className="inline-flex rounded-xl bg-[#FAFBF8] p-1 border border-[#0C2339]/15"
        >
          <button
            type="button"
            aria-pressed={!isForFamily}
            onClick={() =>
              onChangeProfile({
                ...profile,
                recipient: 'self',
                searchingForFamilyMember: false,
              })
            }
            className={`min-h-[44px] px-3.5 py-1.5 rounded-lg text-sm font-extrabold cursor-pointer transition-colors ${
              !isForFamily
                ? 'bg-[#0C2339] text-white'
                : 'text-[#0C2339] hover:bg-white'
            }`}
          >
            {isEn ? 'For me' : 'Para mí'}
          </button>
          <button
            type="button"
            aria-pressed={isForFamily}
            onClick={() =>
              onChangeProfile({
                ...profile,
                recipient: 'other_family',
                searchingForFamilyMember: true,
              })
            }
            className={`min-h-[44px] px-3.5 py-1.5 rounded-lg text-sm font-extrabold cursor-pointer transition-colors ${
              isForFamily
                ? 'bg-[#006A64] text-white'
                : 'text-[#0C2339] hover:bg-white'
            }`}
          >
            {isEn ? 'For a family member' : 'Para un familiar'}
          </button>
        </div>
      </div>

      <div
        className={`grid grid-cols-1 sm:grid-cols-2 ${
          variant === 'hero' ? 'gap-2 sm:gap-3' : 'lg:grid-cols-4 gap-4'
        }`}
      >
        <div>
          <label
            htmlFor={`${variant}-quick-jurisdiction`}
            className="block text-sm font-bold text-[#0C2339] mb-1"
          >
            {whereLabel}
          </label>
          <select
            id={`${variant}-quick-jurisdiction`}
            value={filters.jurisdiction}
            onChange={(e) => {
              setEmptyCriteriaHint(false);
              onFiltersChange({ ...filters, jurisdiction: e.target.value });
            }}
            className="w-full min-h-[44px] sm:min-h-[48px] px-3.5 py-1.5 sm:py-2 rounded-xl border border-[#0C2339]/25 bg-white text-[#0C2339] text-base"
          >
            <option value="">{t.search.jurisdictionPlaceholder}</option>
            {US_JURISDICTIONS.map((j) => (
              <option key={j.code} value={j.code}>
                {isEn ? j.labelEn : j.labelEs}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor={`${variant}-quick-age`}
            className="block text-sm font-bold text-[#0C2339] mb-1"
          >
            {ageQuestionLabel}
          </label>
          <input
            id={`${variant}-quick-age`}
            type="number"
            min={18}
            max={115}
            step={1}
            value={ageDraft}
            onChange={(e) => {
              setEmptyCriteriaHint(false);
              handleAgeChange(e.target.value);
            }}
            placeholder={t.search.agePlaceholder}
            aria-invalid={Boolean(ageError)}
            className={`w-full min-h-[48px] px-3.5 py-2 rounded-xl border bg-white text-[#0C2339] text-base ${
              ageError ? 'border-rose-500' : 'border-[#0C2339]/25'
            }`}
          />
          {ageError && (
            <p className="mt-1 text-xs font-bold text-rose-700 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{ageError}</span>
            </p>
          )}
        </div>

        {variant === 'hero' && (
          <div className="sm:hidden">
            <button
              type="button"
              onClick={() => setShowMoreHeroFilters((v) => !v)}
              aria-expanded={showMoreHeroFilters}
              className="min-h-[44px] w-full flex items-center justify-between px-3.5 py-2 rounded-xl border border-[#0C2339]/20 bg-[#FAFBF8] text-sm font-bold text-[#0C2339] cursor-pointer"
            >
              <span>
                {isEn
                  ? 'More filters (category or keyword)'
                  : 'Más filtros (categoría o palabra clave)'}
              </span>
              <span className="text-[#006A64] font-extrabold">
                {showMoreHeroFilters ? '−' : '+'}
              </span>
            </button>
          </div>
        )}

        <div
          className={
            variant === 'hero' && !showMoreHeroFilters ? 'hidden sm:block' : 'block'
          }
        >
          <label
            htmlFor={`${variant}-quick-category`}
            className="block text-sm font-bold text-[#0C2339] mb-1"
          >
            {helpLabel}
          </label>
          <select
            id={`${variant}-quick-category`}
            value={filters.category}
            onChange={(e) => {
              setEmptyCriteriaHint(false);
              onFiltersChange({
                ...filters,
                category: e.target.value,
                selectedCategories: [],
              });
            }}
            className="w-full min-h-[48px] px-3.5 py-2 rounded-xl border border-[#0C2339]/25 bg-white text-[#0C2339] text-base"
          >
            <option value="">
              {isEn ? 'Not sure / Explore options' : 'No sé qué elegir / Explorar opciones'}
            </option>
            {RUTA55_CATEGORIES.map((cat) => (
              <option key={cat.slug} value={cat.slug}>
                {isEn ? cat.labelEn : cat.labelEs}
              </option>
            ))}
          </select>
        </div>

        <div
          className={
            variant === 'hero' && !showMoreHeroFilters ? 'hidden sm:block' : 'block'
          }
        >
          <label
            htmlFor={`${variant}-quick-keyword`}
            className="block text-sm font-bold text-[#0C2339] mb-1"
          >
            {t.search.keywordLabel}
          </label>
          <input
            id={`${variant}-quick-keyword`}
            type="text"
            value={filters.keyword}
            onChange={(e) => {
              setEmptyCriteriaHint(false);
              onFiltersChange({ ...filters, keyword: e.target.value });
            }}
            placeholder={t.search.keywordPlaceholder}
            className="w-full min-h-[48px] px-3.5 py-2 rounded-xl border border-[#0C2339]/25 bg-white text-[#0C2339] text-base"
          />
        </div>
      </div>

      {emptyCriteriaHint && (
        <div
          role="status"
          className="rounded-xl bg-[#E8F4F1] border border-[#006A64]/30 px-4 py-2.5 text-sm font-bold text-[#0C2339] flex flex-wrap items-center justify-between gap-2"
        >
          <span>
            {isEn
              ? 'Choose at least a state, age, category or keyword — or explore all programs.'
              : 'Elige al menos un estado, edad, categoría o palabra clave — o explora todos los programas.'}
          </span>
          {onExploreAll && (
            <button
              type="button"
              onClick={onExploreAll}
              className="text-sm font-extrabold text-[#006A64] underline cursor-pointer"
            >
              {isEn ? 'Explore all programs →' : 'Explorar todos los programas →'}
            </button>
          )}
        </div>
      )}

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 sm:gap-3 pt-0.5 sm:pt-1">
        <button
          type="submit"
          className={`min-h-[48px] sm:min-h-[52px] inline-flex items-center justify-center gap-2.5 px-7 py-2.5 sm:py-3 rounded-xl text-base sm:text-lg font-extrabold shadow-xs transition-colors cursor-pointer ${
            variant === 'hero'
              ? 'bg-[#F4AB24] hover:bg-[#e09b19] text-[#0C2339]'
              : 'bg-[#006A64] hover:bg-[#0C2339] text-white'
          }`}
        >
          <Search className="w-5 h-5" aria-hidden="true" />
          <span>
            {isEn
              ? isForFamily
                ? 'Find benefits for my family member'
                : 'Find benefits for me'
              : isForFamily
                ? 'Encontrar ayudas para mi familiar'
                : 'Encontrar ayudas para mí'}
          </span>
        </button>

        {variant === 'hero' ? (
          <div className="flex flex-wrap items-center gap-4 text-sm font-bold">
            {onStartGuided && (
              <button
                type="button"
                onClick={onStartGuided}
                className="text-[#006A64] hover:text-[#0C2339] underline cursor-pointer min-h-[44px] px-1 inline-flex items-center"
              >
                {isEn ? 'I prefer guided help' : 'Prefiero que me guíen'}
              </button>
            )}
            {onExploreAll && (
              <button
                type="button"
                onClick={onExploreAll}
                className="text-[#0C2339] hover:text-[#006A64] underline cursor-pointer min-h-[44px] px-1 inline-flex items-center"
              >
                {isEn ? 'Explore all programs' : 'Explorar todos los programas'}
              </button>
            )}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              setAgeError(null);
              setEmptyCriteriaHint(false);
              setAgeDraft('');
              onClearFilters();
            }}
            className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-[#0C2339]/20 bg-[#FAFBF8] hover:bg-[#E8F4F1] text-[#0C2339] text-base font-bold transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>{t.search.clearButton}</span>
          </button>
        )}
      </div>
    </form>
  );

  if (variant === 'hero') {
    return (
      <div className="bg-white rounded-2xl border border-[#0C2339]/12 shadow-sm p-4 sm:p-6">
        {quickFormContent}
      </div>
    );
  }

  return (
    <section
      id="ruta55-search-panel"
      aria-labelledby="ruta55-search-heading"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8"
    >
      <div className="bg-white rounded-2xl border border-[#0C2339]/12 shadow-xs p-5 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <h2
            id="ruta55-search-heading"
            className="text-2xl font-extrabold text-[#0C2339]"
          >
            {t.search.sectionTitle}
          </h2>

          <div
            role="tablist"
            aria-label={t.search.sectionTitle}
            className="inline-flex rounded-xl bg-[#FAFBF8] p-1 border border-[#0C2339]/15"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'quick'}
              onClick={() => onTabChange('quick')}
              className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm sm:text-base font-bold cursor-pointer transition-colors ${
                activeTab === 'quick'
                  ? 'bg-[#0C2339] text-white'
                  : 'text-[#0C2339] hover:bg-white'
              }`}
            >
              <Search className="w-4 h-4" aria-hidden="true" />
              <span>{t.search.quickTab}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'personalized'}
              onClick={() => onTabChange('personalized')}
              className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm sm:text-base font-bold cursor-pointer transition-colors ${
                activeTab === 'personalized'
                  ? 'bg-[#006A64] text-white'
                  : 'text-[#0C2339] hover:bg-white'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
              <span>{t.search.personalizedTab}</span>
            </button>
          </div>
        </div>

        {activeTab === 'quick' ? (
          quickFormContent
        ) : personalizedApplied ? (
          <div className="bg-[#E8F4F1] border border-[#006A64]/30 rounded-2xl p-5 space-y-4">
            <div className="flex items-start gap-3">
              <CheckCircle2
                className="w-6 h-6 text-[#006A64] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div>
                <h3 className="text-lg font-extrabold text-[#0C2339]">
                  {isEn
                    ? 'Your personalized orientation is active'
                    : 'Tu orientación personalizada está aplicada'}
                </h3>
                <p className="text-sm text-[#486375] mt-1">
                  {[
                    profile.jurisdiction,
                    profile.age ? (isEn ? `Age ${profile.age}` : `${profile.age} años`) : '',
                    profile.housing === 'homeowner'
                      ? isEn
                        ? 'Homeowner'
                        : 'Propietario'
                      : profile.housing === 'renter'
                        ? isEn
                          ? 'Renter'
                          : 'Inquilino'
                        : '',
                    profile.isRuralHousing
                      ? isEn
                        ? 'Rural'
                        : 'Rural'
                      : '',
                  ]
                    .filter(Boolean)
                    .join(' · ') ||
                    (isEn
                      ? 'General orientation applied'
                      : 'Orientación general aplicada')}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              {onEditPersonalized && (
                <button
                  type="button"
                  onClick={onEditPersonalized}
                  className="min-h-[48px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0C2339] hover:bg-[#006A64] text-white text-sm font-extrabold cursor-pointer transition-colors"
                >
                  <Edit3 className="w-4 h-4" aria-hidden="true" />
                  <span>{isEn ? 'Edit answers' : 'Editar respuestas'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={onClearProfile}
                className="min-h-[48px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#0C2339]/25 bg-white hover:bg-rose-50 text-[#0C2339] text-sm font-bold cursor-pointer"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
                <span>{t.personalized.clearAllNow}</span>
              </button>
            </div>
          </div>
        ) : (
          <PersonalizedSearchWizard
            t={t}
            lang={lang}
            profile={profile}
            onChangeProfile={onChangeProfile}
            onClearProfile={onClearProfile}
            onApplyGuidance={onApplyPersonalized}
          />
        )}
      </div>
    </section>
  );
};
