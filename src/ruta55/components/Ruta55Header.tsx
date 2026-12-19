import React, { useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Compass,
  Contrast,
  Globe,
  HelpCircle,
  Home,
  Menu,
  Search,
  Sliders,
  X,
} from 'lucide-react';
import { RUTA55_CONFIG } from '../data/config';
import { Ruta55Translations } from '../i18n/translations';
import { DirectoryMode, Ruta55View, TextScale } from '../types';
import { Ruta55Logo } from './Ruta55Logo';

interface Ruta55HeaderProps {
  t: Ruta55Translations;
  activeView: Ruta55View;
  favoritesCount: number;
  mode: DirectoryMode;
  textScale: TextScale;
  highContrast?: boolean;
  canIncreaseText: boolean;
  canDecreaseText: boolean;
  onToggleHighContrast?: () => void;
  onIncreaseText: () => void;
  onDecreaseText: () => void;
  onToggleLanguage: () => void;
  onNavigate: (path: string) => void;
  onBackToMainHub: () => void;
}

export const Ruta55Header: React.FC<Ruta55HeaderProps> = ({
  t,
  activeView,
  favoritesCount,
  mode,
  highContrast = false,
  canIncreaseText,
  canDecreaseText,
  onToggleHighContrast,
  onIncreaseText,
  onDecreaseText,
  onToggleLanguage,
  onNavigate,
  onBackToMainHub,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [a11yOpen, setA11yOpen] = useState(false);

  const navItems: Array<{
    view: Ruta55View;
    label: string;
    path: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    {
      view: 'landing',
      label: t.nav.home === 'Home' ? 'Tu Ruta 55+ Home' : 'Inicio de Tu Ruta 55+',
      path: RUTA55_CONFIG.routes.home,
      icon: Home,
    },
    { view: 'search', label: t.nav.search, path: RUTA55_CONFIG.routes.search, icon: Search },
    {
      view: 'explore',
      label: t.nav.home === 'Home' ? 'Explore' : 'Explorar',
      path: RUTA55_CONFIG.routes.explore,
      icon: Compass,
    },
    {
      view: 'favorites',
      label: t.nav.favorites,
      path: RUTA55_CONFIG.routes.favorites,
      icon: Bookmark,
      badge: favoritesCount,
    },
    {
      view: 'how-it-works',
      label: t.nav.howItWorks,
      path: RUTA55_CONFIG.routes.howItWorks,
      icon: HelpCircle,
    },
  ];

  const handleNavClick = (path: string) => {
    setMobileMenuOpen(false);
    setA11yOpen(false);
    onNavigate(path);
  };

  const isEn = t.nav.home === 'Home';

  return (
    <header
      style={{ fontSize: '16px' }}
      className="ruta55-no-print bg-[#FAFBF8] border-b border-[#0C2339]/15 sticky top-0 z-40 max-w-full overflow-x-clip"
    >
      <a
        href="#ruta55-main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#0C2339] focus:text-white focus:rounded-lg focus:font-bold"
      >
        {t.nav.skipToContent}
      </a>

      {mode === 'preview' && (
        <div
          role="status"
          className="bg-[#F4AB24] text-[#0C2339] text-center text-xs sm:text-sm font-extrabold py-1 px-4 tracking-wide"
        >
          {t.nav.previewBadge}
        </div>
      )}

      {/* Single compact, editorial navigation bar */}
      <div className="max-w-[1280px] mx-auto px-[12px] sm:px-[20px] lg:px-[24px] py-[8px] flex items-center justify-between gap-[6px] sm:gap-[10px]">
        {/* Left: Full unclipped Ruta 55+ Logo (1st place) + secondary signature + ← Volver a Perquin */}
        <div className="flex items-center gap-[6px] sm:gap-[10px] shrink-0 min-w-0">
          <button
            type="button"
            onClick={() => handleNavClick(RUTA55_CONFIG.routes.home)}
            className="flex flex-col items-start text-left cursor-pointer group shrink-0 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4AB24]"
            aria-label={isEn ? 'Your Path 55+ home' : 'Inicio de Tu Ruta 55+'}
          >
            <Ruta55Logo
              className="h-[26px] sm:h-[38px] lg:h-[42px] w-auto"
              alt={t.brand.name}
            />
            <span className="hidden sm:block text-[11px] font-semibold text-[#486375] leading-none mt-[2px] whitespace-nowrap">
              {isEn ? 'By Perquin de León' : 'Por Perquin de León'}
            </span>
          </button>

          <a
            href="/"
            aria-label={isEn ? 'Back to Perquin — perquindeleon.com' : 'Volver a Perquin — perquindeleon.com'}
            className="inline-flex items-center gap-[4px] rounded-xl bg-white hover:bg-[#FFF9EC] border border-[#0C2339]/20 hover:border-[#F4AB24] px-[8px] sm:px-[10px] py-[6px] min-h-[44px] shrink-0 text-[12px] sm:text-[13px] font-extrabold text-[#006A64] whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4AB24]"
          >
            <ArrowLeft className="w-[14px] h-[14px] shrink-0" aria-hidden="true" />
            <span>{isEn ? 'Back to Perquin' : 'Volver a Perquin'}</span>
          </a>
        </div>

        {/* Desktop Nav (single line at 1280px+, mobile/tablet drawer up to 1024px) */}
        <nav aria-label="Tu Ruta 55+" className="hidden xl:flex items-center gap-[4px] shrink-0 whitespace-nowrap">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.view;
            return (
              <button
                key={item.view}
                type="button"
                onClick={() => handleNavClick(item.path)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative inline-flex items-center gap-[6px] px-[10px] py-[8px] rounded-xl text-[14px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'text-[#0C2339] bg-white shadow-xs border-b-2 border-[#F4AB24]'
                    : 'text-[#486375] hover:text-[#0C2339] hover:bg-white/70'
                }`}
              >
                <Icon
                  className={`w-[16px] h-[16px] shrink-0 ${isActive ? 'text-[#006A64]' : ''}`}
                  aria-hidden="true"
                />
                <span>{item.label}</span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span className="px-[7px] py-[2px] rounded-full text-[11px] font-extrabold bg-[#F4AB24] text-[#0C2339]">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Right: Desktop Accessibility & Language Controls + Mobile Menu Button */}
        <div className="flex items-center gap-[6px] sm:gap-[8px] relative shrink-0">
          <button
            type="button"
            onClick={() => setA11yOpen((v) => !v)}
            aria-expanded={a11yOpen}
            aria-label={t.nav.textSizeLabel}
            className="hidden xl:inline-flex min-h-[44px] items-center gap-[6px] px-[10px] py-[6px] rounded-xl border border-[#0C2339]/25 bg-white hover:bg-[#E8F4F1] text-[#0C2339] text-[13px] font-bold cursor-pointer whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4AB24]"
          >
            <Sliders className="w-[16px] h-[16px] text-[#006A64] shrink-0" aria-hidden="true" />
            <span>{isEn ? 'Text' : 'Letra'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleLanguage}
            className="hidden xl:inline-flex min-h-[44px] items-center gap-[6px] bg-[#0C2339] hover:bg-[#006A64] text-white px-[10px] py-[6px] rounded-xl text-[13px] font-bold cursor-pointer whitespace-nowrap transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4AB24]"
          >
            <Globe className="w-[16px] h-[16px] text-[#F4AB24] shrink-0" aria-hidden="true" />
            <span>{t.nav.languageToggle}</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-expanded={mobileMenuOpen}
            aria-label={isEn ? 'Menu' : 'Menú'}
            className="xl:hidden inline-flex items-center justify-center gap-1 min-h-[44px] px-2 sm:px-3 rounded-xl border border-[#0C2339]/25 bg-white text-[#0C2339] text-xs sm:text-sm font-extrabold cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4AB24]"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" aria-hidden="true" /> : <Menu className="w-4 h-4" aria-hidden="true" />}
            <span>{isEn ? 'Menu' : 'Menú'}</span>
          </button>

          {/* Compact Accessibility Popover (Desktop) */}
          {a11yOpen && (
            <div
              role="dialog"
              aria-label={t.nav.textSizeLabel}
              className="hidden lg:block absolute right-0 top-12 z-50 w-64 bg-white rounded-2xl shadow-xl border-2 border-[#0C2339]/15 p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-extrabold text-[#0C2339]">
                  {t.nav.textSizeLabel}
                </span>
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={onDecreaseText}
                    disabled={!canDecreaseText}
                    aria-label={t.nav.textSizeDecrease}
                    className="min-h-[38px] min-w-[38px] rounded-lg border border-[#0C2339]/20 font-bold text-sm disabled:opacity-40 cursor-pointer"
                  >
                    A-
                  </button>
                  <button
                    type="button"
                    onClick={onIncreaseText}
                    disabled={!canIncreaseText}
                    aria-label={t.nav.textSizeIncrease}
                    className="min-h-[38px] min-w-[38px] rounded-lg border border-[#0C2339]/20 font-bold text-base disabled:opacity-40 cursor-pointer"
                  >
                    A+
                  </button>
                </div>
              </div>

              {onToggleHighContrast && (
                <button
                  type="button"
                  onClick={onToggleHighContrast}
                  aria-pressed={highContrast}
                  className={`w-full min-h-[42px] inline-flex items-center justify-between px-3 py-2 rounded-xl border text-sm font-bold cursor-pointer ${
                    highContrast
                      ? 'bg-[#0C2339] text-[#F4AB24] border-[#0C2339]'
                      : 'bg-[#FAFBF8] text-[#0C2339] border-[#0C2339]/20'
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <Contrast className="w-4 h-4" aria-hidden="true" />
                    <span>{isEn ? 'High contrast' : 'Alto contraste'}</span>
                  </span>
                  <span>{highContrast ? (isEn ? 'ON' : 'Activado') : (isEn ? 'OFF' : 'Desactivado')}</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Nav Drawer (includes Language + Text Size + High Contrast) */}
      {mobileMenuOpen && (
        <nav
          aria-label="Tu Ruta 55+ Mobile"
          className="xl:hidden border-t border-[#0C2339]/10 bg-white px-4 py-3 space-y-2"
        >
          <div className="flex items-center justify-between pb-2 border-b border-[#0C2339]/10 text-xs font-semibold text-[#486375]">
            <span>{isEn ? 'By Perquin de León' : 'Por Perquin de León'}</span>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onBackToMainHub();
              }}
              className="inline-flex items-center gap-1 font-extrabold text-[#006A64] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isEn ? 'Back to Perquin' : 'Volver a Perquin'}</span>
            </button>
          </div>

          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.view;
            return (
              <button
                key={item.view}
                type="button"
                onClick={() => handleNavClick(item.path)}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-base font-bold cursor-pointer ${
                  isActive
                    ? 'bg-[#E8F4F1] text-[#006A64]'
                    : 'text-[#0C2339] hover:bg-[#FAFBF8]'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Icon className="w-5 h-5" aria-hidden="true" />
                  <span>{item.label}</span>
                </span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-[#F4AB24] text-[#0C2339]">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}

          {/* Language & Accessibility inside Mobile Menu */}
          <div className="pt-2 mt-2 border-t border-[#0C2339]/10 space-y-2.5">
            <button
              type="button"
              onClick={onToggleLanguage}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 bg-[#0C2339] hover:bg-[#006A64] text-white px-4 py-2.5 rounded-xl text-sm font-bold cursor-pointer"
            >
              <Globe className="w-4 h-4 text-[#F4AB24]" aria-hidden="true" />
              <span>{t.nav.languageToggle}</span>
            </button>

            <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#FAFBF8] border border-[#0C2339]/15">
              <span className="text-sm font-extrabold text-[#0C2339]">
                {t.nav.textSizeLabel}
              </span>
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onDecreaseText}
                  disabled={!canDecreaseText}
                  aria-label={t.nav.textSizeDecrease}
                  className="min-h-[40px] min-w-[40px] rounded-lg border border-[#0C2339]/20 bg-white font-bold text-sm disabled:opacity-40 cursor-pointer"
                >
                  A-
                </button>
                <button
                  type="button"
                  onClick={onIncreaseText}
                  disabled={!canIncreaseText}
                  aria-label={t.nav.textSizeIncrease}
                  className="min-h-[40px] min-w-[40px] rounded-lg border border-[#0C2339]/20 bg-white font-bold text-base disabled:opacity-40 cursor-pointer"
                >
                  A+
                </button>
              </div>
            </div>

            {onToggleHighContrast && (
              <button
                type="button"
                onClick={onToggleHighContrast}
                aria-pressed={highContrast}
                className={`w-full min-h-[44px] inline-flex items-center justify-between px-4 py-2.5 rounded-xl border text-sm font-bold cursor-pointer ${
                  highContrast
                    ? 'bg-[#0C2339] text-[#F4AB24] border-[#0C2339]'
                    : 'bg-[#FAFBF8] text-[#0C2339] border-[#0C2339]/20'
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  <Contrast className="w-4 h-4" aria-hidden="true" />
                  <span>{isEn ? 'High contrast' : 'Alto contraste'}</span>
                </span>
                <span>{highContrast ? (isEn ? 'ON' : 'Activado') : (isEn ? 'OFF' : 'Desactivado')}</span>
              </button>
            )}
          </div>
        </nav>
      )}
    </header>
  );
};
