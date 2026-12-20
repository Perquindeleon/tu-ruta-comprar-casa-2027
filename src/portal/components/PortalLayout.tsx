import React, { useEffect, useState } from 'react';
import { ArrowLeft, ClipboardList, Menu, ShieldCheck, X } from 'lucide-react';

export interface PortalLayoutProps {
  title?: string;
  subtitle?: string;
  badge?: string;
  activeRoute?: 'formulario' | 'privacidad' | 'panel' | 'propuesta';
  maxWidthClass?: string;
  children: React.ReactNode;
}

export const PortalLayout: React.FC<PortalLayoutProps> = ({
  title,
  subtitle,
  badge,
  activeRoute,
  maxWidthClass = 'max-w-4xl',
  children,
}) => {
  const [isEn, setIsEn] = useState<boolean>(
    () => typeof document !== 'undefined' && document.documentElement.lang === 'en'
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    setIsEn(document.documentElement.lang === 'en');
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<{ lang?: 'es' | 'en' }>).detail;
      if (detail?.lang) {
        setIsEn(detail.lang === 'en');
      }
    };
    window.addEventListener('portal-lang-change', handler);
    return () => window.removeEventListener('portal-lang-change', handler);
  }, []);

  const handleTogglePortalLang = () => {
    const nextEn = !isEn;
    setIsEn(nextEn);
    if (typeof document !== 'undefined') {
      const nextCode = nextEn ? 'en' : 'es';
      document.documentElement.lang = nextCode;
      try {
        window.dispatchEvent(
          new CustomEvent('portal-lang-change', { detail: { lang: nextCode } })
        );
      } catch {
        // Ignore in SSR
      }
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-800">
      <header className="no-print sticky top-0 z-40 bg-[#102C46] text-white shadow-md border-b border-[#1C4368]">
        <nav
          aria-label={isEn ? 'Realtor portal navigation' : 'Navegación del portal profesional'}
          className="no-print max-w-5xl mx-auto px-3 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-2 sm:gap-3"
        >
          {/* Left: Area marker (1st place) + secondary signature + ← Inicio */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <a
              href="/formulario"
              className="flex flex-col items-start rounded-lg px-1 py-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4AB24] shrink-0"
            >
              <span className="font-extrabold tracking-wide text-sm sm:text-base text-white leading-tight whitespace-nowrap">
                {isEn ? 'Realtors Portal' : 'Portal Realtors'}
              </span>
              <span className="hidden sm:block text-[11px] text-[#C7E7A4] font-medium leading-tight whitespace-nowrap">
                {isEn ? 'By Perquin de León' : 'Por Perquin de León'}
              </span>
            </a>

            <a
              href="/"
              aria-label={isEn ? 'Back to Perquin — perquindeleon.com' : 'Volver a Perquin — perquindeleon.com'}
              className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 min-h-[44px] rounded-xl text-xs sm:text-sm font-extrabold text-[#F4AB24] bg-[#0B1E30] border border-[#F4AB24]/40 hover:bg-[#1C4368] transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4AB24]"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{isEn ? 'Back to Perquin' : 'Volver a Perquin'}</span>
            </a>
          </div>

          {/* Desktop nav + language */}
          <div className="hidden md:flex items-center gap-2">
            <a
              href="/formulario"
              aria-current={activeRoute === 'formulario' ? 'page' : undefined}
              className={`inline-flex items-center space-x-1.5 px-3 py-2 min-h-[44px] rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
                activeRoute === 'formulario'
                  ? 'bg-[#2B7A55] text-white border border-[#C7E7A4]/50'
                  : 'text-slate-200 hover:text-white hover:bg-[#1C4368]'
              }`}
            >
              <ClipboardList className="w-4 h-4 text-[#C7E7A4]" aria-hidden="true" />
              <span>{isEn ? 'Questionnaire' : 'Cuestionario'}</span>
            </a>

            <a
              href="/privacidad"
              aria-current={activeRoute === 'privacidad' ? 'page' : undefined}
              className={`inline-flex items-center space-x-1.5 px-3 py-2 min-h-[44px] rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
                activeRoute === 'privacidad'
                  ? 'bg-[#2B7A55] text-white border border-[#C7E7A4]/50'
                  : 'text-slate-200 hover:text-white hover:bg-[#1C4368]'
              }`}
            >
              <ShieldCheck className="w-4 h-4 text-[#C7E7A4]" aria-hidden="true" />
              <span>{isEn ? 'Privacy' : 'Privacidad'}</span>
            </a>

            <a
              href="/comprar-casa"
              className="inline-flex items-center space-x-1.5 px-3 py-2 min-h-[44px] rounded-lg text-sm font-semibold text-[#C7E7A4] bg-[#0B1E30] border border-[#1C4368] hover:bg-[#1C4368] hover:text-white transition-colors whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>{isEn ? 'Buyer guide' : 'Guía de compradores'}</span>
            </a>

            <button
              type="button"
              onClick={handleTogglePortalLang}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0B1E30] border border-[#1C4368] text-white text-xs font-bold cursor-pointer hover:bg-[#1C4368] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4AB24]"
            >
              <span>{isEn ? 'Español' : 'English'}</span>
            </button>
          </div>

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-expanded={mobileMenuOpen}
            aria-label={isEn ? 'Menu' : 'Menú'}
            className="md:hidden inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 rounded-xl border border-[#1C4368] bg-[#0B1E30] text-white text-xs font-extrabold cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4AB24]"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" aria-hidden="true" /> : <Menu className="w-4 h-4" aria-hidden="true" />}
            <span>{isEn ? 'Menu' : 'Menú'}</span>
          </button>
        </nav>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#1C4368] bg-[#0B1E30] px-4 py-3 space-y-2">
            <p className="text-xs font-semibold text-[#C7E7A4]">
              {isEn ? 'By Perquin de León' : 'Por Perquin de León'}
            </p>
            <a
              href="/formulario"
              onClick={() => setMobileMenuOpen(false)}
              className="block w-full px-3 py-2.5 rounded-lg text-sm font-semibold text-white hover:bg-[#1C4368]"
            >
              {isEn ? 'Questionnaire' : 'Cuestionario'}
            </a>
            <a
              href="/privacidad"
              onClick={() => setMobileMenuOpen(false)}
              className="block w-full px-3 py-2.5 rounded-lg text-sm font-semibold text-white hover:bg-[#1C4368]"
            >
              {isEn ? 'Privacy' : 'Privacidad'}
            </a>
            <a
              href="/comprar-casa"
              onClick={() => setMobileMenuOpen(false)}
              className="block w-full px-3 py-2.5 rounded-lg text-sm font-semibold text-[#C7E7A4] hover:bg-[#1C4368]"
            >
              {isEn ? 'Go to buyer guide' : 'Ir a la guía de compradores'}
            </a>
            <button
              type="button"
              onClick={handleTogglePortalLang}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#102C46] border border-[#1C4368] text-white text-sm font-bold cursor-pointer"
            >
              <span>{isEn ? 'Español' : 'English'}</span>
            </button>
          </div>
        )}
      </header>

      <main className="flex-1">
        {(badge || title || subtitle) && (
          <section className="no-print bg-gradient-to-b from-[#102C46] to-[#1C4368] text-white py-8 sm:py-10 border-b border-slate-200">
            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3">
              {badge && (
                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-[#2B7A55] text-[#C7E7A4] border border-[#C7E7A4]/30">
                  {badge}
                </span>
              )}
              {title && (
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                  {title}
                </h1>
              )}
              {subtitle && (
                <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-3xl">
                  {subtitle}
                </p>
              )}
            </div>
          </section>
        )}

        <div className={`${maxWidthClass} mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10`}>
          {children}
        </div>
      </main>

      <footer className="no-print bg-[#102C46] text-slate-200 border-t border-[#1C4368] py-8">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-xs sm:text-sm">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-md bg-[#2B7A55] border border-[#C7E7A4]/30 flex items-center justify-center font-bold text-sm text-[#C7E7A4]">
              PL
            </div>
            <div>
              <p className="font-bold text-white">
                {isEn ? 'Perquin — Web & Content' : 'Perquin — Web y Contenido'}
              </p>
              <p className="text-xs text-slate-300">
                {isEn
                  ? 'Digital proposals and content production for real estate professionals'
                  : 'Propuestas digitales y producción de contenido para profesionales inmobiliarios'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href="/formulario"
              className="inline-flex items-center min-h-[44px] px-2 text-slate-200 hover:text-[#C7E7A4] hover:underline"
            >
              {isEn ? 'Questionnaire' : 'Cuestionario'}
            </a>
            <a
              href="/privacidad"
              className="inline-flex items-center min-h-[44px] px-2 text-slate-200 hover:text-[#C7E7A4] hover:underline"
            >
              {isEn ? 'Privacy' : 'Privacidad'}
            </a>
            <a
              href="/comprar-casa"
              className="inline-flex items-center min-h-[44px] px-2 text-[#C7E7A4] hover:text-white hover:underline"
            >
              {isEn ? 'Go to buyer guide' : 'Ir a la guía de compradores'}
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default PortalLayout;
