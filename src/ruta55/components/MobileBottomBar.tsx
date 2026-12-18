import React from 'react';
import { Bookmark, Compass, HelpCircle, Home, Search } from 'lucide-react';
import { RUTA55_CONFIG } from '../data/config';
import type { Ruta55Language, Ruta55View } from '../types';

interface MobileBottomBarProps {
  lang: Ruta55Language;
  activeView: Ruta55View;
  favoritesCount: number;
  onNavigate: (path: string) => void;
  onExplore: () => void;
}

export const MobileBottomBar: React.FC<MobileBottomBarProps> = ({
  lang,
  activeView,
  favoritesCount,
  onNavigate,
  onExplore,
}) => {
  const isEn = lang === 'en';

  const items = [
    {
      id: 'home',
      label: isEn ? 'Directory' : 'Directorio',
      ariaLabel: isEn ? 'Your Path 55+ directory' : 'Directorio de Tu Ruta 55+',
      icon: Home,
      active: activeView === 'landing',
      onClick: () => onNavigate(RUTA55_CONFIG.routes.home),
    },
    {
      id: 'search',
      label: isEn ? 'Search' : 'Buscar',
      icon: Search,
      active: activeView === 'search',
      onClick: () => onNavigate(RUTA55_CONFIG.routes.search),
    },
    {
      id: 'explore',
      label: isEn ? 'Explore' : 'Explorar',
      icon: Compass,
      active: activeView === 'explore',
      onClick: () => onNavigate(RUTA55_CONFIG.routes.explore),
    },
    {
      id: 'miruta',
      label: isEn ? 'My Path' : 'Mi Ruta',
      icon: Bookmark,
      active: activeView === 'favorites',
      badge: favoritesCount,
      onClick: () => onNavigate(RUTA55_CONFIG.routes.favorites),
    },
    {
      id: 'more',
      label: isEn ? 'Guide' : 'Cómo funciona',
      ariaLabel: isEn ? 'How it works' : 'Cómo funciona',
      icon: HelpCircle,
      active: activeView === 'how-it-works',
      onClick: () => onNavigate(RUTA55_CONFIG.routes.howItWorks),
    },
  ];

  return (
    <nav
      aria-label={isEn ? 'Mobile bottom navigation' : 'Navegación móvil inferior'}
      className="ruta55-no-print md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t-2 border-[#0C2339]/15 shadow-lg pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              aria-label={(item as { ariaLabel?: string }).ariaLabel || item.label}
              aria-current={item.active ? 'page' : undefined}
              className={`min-h-[58px] py-1.5 px-1 flex flex-col items-center justify-center gap-0.5 text-xs leading-tight font-extrabold relative cursor-pointer ${
                item.active ? 'text-[#006A64] bg-[#E8F4F1]/60' : 'text-[#0C2339]'
              }`}
            >
              <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span className="text-center break-words">{item.label}</span>
              {typeof item.badge === 'number' && item.badge > 0 && (
                <span className="absolute top-1 right-2 px-1.5 py-0.2 rounded-full text-[10px] bg-[#006A64] text-white">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
