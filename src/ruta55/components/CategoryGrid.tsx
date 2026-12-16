import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { RUTA55_CATEGORIES } from '../data/config';
import { Ruta55Translations } from '../i18n/translations';
import { Ruta55Language } from '../types';
import { CategoryIcon } from './CategoryIcon';

interface CategoryGridProps {
  t: Ruta55Translations;
  lang: Ruta55Language;
  countsByCategory: Record<string, number>;
  hasProgramsData: boolean;
  selectedCategory: string;
  onSelectCategory: (slug: string) => void;
}

const FEATURED_SLUGS = [
  'alimentacion',
  'alquiler-vivienda',
  'propietarios',
  'servicios-basicos',
  'medicare-medicaid',
  'medicamentos-vision-dental',
];

export const CategoryGrid: React.FC<CategoryGridProps> = ({
  t,
  lang,
  countsByCategory,
  hasProgramsData,
  selectedCategory,
  onSelectCategory,
}) => {
  const isEn = lang === 'en';
  const [showAll, setShowAll] = useState(false);

  const nonEmptyCategories = hasProgramsData
    ? RUTA55_CATEGORIES.filter((c) => (countsByCategory[c.slug] ?? 0) > 0)
    : RUTA55_CATEGORIES;

  const visibleCategories = showAll
    ? nonEmptyCategories
    : nonEmptyCategories.filter((c) => FEATURED_SLUGS.includes(c.slug));

  const finalCategories =
    visibleCategories.length > 0 ? visibleCategories : nonEmptyCategories.slice(0, 6);

  return (
    <section
      aria-labelledby="ruta55-categories-heading"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8"
    >
      <div className="mb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2
            id="ruta55-categories-heading"
            className="text-2xl sm:text-3xl font-extrabold text-[#0C2339]"
          >
            {t.categories.title}
          </h2>
          {hasProgramsData && (
            <p className="mt-1 text-base text-[#486375]">
              {t.categories.subtitle}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {finalCategories.map((cat) => {
          const count = countsByCategory[cat.slug] ?? 0;
          const isSelected = selectedCategory === cat.slug;
          const countLabel =
            count === 1
              ? `1 ${t.categories.programCountSingular}`
              : `${count} ${t.categories.programCountPlural}`;

          return (
            <button
              key={cat.slug}
              type="button"
              onClick={() => onSelectCategory(isSelected ? '' : cat.slug)}
              aria-pressed={isSelected}
              className={`text-left p-4 rounded-2xl border transition-colors flex items-center gap-3.5 cursor-pointer ${
                isSelected
                  ? 'border-[#006A64] bg-[#E8F4F1] ring-2 ring-[#F4AB24]'
                  : 'border-[#0C2339]/10 bg-white hover:border-[#006A64]/50'
              }`}
            >
              <div
                className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                  isSelected
                    ? 'bg-[#006A64] text-white'
                    : 'bg-[#E8F4F1] text-[#006A64]'
                }`}
              >
                <CategoryIcon name={cat.iconName} className="w-5 h-5" />
              </div>

              <div className="min-w-0 flex-1">
                <span className="block text-base font-extrabold text-[#0C2339] leading-snug">
                  {isEn ? cat.labelEn : cat.labelEs}
                </span>
                {hasProgramsData && (
                  <span className="block mt-0.5 text-sm font-semibold text-[#486375]">
                    {countLabel}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {(nonEmptyCategories.length > finalCategories.length || showAll) && (
        <div className="mt-5 text-center">
          <button
            type="button"
            onClick={() => setShowAll((v) => !v)}
            className="min-h-[48px] inline-flex items-center gap-2 px-6 py-2.5 rounded-xl border border-[#0C2339]/25 bg-white hover:bg-[#E8F4F1] text-[#0C2339] text-sm sm:text-base font-extrabold cursor-pointer transition-colors"
          >
            <span>
              {showAll
                ? isEn
                  ? 'Show fewer categories'
                  : 'Ver menos categorías'
                : isEn
                  ? 'View all categories'
                  : 'Ver todas las categorías'}
            </span>
            {showAll ? (
              <ChevronUp className="w-4 h-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>
      )}
    </section>
  );
};
