import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Pause,
  Play,
  Search,
  Sparkles,
} from 'lucide-react';

interface Ruta55ShowcaseCarouselProps {
  isEn: boolean;
  onOpenRuta55: () => void;
}

const AUTO_ADVANCE_MS = 3800;

export const Ruta55ShowcaseCarousel: React.FC<Ruta55ShowcaseCarouselProps> = ({
  isEn,
  onOpenRuta55,
}) => {
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [paused, setPaused] = useState(false);
  const [savedInDemo, setSavedInDemo] = useState(false);

  // Animate "Guardar" -> "Guardado ✓" on step 3
  useEffect(() => {
    if (step !== 2) return;
    const toggleTimer = window.setTimeout(() => {
      setSavedInDemo(true);
    }, 850);
    return () => window.clearTimeout(toggleTimer);
  }, [step]);

  useEffect(() => {
    if (paused) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setStep((prev) => {
        const next = ((prev + 1) % 3) as 0 | 1 | 2;
        setSavedInDemo(false);
        return next;
      });
    }, AUTO_ADVANCE_MS);
    return () => window.clearInterval(timer);
  }, [paused]);

  const handlePrev = () => {
    setPaused(true);
    setSavedInDemo(false);
    setStep((prev) => ((prev + 2) % 3) as 0 | 1 | 2);
  };

  const handleNext = () => {
    setPaused(true);
    setSavedInDemo(false);
    setStep((prev) => ((prev + 1) % 3) as 0 | 1 | 2);
  };

  const stepHeaders = [
    {
      num: '1',
      title: isEn ? 'Choose your state' : 'Elige tu estado',
    },
    {
      num: '2',
      title: isEn ? 'Find a benefit' : 'Encuentra una ayuda',
    },
    {
      num: '3',
      title: isEn ? 'Save it to My Path' : 'Guárdala en Mi Ruta',
    },
  ];

  const currentHeader = stepHeaders[step];

  return (
    <section
      onPointerDownCapture={e => {
        if (!(e.target as Element).closest('[data-rotation]')) setPaused(true);
      }}
      onFocusCapture={e => {
        if (!e.target.closest('[data-rotation]') || e.target.matches(':focus-visible')) setPaused(true);
      }}
      onKeyDownCapture={e => {
        if (!(e.target as Element).closest('[data-rotation]')) setPaused(true);
      }}
      aria-label={isEn ? 'Your Path 55+ interactive demonstration' : 'Demostración interactiva de Tu Ruta 55+'}
      className="w-full rounded-3xl overflow-hidden border-2 border-[#0C2339]/15 shadow-lg bg-[#0C2339] text-white p-5 sm:p-6 space-y-4"
    >
      {/* Top Bar: Perquin mini portrait + Demo title + Pause/Resume */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/perquin-portrait.webp"
            alt="Perquin de León"
            className="w-9 h-9 rounded-full object-cover object-top grayscale border-2 border-[#F4AB24] shrink-0"
          />
          <div className="min-w-0 text-left">
            <span className="block text-[11px] font-extrabold uppercase tracking-wider text-[#F4AB24]">
              {isEn ? 'Interactive Demo · Your Path 55+' : 'Demostración · Tu Ruta 55+'}
            </span>
            <span className="block text-sm sm:text-base font-extrabold text-white">
              {isEn ? `Step ${currentHeader.num} of 3: ${currentHeader.title}` : `Paso ${currentHeader.num} de 3: ${currentHeader.title}`}
            </span>
          </div>
        </div>

        <button
          type="button"
          data-rotation
          onClick={() => setPaused((p) => !p)}
          aria-pressed={paused}
          className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-xs font-extrabold text-white cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4AB24]"
        >
          {paused ? (
            <>
              <Play className="w-3.5 h-3.5 text-[#F4AB24]" aria-hidden="true" />
              <span>{isEn ? 'Resume' : 'Reanudar'}</span>
            </>
          ) : (
            <>
              <Pause className="w-3.5 h-3.5 text-[#F4AB24]" aria-hidden="true" />
              <span>{isEn ? 'Pause' : 'Pausar'}</span>
            </>
          )}
        </button>
      </div>

      {/* Single Legible Card (full width on mobile, full title always visible) */}
      <div
        key={step}
        className="w-full rounded-2xl bg-[#FAFBF8] text-[#0C2339] p-5 sm:p-6 shadow-md border border-white motion-safe:transition-opacity motion-safe:duration-300 min-h-[210px] flex flex-col justify-between gap-4"
      >
        {step === 0 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#006A64]">
              <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{isEn ? 'Step 1 · Choose your state' : 'Paso 1 · Elige tu estado'}</span>
            </div>

            <div className="rounded-2xl border-2 border-[#F4AB24] bg-white p-4 shadow-xs flex items-center justify-between gap-3">
              <div>
                <span className="block text-xs font-bold text-[#486375]">
                  {isEn ? 'Selected state' : 'Estado seleccionado'}
                </span>
                <span className="block text-2xl sm:text-3xl font-extrabold text-[#0C2339]">
                  Florida
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F4AB24] text-[#0C2339] text-xs font-extrabold">
                <Check className="w-4 h-4" aria-hidden="true" />
                {isEn ? 'Selected' : 'Elegido'}
              </span>
            </div>

            <p className="text-sm text-[#486375] font-medium">
              {isEn
                ? 'Explore federal assistance across all 50 states and Washington, D.C., and check available options by location, including Puerto Rico.'
                : 'Explora ayudas federales en los 50 estados y Washington, D. C., y consulta las opciones disponibles según tu ubicación, incluido Puerto Rico.'}
            </p>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#006A64]">
                <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{isEn ? 'Step 2 · Approved program' : 'Paso 2 · Ayuda verificada'}</span>
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-extrabold text-emerald-800">
                Florida · SNAP
              </span>
            </div>

            <h3 className="text-xl sm:text-2xl font-extrabold text-[#0C2339] leading-snug">
              {isEn ? 'SNAP — Help buying groceries' : 'SNAP — Ayuda para comprar alimentos'}
            </h3>

            <p className="text-sm sm:text-base text-[#486375] leading-relaxed">
              {isEn
                ? 'For eligible Florida households needing monthly support to buy groceries with an EBT card.'
                : 'Para hogares elegibles en Florida que necesitan apoyo mensual para comprar alimentos con tarjeta EBT.'}
            </p>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#006A64]">
              <Bookmark className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{isEn ? 'Step 3 · Save it to My Path' : 'Paso 3 · Guárdala en Mi Ruta'}</span>
            </div>

            <div className="rounded-2xl border border-[#0C2339]/15 bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-base sm:text-lg font-extrabold text-[#0C2339]">
                  {isEn ? 'SNAP — Help buying groceries' : 'SNAP — Ayuda para comprar alimentos'}
                </p>
                <p className="text-xs sm:text-sm text-[#486375]">
                  {isEn ? 'Includes checklist & official DCF link' : 'Incluye lista de documentos y enlace oficial DCF'}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSavedInDemo((s) => !s)}
                className={`min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4AB24] ${
                  savedInDemo
                    ? 'bg-emerald-700 text-white'
                    : 'bg-[#F4AB24] text-[#0C2339]'
                }`}
              >
                {savedInDemo ? (
                  <span>{isEn ? 'Saved ✓' : 'Guardado ✓'}</span>
                ) : (
                  <>
                    <Bookmark className="w-4 h-4" aria-hidden="true" />
                    <span>{isEn ? 'Save' : 'Guardar'}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Navigation Controls: Anterior / Dots / Siguiente + Main CTA Buscar ayudas */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="w-full sm:w-auto grid grid-cols-2 sm:flex items-center sm:justify-start gap-2">
          <button
            type="button"
            onClick={handlePrev}
            className="order-1 min-h-[44px] inline-flex items-center justify-center gap-1 px-2.5 sm:px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs sm:text-sm font-bold text-white cursor-pointer shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4AB24]"
          >
            <ChevronLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{isEn ? 'Previous' : 'Anterior'}</span>
          </button>

          <div className="order-3 sm:order-2 col-span-2 sm:col-span-1 flex items-center justify-center gap-1 sm:gap-1.5" role="tablist" aria-label={isEn ? 'Demo steps' : 'Pasos de demostración'}>
            {[0, 1, 2].map((idx) => {
              const active = step === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={isEn ? `Step ${idx + 1}` : `Paso ${idx + 1}`}
                  onClick={() => {
                    setSavedInDemo(false);
                    setPaused(true);
                    setStep(idx as 0 | 1 | 2);
                  }}
                  className="p-1 sm:p-1.5 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4AB24] rounded-full"
                >
                  <span
                    className={`block rounded-full transition-all ${
                      active ? 'w-5 sm:w-7 h-2 bg-[#F4AB24]' : 'w-2 sm:w-2.5 h-2 bg-white/40 hover:bg-white/70'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleNext}
            className="order-2 sm:order-3 min-h-[44px] inline-flex items-center justify-center gap-1 px-2.5 sm:px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs sm:text-sm font-bold text-white cursor-pointer shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4AB24]"
          >
            <span>{isEn ? 'Next' : 'Siguiente'}</span>
            <ChevronRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </button>
        </div>

        <a
          href="/tu-ruta-55"
          onClick={(e) => {
            e.preventDefault();
            onOpenRuta55();
          }}
          className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#F4AB24] hover:bg-[#e59b12] text-[#0C2339] text-sm sm:text-base font-extrabold shadow-sm whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-4 focus-visible:ring-white"
        >
          <Search className="w-4 h-4" aria-hidden="true" />
          <span>{isEn ? 'Find benefits' : 'Buscar ayudas'}</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </a>
      </div>
    </section>
  );
};
