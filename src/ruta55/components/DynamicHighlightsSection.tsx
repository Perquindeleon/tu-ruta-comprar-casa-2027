import React, { useMemo } from 'react';
import { ArrowRight, Clock, Sparkles } from 'lucide-react';
import type { DirectoryMode, ProgramRecord, Ruta55Language } from '../types';
import { filterVisiblePrograms, normalizeSearchText } from '../utils/filterEngine';

interface DynamicHighlightsSectionProps {
  programs: ProgramRecord[];
  mode: DirectoryMode;
  lang: Ruta55Language;
  onOpenDetail: (programId: string) => void;
}

/**
 * Dynamic recurrence sections derived strictly from real approved programs.
 * Never displays invented counts or empty placeholder sections.
 */
export const DynamicHighlightsSection: React.FC<
  DynamicHighlightsSectionProps
> = ({ programs, mode, lang, onOpenDetail }) => {
  const isEn = lang === 'en';
  const visible = useMemo(
    () => filterVisiblePrograms(programs, mode),
    [programs, mode]
  );

  const buckets = useMemo(() => {
    const recentlyUpdated = [...visible]
      .filter((p) => Boolean(p.checkedOn))
      .sort((a, b) => b.checkedOn.localeCompare(a.checkedOn))
      .slice(0, 3);

    const openNow = visible
      .filter((p) => p.availabilityStatus === 'open_applications')
      .slice(0, 3);

    const age55to59 = visible
      .filter((p) => p.minAge !== null && p.minAge <= 59)
      .slice(0, 3);

    const age60to64 = visible
      .filter((p) => p.minAge !== null && p.minAge >= 60 && p.minAge <= 64)
      .slice(0, 3);

    const age65Plus = visible
      .filter((p) => p.minAge !== null && p.minAge >= 65)
      .slice(0, 3);

    const caregivers = visible
      .filter((p) =>
        normalizeSearchText(
          `${p.categoryEs} ${p.summaryEs} ${p.eligibility?.criteriaEs ?? ''}`
        ).includes('cuidador')
      )
      .slice(0, 3);

    const list = [
      {
        id: 'updated',
        title: isEn ? 'Recently verified' : 'Ayudas recientemente verificadas',
        items: recentlyUpdated,
      },
      {
        id: 'open',
        title: isEn
          ? 'Programs with open applications'
          : 'Programas que abrieron solicitudes',
        items: openNow,
      },
      {
        id: '55-59',
        title: isEn ? 'For ages 55 to 59' : 'Ayudas para personas de 55 a 59 años',
        items: age55to59,
      },
      {
        id: '60-64',
        title: isEn ? 'For ages 60 to 64' : 'Ayudas para personas de 60 a 64 años',
        items: age60to64,
      },
      {
        id: '65-plus',
        title: isEn ? 'For ages 65 and older' : 'Ayudas para personas de 65 años en adelante',
        items: age65Plus,
      },
      {
        id: 'caregivers',
        title: isEn ? 'Resources for caregivers' : 'Recursos para cuidadores',
        items: caregivers,
      },
    ];

    return list.filter((b) => b.items.length > 0);
  }, [visible, isEn]);

  if (buckets.length === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby="ruta55-highlights-heading"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6"
    >
      <div className="flex items-center gap-2.5">
        <Sparkles className="w-6 h-6 text-[#006A64]" aria-hidden="true" />
        <h2
          id="ruta55-highlights-heading"
          className="text-2xl font-extrabold text-[#0C2339]"
        >
          {isEn
            ? 'Highlights from verified programs'
            : 'Destacados según tu edad y situación'}
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {buckets.map((bucket) => (
          <div
            key={bucket.id}
            className="bg-white rounded-2xl border border-[#0C2339]/12 p-5 shadow-xs space-y-3"
          >
            <h3 className="text-lg font-extrabold text-[#0C2339]">
              {bucket.title}
            </h3>
            <ul className="space-y-2.5">
              {bucket.items.map((item) => (
                <li key={item.programId}>
                  <button
                    type="button"
                    onClick={() => onOpenDetail(item.programId)}
                    className="w-full text-left p-3 rounded-xl bg-[#FAFBF8] hover:bg-[#E8F4F1] border border-[#0C2339]/10 transition-colors flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <span className="min-w-0">
                      <span className="block font-bold text-sm text-[#0C2339] truncate">
                        {item.nameOfficial}
                      </span>
                      {item.checkedOn && (
                        <span className="inline-flex items-center gap-1 text-xs text-[#486375] mt-0.5">
                          <Clock className="w-3 h-3" aria-hidden="true" />
                          <span>{item.checkedOn}</span>
                        </span>
                      )}
                    </span>
                    <ArrowRight
                      className="w-4 h-4 text-[#006A64] shrink-0"
                      aria-hidden="true"
                    />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
};
