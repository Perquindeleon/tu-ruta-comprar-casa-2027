import React from 'react';
import { Ruta55Translations } from '../i18n/translations';
import { Ruta55Language } from '../types';

interface Ruta55HeroProps {
  t: Ruta55Translations;
  lang: Ruta55Language;
  heroSearchForm: React.ReactNode;
}

export const Ruta55Hero: React.FC<Ruta55HeroProps> = ({
  t,
  lang,
  heroSearchForm,
}) => {
  const isEn = lang === 'en';

  return (
    <section
      aria-labelledby="ruta55-hero-title"
      className="bg-[#FAFBF8] border-b border-[#0C2339]/10 py-3 sm:py-8 px-4 sm:px-6 lg:px-8"
    >
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-10 items-center">
        {/* Left column (first on mobile): Title + Immediate Search Form */}
        <div className="lg:col-span-7 space-y-2.5 sm:space-y-4">
          <div className="space-y-1 sm:space-y-2">
            <h1
              id="ruta55-hero-title"
              className="text-2xl sm:text-4xl font-extrabold text-[#0C2339] tracking-tight leading-[1.15]"
            >
              {isEn
                ? 'Find benefits for you or your family'
                : 'Encuentra ayudas para ti o tu familia'}
            </h1>
            <p className="text-[15px] sm:text-lg text-[#486375] leading-snug sm:leading-relaxed">
              {isEn
                ? 'If you are 55 or older, explore options for food, housing, health care and other expenses.'
                : 'Si tienes 55 años o más, explora opciones para alimentos, vivienda, salud y otros gastos.'}
            </p>
          </div>

          {heroSearchForm}

          <p className="text-xs sm:text-sm font-bold text-[#486375]">
            {isEn
              ? 'Free · No registration required'
              : 'Gratis · Sin registro obligatorio'}
          </p>
          <p className="text-xs text-[#486375]">
            {isEn
              ? 'Programs and requirements vary by your location and personal situation.'
              : 'Los programas y requisitos varían según tu ubicación y situación personal.'}
          </p>
        </div>

        {/* Right column (below form on mobile): Responsive WebP photograph */}
        <div className="lg:col-span-5">
          <div className="relative aspect-[4/3] min-h-[220px] rounded-3xl overflow-hidden shadow-lg bg-[#E8F4F1]">
            <picture>
              <source
                type="image/webp"
                srcSet="/ruta55-hero-640.webp 640w, /ruta55-hero-960.webp 960w, /ruta55-hero-1280.webp 1280w"
                sizes="(max-width: 1023px) 100vw, 42vw"
              />
              <img
                src="/ruta55-hero-960.webp"
                alt={t.hero.imageAlt}
                width={1280}
                height={960}
                loading="eager"
                decoding="sync"
                fetchPriority="high"
                onError={(e) => {
                  const img = e.currentTarget;
                  if (!img.dataset.fallbackApplied) {
                    img.dataset.fallbackApplied = '1';
                    img.src = '/ruta55-hero-640.webp';
                  }
                }}
                className="w-full h-full object-cover object-center block"
              />
            </picture>
          </div>
        </div>
      </div>
    </section>
  );
};
