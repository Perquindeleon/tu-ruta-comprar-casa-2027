import React, { useEffect, useState } from 'react';
import { ArrowRight, BookmarkCheck, FileText, Search } from 'lucide-react';

interface Ruta55ShowcaseCarouselProps {
  isEn: boolean;
  onOpenRuta55: () => void;
}

interface ShowcaseSlide {
  id: string;
  stepLabelEs: string;
  stepLabelEn: string;
  badgeEs: string;
  badgeEn: string;
  titleEs: string;
  titleEn: string;
  exampleEs: string;
  exampleEn: string;
  image: string;
  icon: React.ReactNode;
}

const SLIDES: ShowcaseSlide[] = [
  {
    id: 'search',
    stepLabelEs: 'Paso 1 · Buscador',
    stepLabelEn: 'Step 1 · Search',
    badgeEs: 'FL y PR',
    badgeEn: 'FL & PR',
    titleEs: 'Filtra por estado y edad en segundos',
    titleEn: 'Filter by state and age in seconds',
    exampleEs: 'Ej.: Florida, 65 años → Medicare, SNAP, FPL Care To Share',
    exampleEn: 'Ex.: Florida, age 65 → Medicare, SNAP, FPL Care To Share',
    image: '/showcase/step1-buscar.png',
    icon: <Search className="w-4 h-4 text-[#006A64]" aria-hidden="true" />,
  },
  {
    id: 'detail',
    stepLabelEs: 'Paso 2 · Ficha clara',
    stepLabelEn: 'Step 2 · Clear guide',
    badgeEs: 'OFICIAL',
    badgeEn: 'OFFICIAL',
    titleEs: 'Requisitos, contacto y enlace oficial',
    titleEn: 'Requirements, phone & official link',
    exampleEs: 'Ej.: SNAP Florida → enlace directo a DCF MyACCESS',
    exampleEn: 'Ex.: SNAP Florida → direct link to DCF MyACCESS',
    image: '/showcase/step2-ficha.png',
    icon: <FileText className="w-4 h-4 text-[#006A64]" aria-hidden="true" />,
  },
  {
    id: 'miruta',
    stepLabelEs: 'Paso 3 · Mi Ruta',
    stepLabelEn: 'Step 3 · My Path',
    badgeEs: 'GRATIS',
    badgeEn: 'FREE',
    titleEs: 'Guarda ayudas y descarga tu resumen PDF',
    titleEn: 'Save benefits & download your PDF',
    exampleEs: 'Ej.: Lista de documentos marcada y lista para compartir',
    exampleEn: 'Ex.: Document checklist saved and ready to share',
    image: '/showcase/step3-miruta.png',
    icon: <BookmarkCheck className="w-4 h-4 text-[#006A64]" aria-hidden="true" />,
  },
];

const AUTO_ADVANCE_MS = 4500;

export const Ruta55ShowcaseCarousel: React.FC<Ruta55ShowcaseCarouselProps> = ({
  isEn,
  onOpenRuta55,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % SLIDES.length);
    }, AUTO_ADVANCE_MS);
    return () => window.clearInterval(timer);
  }, [isPaused]);

  const prevIndex = (activeIndex - 1 + SLIDES.length) % SLIDES.length;
  const nextIndex = (activeIndex + 1) % SLIDES.length;

  const renderCard = (slide: ShowcaseSlide, slot: 'prev' | 'center' | 'next') => {
    const isCenter = slot === 'center';
    const positionClasses =
      slot === 'center'
        ? 'relative z-20 w-[86%] sm:w-[78%] mx-auto bg-white shadow-2xl scale-100 opacity-100 border border-white'
        : slot === 'prev'
          ? 'hidden sm:block absolute left-0 top-1/2 -translate-y-1/2 -translate-x-[58%] z-10 w-[68%] bg-white/70 backdrop-blur-md shadow-lg scale-[0.86] opacity-75 border border-white/50 cursor-pointer hover:opacity-90'
          : 'hidden sm:block absolute right-0 top-1/2 -translate-y-1/2 translate-x-[58%] z-10 w-[68%] bg-white/70 backdrop-blur-md shadow-lg scale-[0.86] opacity-75 border border-white/50 cursor-pointer hover:opacity-90';

    return (
      <div
        key={`${slide.id}-${slot}`}
        onClick={() => {
          if (slot === 'prev') setActiveIndex(prevIndex);
          if (slot === 'next') setActiveIndex(nextIndex);
        }}
        className={`rounded-2xl p-3.5 sm:p-4 transition-all duration-500 ease-out ${positionClasses}`}
        aria-hidden={!isCenter}
      >
        {/* Card header */}
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-7 h-7 rounded-lg bg-[#E8F4F1] flex items-center justify-center shrink-0">
              {slide.icon}
            </span>
            <div className="min-w-0 text-left">
              <span className="block text-[11px] font-extrabold text-[#006A64] uppercase tracking-wider truncate">
                {isEn ? slide.stepLabelEn : slide.stepLabelEs}
              </span>
              <span className="block text-xs sm:text-sm font-extrabold text-[#0C2339] truncate">
                {isEn ? slide.titleEn : slide.titleEs}
              </span>
            </div>
          </div>
          <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-extrabold text-emerald-800">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
            {isEn ? slide.badgeEn : slide.badgeEs}
          </span>
        </div>

        {/* App Screenshot Preview */}
        <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-50 aspect-[16/10]">
          <img
            src={slide.image}
            alt={isEn ? slide.titleEn : slide.titleEs}
            className="w-full h-full object-cover object-top"
            loading="eager"
          />
          {isCenter && (
            <div
              key={`scan-${activeIndex}`}
              className="ruta55-scan-beam pointer-events-none absolute inset-x-0 h-0.5 bg-gradient-to-r from-transparent via-[#F4AB24] to-transparent opacity-80"
              aria-hidden="true"
            />
          )}
        </div>

        {/* Example caption + CTA */}
        <p className="mt-2.5 text-[11px] sm:text-xs font-semibold text-[#486375] text-left truncate">
          {isEn ? slide.exampleEn : slide.exampleEs}
        </p>

        {isCenter && (
          <button
            type="button"
            onClick={onOpenRuta55}
            className="mt-3 w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#0C2339] hover:bg-[#006A64] text-white text-xs font-extrabold cursor-pointer transition-colors"
          >
            <span>
              {isEn ? 'Try Your Path 55+ now' : 'Probar Tu Ruta 55+ ahora'}
            </span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}
      </div>
    );
  };

  return (
    <div
      className="relative w-full rounded-2xl overflow-hidden border-2 border-[#0C2339]/15 shadow-md bg-[#0C2339]"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
    >
      <style>{`
        @keyframes ruta55ScanBeam {
          0% { top: 0%; opacity: 0.9; }
          100% { top: 100%; opacity: 0; }
        }
        .ruta55-scan-beam {
          animation: ruta55ScanBeam 1.1s ease-out 1 forwards;
        }
        @media (prefers-reduced-motion: reduce) {
          .ruta55-scan-beam {
            animation: none !important;
            opacity: 0 !important;
          }
        }
      `}</style>

      {/* Backdrop editorial photo */}
      <img
        src="/ruta55-hero-960.webp"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover object-center scale-105 opacity-75"
      />
      <div
        className="absolute inset-0 bg-gradient-to-b from-[#0C2339]/60 via-[#0C2339]/35 to-[#0C2339]/85"
        aria-hidden="true"
      />

      {/* Top mini label */}
      <div className="relative z-20 flex items-center justify-between px-4 pt-3.5 pb-1">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-white/95 bg-[#0C2339]/65 backdrop-blur-xs px-2.5 py-1 rounded-full border border-white/20">
          <span className="w-2 h-2 rounded-full bg-[#F4AB24]" aria-hidden="true" />
          {isEn ? 'How Your Path 55+ works' : 'Cómo funciona Tu Ruta 55+'}
        </span>
        <span className="text-[11px] font-bold text-white/90 bg-[#0C2339]/55 px-2.5 py-1 rounded-full">
          perquindeleon.com/tu-ruta-55 · /55
        </span>
      </div>

      {/* 3-card depth carousel */}
      <div className="relative z-20 px-3 sm:px-4 pt-3 pb-4 flex items-center justify-center min-h-[300px] sm:min-h-[330px]">
        {renderCard(SLIDES[prevIndex], 'prev')}
        {renderCard(SLIDES[activeIndex], 'center')}
        {renderCard(SLIDES[nextIndex], 'next')}
      </div>

      {/* 3-segment Dribbble-style progress indicator */}
      <div
        className="relative z-20 flex items-center justify-center gap-2 pb-4 px-6"
        role="tablist"
        aria-label={isEn ? 'Usage examples' : 'Ejemplos de uso'}
      >
        {SLIDES.map((slide, idx) => {
          const active = idx === activeIndex;
          return (
            <button
              key={slide.id}
              type="button"
              role="tab"
              aria-selected={active}
              aria-label={isEn ? slide.stepLabelEn : slide.stepLabelEs}
              onClick={() => setActiveIndex(idx)}
              className="py-2 px-1 cursor-pointer focus:outline-none"
            >
              <span
                className={`block rounded-full transition-all duration-300 ${
                  active
                    ? 'w-12 h-1.5 bg-white shadow-xs'
                    : 'w-8 h-1 bg-white/40 hover:bg-white/70'
                }`}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
};
