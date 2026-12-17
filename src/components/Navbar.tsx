import React, { useState } from 'react';
import { ArrowLeft, Menu, X, Calculator, CheckSquare, HelpCircle, BookOpen, Download, Globe, RotateCcw } from 'lucide-react';
import { APP_CONFIG } from '../data/config';
import { useLanguage } from '../context/LanguageContext';

interface NavbarProps {
  onNavigate: (sectionId: string) => void;
  onOpenPdf: () => void;
  onResetSession?: () => void;
  onOpenResetModal?: () => void;
  onGoToFloridaIncentives?: () => void;
  onGoToRealtorPortal?: () => void;
  currentRoute?: 'main' | 'florida';
}

export const Navbar: React.FC<NavbarProps> = ({ 
  onNavigate, 
  onOpenPdf, 
  onResetSession,
  onOpenResetModal,
  onGoToFloridaIncentives,
  onGoToRealtorPortal,
  currentRoute = 'main'
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { lang, setLang, r5 } = useLanguage();
  const isEn = lang === 'en';

  const handleResetTrigger = onOpenResetModal || onResetSession;

  const navItems = [
    { id: 'inicio', label: isEn ? 'Purchase summary' : 'Resumen de compra' },
    { id: 'diagnostico', label: isEn ? 'My Assessment' : 'Mi Diagnóstico', icon: HelpCircle },
    { id: 'calculadora', label: isEn ? 'Calculator' : 'Calculadora', icon: Calculator },
    { id: 'checklist', label: isEn ? 'My Checklist' : 'Mi Checklist', icon: CheckSquare },
    { id: 'asistencia', label: isEn ? 'Buyer Assistance' : 'Ayuda para Comprar', icon: HelpCircle },
    { id: 'biblioteca', label: isEn ? 'Resources' : 'Recursos', icon: BookOpen },
  ];

  const handleNavClick = (id: string) => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  return (
    <nav className="sticky top-0 z-50 bg-[#102C46] text-white shadow-md">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-5 lg:px-6">
        <div className="flex flex-wrap items-center justify-between gap-2 min-h-[4.5rem] py-2">
          {/* Brand Logo & Name + 1-tap Home Link */}
          <div className="flex items-center gap-2 shrink-0">
            <a
              href="/"
              className="flex items-center space-x-2 shrink-0 cursor-pointer py-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4AB24] rounded-lg px-1"
            >
              <img
                src="/perquin-portrait.webp"
                alt="Perquin de León"
                className="w-9 h-9 xl:w-10 xl:h-10 shrink-0 rounded-full object-cover object-top grayscale border-2 border-[#F4AB24] shadow-sm"
              />
              <div>
                <span className="font-extrabold tracking-wide text-sm xl:text-base block text-white leading-tight whitespace-nowrap">
                  {APP_CONFIG.brandName}
                </span>
                <span className="text-[11px] xl:text-xs text-[#C7E7A4] font-medium block whitespace-nowrap">
                  {isEn ? 'Homebuying 2027' : 'Comprar Casa 2027'}
                </span>
              </div>
            </a>

            <a
              href="/"
              className="inline-flex items-center gap-1 min-h-[44px] px-2.5 py-1.5 rounded-lg bg-[#0B1E30] hover:bg-[#1C4368] border border-[#F4AB24]/40 text-xs font-extrabold text-[#F4AB24] whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4AB24]"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{isEn ? "Perquin’s home" : 'Inicio de Perquin'}</span>
            </a>
          </div>

          {/* Desktop Navigation Links */}
          <div className="hidden lg:flex flex-wrap items-center justify-center gap-x-1 gap-y-1 xl:gap-x-1.5 min-w-0">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className="px-2 py-1.5 text-xs xl:text-[13px] font-medium text-slate-200 hover:text-white hover:bg-[#1C4368] rounded-md transition-colors leading-tight text-center"
              >
                {item.label}
              </button>
            ))}

            {onGoToFloridaIncentives && (
              <button
                type="button"
                onClick={onGoToFloridaIncentives}
                className={`whitespace-nowrap shrink-0 inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-emerald-600 to-[#2B7A55] text-white hover:brightness-110 text-xs font-bold shadow-xs transition-all border cursor-pointer ${
                  currentRoute === 'florida'
                    ? 'border-[#C7E7A4] ring-2 ring-[#C7E7A4]/50 shadow-md'
                    : 'border-emerald-400/40'
                }`}
                title={isEn ? 'View Florida Builders Directory' : 'Ver Directorio de Constructoras en Florida'}
              >
                <span>🏡 {isEn ? 'Florida New Homes' : 'Incentivos Florida'}</span>
                <span className="bg-[#C7E7A4] text-emerald-950 text-[9px] px-1.5 py-0.5 rounded-full font-black uppercase">
                  Nov 2026
                </span>
              </button>
            )}

            <a
              href="/formulario"
              onClick={(e) => {
                if (onGoToRealtorPortal) {
                  e.preventDefault();
                  setMobileMenuOpen(false);
                  onGoToRealtorPortal();
                }
              }}
              title={r5.navRealtorsTitle}
              className="whitespace-nowrap shrink-0 inline-flex items-center px-2.5 py-1.5 rounded-lg border border-[#C7E7A4]/45 bg-[#0B1E30]/75 hover:bg-[#1C4368] text-[#C7E7A4] hover:text-white text-xs font-bold transition-colors"
            >
              {r5.navRealtorsLabel}
            </a>
          </div>

          {/* Header Actions & Mobile/Tablet Menu Toggle */}
          <div className="flex items-center space-x-1.5 xl:space-x-2 shrink-0">
            {/* Tablet & Desktop Actions: Language Switcher & Generate PDF */}
            <div className="hidden sm:flex items-center space-x-1.5 xl:space-x-2 shrink-0">
              {/* Language Switcher Pill */}
              <div
                role="group"
                aria-label={isEn ? 'Change language' : 'Cambiar idioma'}
                className="inline-flex items-center bg-[#0B1E30] border border-[#1C4368] rounded-lg p-1 text-xs font-bold"
              >
                <Globe className="w-3.5 h-3.5 text-[#C7E7A4] ml-1.5 mr-1" />
                <button
                  type="button"
                  onClick={() => setLang('es')}
                  className={`px-2 py-1 rounded-md transition-colors ${
                    !isEn
                      ? 'bg-[#2B7A55] text-white shadow-xs'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  ES
                </button>
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  className={`px-2 py-1 rounded-md transition-colors ${
                    isEn
                      ? 'bg-[#2B7A55] text-white shadow-xs'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  EN
                </button>
              </div>

              {handleResetTrigger && (
                <button
                  type="button"
                  onClick={handleResetTrigger}
                  className="whitespace-nowrap shrink-0 inline-flex items-center space-x-1.5 px-2.5 py-1.5 bg-[#0B1E30] hover:bg-[#1C4368] text-[#C7E7A4] hover:text-white border border-[#1C4368] hover:border-[#C7E7A4]/50 rounded-lg text-xs font-bold transition-all cursor-pointer shadow-2xs"
                  title={isEn ? 'Start new simulation (clear/reset data)' : 'Nueva simulación (borrar/reiniciar datos)'}
                  aria-label={isEn ? 'Start new simulation' : 'Nueva simulación'}
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[#C7E7A4]" />
                  <span className="hidden 2xl:inline">{isEn ? 'New Simulation' : 'Nueva Simulación'}</span>
                </button>
              )}

              <button
                onClick={onOpenPdf}
                className="whitespace-nowrap shrink-0 inline-flex items-center space-x-1.5 bg-[#2B7A55] hover:bg-[#36986A] text-white px-3 xl:px-3.5 py-2 rounded-lg text-xs xl:text-sm font-semibold shadow-sm transition-all transform hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-[#C7E7A4]"
              >
                <Download className="w-4 h-4 text-[#C7E7A4]" />
                <span>{isEn ? 'My PDF' : 'Mi PDF'}</span>
              </button>
            </div>

            {/* Compact Mobile Actions (< 640px): Reset & Language Toggle */}
            <div className="flex items-center space-x-1.5 sm:hidden">
              {handleResetTrigger && (
                <button
                  type="button"
                  onClick={handleResetTrigger}
                  title={isEn ? 'New simulation' : 'Nueva simulación'}
                  aria-label={isEn ? 'Start new simulation' : 'Nueva simulación'}
                  className="p-1.5 bg-[#0B1E30] border border-[#1C4368] text-[#C7E7A4] rounded-lg cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}

              <button
                type="button"
                onClick={() => setLang(isEn ? 'es' : 'en')}
                aria-label={isEn ? 'Switch to Spanish' : 'Cambiar a Inglés'}
                className="inline-flex items-center space-x-1 bg-[#0B1E30] border border-[#C7E7A4]/40 text-[#C7E7A4] px-2.5 py-1.5 rounded-lg text-xs font-bold"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>{isEn ? 'ES' : 'EN'}</span>
              </button>
            </div>

            {/* Single Mobile & Tablet Menu Toggle (< 1024px) */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label={isEn ? 'Open navigation menu' : 'Abrir menú de navegación'}
              aria-expanded={mobileMenuOpen}
              className="lg:hidden p-2 rounded-md text-slate-300 hover:text-white hover:bg-[#1C4368] focus:outline-none focus:ring-2 focus:ring-[#C7E7A4]"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-[#0B1E30] border-t border-[#1C4368] px-4 pt-3 pb-5 space-y-2">
          {/* Mobile Language Selector Row */}
          <div className="flex items-center justify-between px-3 py-2 bg-[#102C46] rounded-lg mb-2">
            <span className="text-xs font-semibold text-slate-300 flex items-center space-x-1.5">
              <Globe className="w-4 h-4 text-[#C7E7A4]" />
              <span>{isEn ? 'Language / Idioma:' : 'Idioma / Language:'}</span>
            </span>
            <div className="inline-flex rounded-md bg-[#0B1E30] p-0.5 border border-[#1C4368]">
              <button
                type="button"
                onClick={() => setLang('es')}
                className={`px-3 py-1 rounded text-xs font-bold ${
                  !isEn ? 'bg-[#2B7A55] text-white' : 'text-slate-400'
                }`}
              >
                Español
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-3 py-1 rounded text-xs font-bold ${
                  isEn ? 'bg-[#2B7A55] text-white' : 'text-slate-400'
                }`}
              >
                English
              </button>
            </div>
          </div>

          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => handleNavClick(item.id)}
              className="w-full text-left flex items-center space-x-3 px-3 py-3 text-base font-medium text-slate-200 hover:bg-[#1C4368] hover:text-white rounded-md"
            >
              {item.icon && <item.icon className="w-5 h-5 text-[#C7E7A4]" />}
              <span>{item.label}</span>
            </button>
          ))}

          {onGoToFloridaIncentives && (
            <button
              type="button"
              onClick={() => {
                onGoToFloridaIncentives();
                setMobileMenuOpen(false);
              }}
              className={`w-full text-left flex items-center justify-between px-3 py-3 rounded-lg bg-gradient-to-r from-emerald-700 to-[#2B7A55] text-white font-bold text-sm border ${
                currentRoute === 'florida'
                  ? 'border-[#C7E7A4] ring-2 ring-[#C7E7A4]/50'
                  : 'border-transparent'
              }`}
            >
              <span className="flex items-center space-x-2">
                <span>🏡</span>
                <span>{isEn ? 'Florida New Homes & Incentives' : 'Casas Nuevas e Incentivos Florida'}</span>
              </span>
              <span className="bg-[#C7E7A4] text-emerald-950 text-[10px] px-2 py-0.5 rounded-full font-black">
                Nov 2026
              </span>
            </button>
          )}

          <a
            href="/formulario"
            onClick={(e) => {
              if (onGoToRealtorPortal) {
                e.preventDefault();
              }
              setMobileMenuOpen(false);
              onGoToRealtorPortal?.();
            }}
            className="w-full text-left flex items-center justify-between px-3 py-3 rounded-lg bg-[#102C46] hover:bg-[#1C4368] text-[#C7E7A4] font-bold text-sm border border-[#C7E7A4]/40 transition-colors"
          >
            <span>{r5.navRealtorsLabel}</span>
            <span className="text-[10px] uppercase tracking-wider text-slate-300">Perquin</span>
          </a>
          {handleResetTrigger && (
            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleResetTrigger();
                }}
                className="w-full flex items-center justify-center space-x-2 bg-gradient-to-r from-red-950/70 to-red-900/70 hover:bg-red-800 text-red-200 border border-red-500/40 px-4 py-2.5 rounded-lg text-sm font-bold shadow-xs transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 text-red-300" />
                <span>{isEn ? 'New Simulation (Clear Data)' : 'Nueva Simulación (Borrar y Empezar)'}</span>
              </button>
            </div>
          )}

          <div className="pt-1">
            <button
              onClick={() => {
                onOpenPdf();
                setMobileMenuOpen(false);
              }}
              className="w-full flex items-center justify-center space-x-2 bg-[#2B7A55] hover:bg-[#36986A] text-white px-4 py-3 rounded-lg text-base font-semibold shadow cursor-pointer"
            >
              <Download className="w-5 h-5 text-[#C7E7A4]" />
              <span>{isEn ? 'Generate My PDF Plan' : 'Generar mi Plan en PDF'}</span>
            </button>
          </div>
        </div>
      )}
    </nav>
  );
};
