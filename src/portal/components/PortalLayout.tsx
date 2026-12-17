import React from 'react';
import { ArrowLeft, ClipboardList, ShieldCheck } from 'lucide-react';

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
  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-800">
      <header className="no-print sticky top-0 z-40 bg-[#102C46] text-white shadow-md border-b border-[#1C4368]">
        <nav
          aria-label="Navegación del portal profesional"
          className="no-print max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 flex-wrap">
            <a
              href="/"
              className="flex items-center space-x-2.5 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4AB24] min-h-[44px]"
            >
              <img
                src="/perquin-portrait.webp"
                alt="Perquin de León"
                className="w-10 h-10 rounded-full object-cover object-top grayscale border-2 border-[#F4AB24] shadow-sm shrink-0"
              />
              <div>
                <span className="font-extrabold tracking-wide text-sm sm:text-base block text-white leading-tight">
                  Perquin de León
                </span>
                <span className="text-[11px] sm:text-xs text-[#C7E7A4] font-medium block">
                  Perquin — Web y Contenido
                </span>
              </div>
            </a>

            <a
              href="/"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[44px] rounded-lg text-xs sm:text-sm font-extrabold text-[#F4AB24] bg-[#0B1E30] border border-[#F4AB24]/40 hover:bg-[#1C4368] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4AB24]"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              <span>Inicio de Perquin</span>
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/formulario"
              aria-current={activeRoute === 'formulario' ? 'page' : undefined}
              className={`inline-flex items-center space-x-1.5 px-3 py-2 min-h-[44px] rounded-lg text-sm font-semibold transition-colors ${
                activeRoute === 'formulario'
                  ? 'bg-[#2B7A55] text-white border border-[#C7E7A4]/50'
                  : 'text-slate-200 hover:text-white hover:bg-[#1C4368]'
              }`}
            >
              <ClipboardList className="w-4 h-4 text-[#C7E7A4]" />
              <span>Cuestionario</span>
            </a>

            <a
              href="/privacidad"
              aria-current={activeRoute === 'privacidad' ? 'page' : undefined}
              className={`inline-flex items-center space-x-1.5 px-3 py-2 min-h-[44px] rounded-lg text-sm font-semibold transition-colors ${
                activeRoute === 'privacidad'
                  ? 'bg-[#2B7A55] text-white border border-[#C7E7A4]/50'
                  : 'text-slate-200 hover:text-white hover:bg-[#1C4368]'
              }`}
            >
              <ShieldCheck className="w-4 h-4 text-[#C7E7A4]" />
              <span>Privacidad</span>
            </a>

            <a
              href="/comprar-casa"
              className="inline-flex items-center space-x-1.5 px-3 py-2 min-h-[44px] rounded-lg text-sm font-semibold text-[#C7E7A4] bg-[#0B1E30] border border-[#1C4368] hover:bg-[#1C4368] hover:text-white transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Ir a la guía de compradores</span>
            </a>
          </div>
        </nav>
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
              <p className="font-bold text-white">Perquin — Web y Contenido</p>
              <p className="text-xs text-slate-300">
                Propuestas digitales y producción de contenido para profesionales inmobiliarios
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href="/formulario"
              className="inline-flex items-center min-h-[44px] px-2 text-slate-200 hover:text-[#C7E7A4] hover:underline"
            >
              Cuestionario
            </a>
            <a
              href="/privacidad"
              className="inline-flex items-center min-h-[44px] px-2 text-slate-200 hover:text-[#C7E7A4] hover:underline"
            >
              Privacidad
            </a>
            <a
              href="/comprar-casa"
              className="inline-flex items-center min-h-[44px] px-2 text-[#C7E7A4] hover:text-white hover:underline"
            >
              Ir a la guía de compradores
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default PortalLayout;
