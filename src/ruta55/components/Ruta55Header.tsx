import React, { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  Compass,
  Contrast,
  HelpCircle,
  Home,
  Search,
  Sliders,
} from 'lucide-react';
import { RUTA55_CONFIG } from '../data/config';
import { Ruta55Translations } from '../i18n/translations';
import { DirectoryMode, Ruta55View, TextScale } from '../types';
import { BrandHeader } from '../../components/Brand';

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
  onNavigate,
  onBackToMainHub,
}) => {
  const [a11yOpen, setA11yOpen] = useState(false);

  const controls = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!a11yOpen) return;
    const dismiss = (e: Event) => {
      if (!controls.current?.contains(e.target as Node)) setA11yOpen(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      controls.current?.querySelector('button')?.focus();
      setA11yOpen(false);
    };
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
      document.removeEventListener('keydown', escape);
    };
  }, [a11yOpen]);

  const navItems: Array<{
    view: Ruta55View;
    label: string;
    path: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    {
      view: 'landing',
      label: t.nav.home === 'Home' ? 'Overview' : 'Resumen',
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

  const isEn = t.nav.home === 'Home';
  const handleNavClick = (path: string) => {
    setA11yOpen(false);
    onNavigate(path);
  };

  return (
    <BrandHeader tool="benefits" onHome={onBackToMainHub}
      onStart={() => handleNavClick(RUTA55_CONFIG.routes.home)}
      banner={mode === 'preview' && <div role="status" className="bg-amber-400 text-center font-bold">{t.nav.previewBadge}</div>}
      controls={
        <div className="text-controls" ref={controls}>
          <button
            type="button"
            onClick={() => setA11yOpen((v) => !v)}
            aria-expanded={a11yOpen}
            aria-label={t.nav.textSizeLabel}
            className="inline-flex min-h-[44px] items-center gap-[6px] px-[10px] py-[6px] rounded-xl border border-[#0C2339]/25 bg-white hover:bg-[#E8F4F1] text-[#0C2339] text-[13px] font-bold cursor-pointer whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4AB24]"
          >
            <Sliders className="w-[16px] h-[16px] text-[#006A64] shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">{isEn ? 'Text' : 'Letra'}</span>
          </button>
          {/* Compact Accessibility Popover (Desktop) */}
          {a11yOpen && (
            <div
              role="dialog"
              aria-label={t.nav.textSizeLabel}
              className="absolute right-2 top-full z-50 w-[min(94vw,21rem)] bg-white rounded-2xl shadow-xl border-2 border-[#0C2339]/15 p-4 space-y-3"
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
                    className="min-h-[44px] min-w-[44px] rounded-lg border border-[#0C2339]/20 font-bold text-sm disabled:opacity-40 cursor-pointer"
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
      }>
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
    </BrandHeader>
  );
};
