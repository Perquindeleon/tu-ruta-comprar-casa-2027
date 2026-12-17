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
  zoomOrigin: string;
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
    zoomOrigin: '50% 25%',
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
    zoomOrigin: '40% 20%',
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
    zoomOrigin: '50% 35%',
    icon: <BookmarkCheck className="w-4 h-4 text-[#006A64]" aria-hidden="true" />,
  },
];

const AUTO_ADVANCE_MS = 3200;

export const Ruta55ShowcaseCarousel: React.FC<Ruta55ShowcaseCarouselProps> = ({
  isEn,
  onOpenRuta55,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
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
  }, []);

  const prevIndex = (activeIndex - 1 + SLIDES.length) % SLIDES.length;
  const nextIndex = (activeIndex + 1) % SLIDES.length;

  const renderCard = (slide: ShowcaseSlide, slot: 'prev' | 'center' | 'next') => {
    const isCenter = slot === 'center';
    const positionClasses =
      slot === 'center'
        ? 'relative z-20 w-[92%] sm:w-[86%] mx-auto bg-white shadow-2xl scale-100 opacity-100 border border-white'
        : slot === 'prev'
          ? 'hidden sm:block absolute left-0 top-1/2 -translate-y-1/2 -translate-x-[66%] z-10 w-[68%] bg-white/70 backdrop-blur-md shadow-lg scale-[0.84] opacity-70 border border-white/50 cursor-pointer hover:opacity-90'
          : 'hidden sm:block absolute right-0 top-1/2 -translate-y-1/2 translate-x-[66%] z-10 w-[68%] bg-white/70 backdrop-blur-md shadow-lg scale-[0.84] opacity-70 border border-white/50 cursor-pointer hover:opacity-90';

    return (
      <div
        key={isCenter ? `${slide.id}-center-${activeIndex}` : `${slide.id}-${slot}`}
        onClick={() => {
          if (slot === 'prev') setActiveIndex(prevIndex);
          if (slot === 'next') setActiveIndex(nextIndex);
        }}
        className={`rounded-2xl p-4 sm:p-5 transition-all duration-500 ease-out ${
          isCenter ? 'ruta55-card-enter' : ''
        } ${positionClasses}`}
        aria-hidden={!isCenter}
      >
        {/* Card header */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-[#E8F4F1] flex items-center justify-center shrink-0">
              {slide.icon}
            </span>
            <div className="min-w-0 text-left">
              <span className="block text-[11px] sm:text-xs font-extrabold text-[#006A64] uppercase tracking-wider truncate">
                {isEn ? slide.stepLabelEn : slide.stepLabelEs}
              </span>
              <span className="block text-sm sm:text-base font-extrabold text-[#0C2339] truncate">
                {isEn ? slide.titleEn : slide.titleEs}
              </span>
            </div>
          </div>
          <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-extrabold text-emerald-800">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
            {isEn ? slide.badgeEn : slide.badgeEs}
          </span>
        </div>

        {/* App Screenshot Preview with active Ken Burns Zoom + Scan Beam */}
        <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-50 aspect-[16/10]">
          <img
            src={slide.image}
            alt={isEn ? slide.titleEn : slide.titleEs}
            style={{ transformOrigin: slide.zoomOrigin }}
            className={`w-full h-full object-cover object-top ${
              isCenter ? 'ruta55-active-zoom' : ''
            }`}
            loading="eager"
          />
          {isCenter && (
            <div
              className="ruta55-scan-beam pointer-events-none absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-[#F4AB24] to-transparent opacity-90"
              aria-hidden="true"
            />
          )}
        </div>

        {/* Example caption + CTA */}
        <p className="mt-3 text-xs sm:text-sm font-semibold text-[#486375] text-left truncate">
          {isEn ? slide.exampleEn : slide.exampleEs}
        </p>

        {isCenter && (
          <button
            type="button"
            onClick={onOpenRuta55}
            className="mt-3 w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0C2339] hover:bg-[#006A64] text-white text-xs sm:text-sm font-extrabold cursor-pointer transition-colors"
          >
            <span>
              {isEn ? 'Try Your Path 55+ now' : 'Probar Tu Ruta 55+ ahora'}
            </span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="relative w-full rounded-2xl overflow-hidden border-2 border-[#0C2339]/15 shadow-lg bg-[#0C2339]">
      <style>{`
        @keyframes ruta55ScanBeam {
          0% { top: 0%; opacity: 0.95; }
          100% { top: 100%; opacity: 0; }
        }
        @keyframes ruta55CardEnter {
          0% { opacity: 0.65; transform: translateX(18px) scale(0.95); }
          100% { opacity: 1; transform: translateX(0px) scale(1); }
        }
        @keyframes ruta55ActiveZoom {
          0% { transform: scale(1); }
          100% { transform: scale(1.14); }
        }
        @keyframes ruta55BarFill {
          0% { width: 0%; }
          100% { width: 100%; }
        }
        .ruta55-scan-beam {
          animation: ruta55ScanBeam 0.95s ease-out 1 forwards;
        }
        .ruta55-card-enter {
          animation: ruta55CardEnter 0.45s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .ruta55-active-zoom {
          animation: ruta55ActiveZoom 3.2s ease-out forwards;
        }
        .ruta55-bar-fill {
          animation: ruta55BarFill 3.2s linear forwards;
        }
        @media (prefers-reduced-motion: reduce) {
          .ruta55-scan-beam, .ruta55-card-enter, .ruta55-active-zoom, .ruta55-bar-fill {
            animation: none !important;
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
      <div className="relative z-20 flex items-center justify-between px-4 sm:px-5 pt-4 pb-1">
        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-white/95 bg-[#0C2339]/70 backdrop-blur-xs px-3 py-1 rounded-full border border-white/20">
          <span className="w-2 h-2 rounded-full bg-[#F4AB24] motion-safe:animate-pulse" aria-hidden="true" />
          {isEn ? 'How Your Path 55+ works' : 'Cómo funciona Tu Ruta 55+'}
        </span>
        <span className="text-xs font-bold text-white/95 bg-[#0C2339]/65 px-3 py-1 rounded-full">
          perquindeleon.com/tu-ruta-55 · /55
        </span>
      </div>

      {/* Larger 3-card depth carousel */}
      <div className="relative z-20 px-3 sm:px-5 pt-3 pb-4 flex items-center justify-center min-h-[370px] sm:min-h-[430px]">
        {renderCard(SLIDES[prevIndex], 'prev')}
        {renderCard(SLIDES[activeIndex], 'center')}
        {renderCard(SLIDES[nextIndex], 'next')}
      </div>

      {/* 3-segment Dribbble-style auto-filling progress indicator */}
      <div
        className="relative z-20 flex items-center justify-center gap-2.5 pb-4 px-6"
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
                className={`relative block overflow-hidden rounded-full transition-all duration-300 ${
                  active
                    ? 'w-14 h-2 bg-white/35 shadow-xs'
                    : 'w-9 h-1.5 bg-white/35 hover:bg-white/60'
                }`}
              >
                {active && (
                  <span
                    key={`fill-${activeIndex}`}
                    className="ruta55-bar-fill block h-full bg-[#F4AB24] rounded-full"
                  />
                )}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
