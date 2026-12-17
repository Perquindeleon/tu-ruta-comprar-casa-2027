import React from 'react';
import {
  ArrowRight,
  Building2,
  Compass,
  Globe,
  HeartPulse,
  Home,
  Mail,
  ShieldCheck,
  TrendingUp,
  Utensils,
  Zap,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface PerquinBrandHomePageProps {
  onNavigate: (
    path: '/' | '/comprar-casa' | '/formulario' | '/privacidad' | '/plan-financiero-50' | '/tu-ruta-55'
  ) => void;
}

export const PerquinBrandHomePage: React.FC<PerquinBrandHomePageProps> = ({
  onNavigate,
}) => {
  const { lang, setLang } = useLanguage();
  const isEn = lang === 'en';

  React.useEffect(() => {
    document.title = isEn
      ? 'Perquin de León | Your Path 55+, Homebuying 2027 & Financial Plan 50+'
      : 'Perquin de León | Tu Ruta 55+, Comprar Casa y Plan Financiero 50+';
  }, [isEn]);

  const tools = [
    {
      id: 'ruta55',
      badge: isEn ? 'FEATURED · FREE RESOURCE' : 'DESTACADO · RECURSO GRATUITO',
      title: isEn ? 'Your Path 55+' : 'Tu Ruta 55+',
      path: '/tu-ruta-55' as const,
      shortNote: isEn ? 'Direct shortcut: /55' : 'Acceso corto: /55',
      desc: isEn
        ? 'Discover free assistance programs for food, utilities, healthcare, medications, home repairs, and retirement for adults 55+.'
        : 'Descubre programas gratuitos para alimentos, electricidad, salud, medicamentos, reparaciones y retiro para personas de 55 años o más.',
      cta: isEn ? 'Explore Your Path 55+ →' : 'Explorar Tu Ruta 55+ →',
      icon: <Compass className="w-6 h-6 text-[#006A64]" aria-hidden="true" />,
      featured: true,
    },
    {
      id: 'comprar-casa',
      badge: isEn ? 'HOMEBUYING 2027' : 'COMPRA DE VIVIENDA',
      title: isEn ? 'Your Path to Buying a Home in 2027' : 'Tu Ruta para Comprar Casa en 2027',
      path: '/comprar-casa' as const,
      shortNote: '/comprar-casa',
      desc: isEn
        ? 'Interactive mortgage calculator, down payment assistance programs in Florida, and builder incentives.'
        : 'Calculadora hipotecaria interactiva, programas de ayuda para el down payment en Florida e incentivos de constructoras.',
      cta: isEn ? 'Open Homebuying Tool →' : 'Ir a Comprar Casa →',
      icon: <Home className="w-6 h-6 text-[#0C2339]" aria-hidden="true" />,
      featured: false,
    },
    {
      id: 'plan50',
      badge: isEn ? 'FINANCIAL PLANNING' : 'PLANIFICACIÓN 50+',
      title: isEn ? 'Financial Survival Plan 50+' : 'Plan de Supervivencia Financiera 50+',
      path: '/plan-financiero-50' as const,
      shortNote: '/plan-financiero-50',
      desc: isEn
        ? 'Practical diagnostic and action roadmap to protect your finances, housing, and cash flow after age 50.'
        : 'Diagnóstico práctico y hoja de ruta para proteger tus finanzas, vivienda y flujo de efectivo después de los 50.',
      cta: isEn ? 'Open Plan 50+ →' : 'Abrir Plan 50+ →',
      icon: <TrendingUp className="w-6 h-6 text-[#0C2339]" aria-hidden="true" />,
      featured: false,
    },
    {
      id: 'realtors',
      badge: isEn ? 'PROFESSIONALS' : 'PROFESIONALES',
      title: isEn ? 'Web & Content for Realtors' : 'Web y Contenido para Realtors',
      path: '/formulario' as const,
      shortNote: '/formulario',
      desc: isEn
        ? 'Professional portal for real estate agents to request custom buyer guides and educational tools.'
        : 'Portal profesional para agentes inmobiliarios con propuestas educativas y contenido personalizado.',
      cta: isEn ? 'Go to Realtor Portal →' : 'Ir al Portal Realtors →',
      icon: <Building2 className="w-6 h-6 text-[#0C2339]" aria-hidden="true" />,
      featured: false,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFBF8] text-[#0C2339]">
      {/* Solid Opaque Header */}
      <header className="sticky top-0 z-40 bg-[#FAFBF8] border-b border-[#0C2339]/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="flex items-center gap-3.5 text-left cursor-pointer group"
          >
            <img
              src="/perquin-portrait.webp"
              alt="Perquin de León"
              className="w-14 h-14 sm:w-16 sm:h-16 rounded-full object-cover object-top grayscale border-2 border-[#F4AB24] shadow-xs shrink-0 transition-transform duration-200 group-hover:scale-105"
            />
            <div>
              <span className="block text-xl sm:text-2xl font-extrabold text-[#0C2339] leading-tight tracking-tight">
                Perquin de León
              </span>
              <span className="block text-xs sm:text-sm font-semibold text-[#486375]">
                perquindeleon.com
              </span>
            </div>
          </button>

          <nav
            aria-label={isEn ? 'Primary navigation' : 'Navegación principal'}
            className="hidden md:flex items-center gap-2"
          >
            <button
              type="button"
              onClick={() => onNavigate('/tu-ruta-55')}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F4AB24] text-[#0C2339] text-sm font-extrabold cursor-pointer"
            >
              {isEn ? 'Your Path 55+' : 'Tu Ruta 55+'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/comprar-casa')}
              className="min-h-[44px] px-3.5 py-2 rounded-xl hover:bg-white text-[#0C2339] text-sm font-bold cursor-pointer"
            >
              {isEn ? 'Buy a Home' : 'Comprar Casa'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/plan-financiero-50')}
              className="min-h-[44px] px-3.5 py-2 rounded-xl hover:bg-white text-[#0C2339] text-sm font-bold cursor-pointer"
            >
              {isEn ? 'Plan 50+' : 'Plan 50+'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/formulario')}
              className="min-h-[44px] px-3.5 py-2 rounded-xl hover:bg-white text-[#0C2339] text-sm font-bold cursor-pointer"
            >
              Realtors
            </button>
          </nav>

          <button
            type="button"
            onClick={() => setLang(isEn ? 'es' : 'en')}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0C2339] text-[#F4AB24] text-sm font-extrabold cursor-pointer shrink-0"
          >
            <Globe className="w-4 h-4" aria-hidden="true" />
            <span>{isEn ? 'Español' : 'English'}</span>
          </button>
        </div>
      </header>

      <main className="flex-1">
        {/* Featured Hero: Tu Ruta 55+ */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
          <div className="bg-white rounded-3xl border-2 border-[#006A64]/25 p-6 sm:p-10 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E8F4F1] text-[#006A64] text-xs font-extrabold uppercase tracking-wider">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <span>
                  {isEn
                    ? 'Featured Free Resource · Perquin de León'
                    : 'Recurso Gratuito Destacado · Perquin de León'}
                </span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-extrabold text-[#0C2339] tracking-tight leading-[1.12]">
                {isEn
                  ? 'Clear tools to protect your home, finances, and benefits.'
                  : 'Herramientas claras para proteger tu hogar, tus finanzas y tus ayudas.'}
              </h1>

              <p className="text-base sm:text-lg text-[#486375] leading-relaxed max-w-2xl">
                {isEn
                  ? 'Start with Your Path 55+ — our free, bilingual directory designed for adults 55+ and their families to find official assistance programs without registering.'
                  : 'Comienza con Tu Ruta 55+ — nuestro directorio gratuito y bilingüe diseñado para que personas de 55 años o más y sus familias descubran ayudas oficiales sin registro.'}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigate('/tu-ruta-55')}
                  className="min-h-[52px] inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#F4AB24] hover:bg-[#e59b12] text-[#0C2339] text-base font-extrabold cursor-pointer shadow-xs"
                >
                  <span>
                    {isEn ? 'Explore Your Path 55+' : 'Explorar Tu Ruta 55+'}
                  </span>
                  <ArrowRight className="w-5 h-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/comprar-casa')}
                  className="min-h-[52px] inline-flex items-center gap-2 px-6 py-3 rounded-2xl border-2 border-[#0C2339]/20 bg-white hover:bg-[#FAFBF8] text-[#0C2339] text-base font-bold cursor-pointer"
                >
                  <span>
                    {isEn ? 'Homebuying 2027' : 'Comprar Casa 2027'}
                  </span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 flex flex-col items-center lg:items-end gap-4">
              <div className="w-full rounded-2xl bg-gradient-to-br from-[#E8F4F1] via-[#F4FAF8] to-[#FFF9EC] border-2 border-[#006A64]/20 p-5 sm:p-6 flex flex-col items-center text-center space-y-4 shadow-xs relative overflow-hidden">
                <style>{`
                  @keyframes ruta55SunRise {
                    0%, 100% { transform: translateY(0px) scale(1); opacity: 0.95; }
                    50% { transform: translateY(-2.5px) scale(1.04); opacity: 1; }
                  }
                  @keyframes ruta55RoadFlow {
                    0% { stroke-dashoffset: 36; }
                    100% { stroke-dashoffset: 0; }
                  }
                  @keyframes ruta55ChipFloat {
                    0%, 100% { transform: translateY(0px); }
                    50% { transform: translateY(-3px); }
                  }
                  .ruta55-sun-anim {
                    transform-box: fill-box;
                    transform-origin: center bottom;
                    animation: ruta55SunRise 3.6s ease-in-out infinite;
                  }
                  .ruta55-road-anim {
                    stroke-dasharray: 8 10;
                    animation: ruta55RoadFlow 2.4s linear infinite;
                  }
                  .ruta55-chip-1 { animation: ruta55ChipFloat 4s ease-in-out infinite; }
                  .ruta55-chip-2 { animation: ruta55ChipFloat 4s ease-in-out 0.6s infinite; }
                  .ruta55-chip-3 { animation: ruta55ChipFloat 4s ease-in-out 1.2s infinite; }
                  @media (prefers-reduced-motion: reduce) {
                    .ruta55-sun-anim, .ruta55-road-anim, .ruta55-chip-1, .ruta55-chip-2, .ruta55-chip-3 {
                      animation: none !important;
                    }
                  }
                `}</style>

                {/* Live verified status pill */}
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/95 border border-[#006A64]/20 text-[11px] sm:text-xs font-extrabold text-[#006A64] shadow-2xs">
                  <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
                    <span className="motion-safe:animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-600" />
                  </span>
                  <span>
                    {isEn
                      ? '13 verified programs · FL & PR'
                      : '13 programas verificados · FL y PR'}
                  </span>
                </div>

                {/* Animated Tu Ruta 55+ Emblem + Wordmark */}
                <button
                  type="button"
                  onClick={() => onNavigate('/tu-ruta-55')}
                  className="group flex items-center justify-center gap-3 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#006A64] rounded-xl px-2 py-1"
                  aria-label={isEn ? 'Open Your Path 55+' : 'Abrir Tu Ruta 55+'}
                >
                  <svg
                    viewBox="0 0 84 84"
                    className="w-16 h-16 shrink-0 drop-shadow-xs transition-transform duration-300 group-hover:scale-105"
                    aria-hidden="true"
                  >
                    {/* Navy R silhouette */}
                    <path
                      d="M10 10 H48 C65 10 74 20 74 34 C74 45 67 53 56 56 L74 74 H54 L38 56 H27 V74 H10 Z"
                      fill="#0C2339"
                    />
                    {/* Animated rising golden sun */}
                    <path
                      className="ruta55-sun-anim"
                      d="M27 38 A17 17 0 0 1 61 38 Z"
                      fill="#F4AB24"
                    />
                    {/* Horizon line */}
                    <line
                      x1="25"
                      y1="38.5"
                      x2="63"
                      y2="38.5"
                      stroke="#FAFBF8"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                    {/* Winding road cutout + flowing dashed center line */}
                    <path
                      d="M44 40 C36 47 26 52 24 74 H48 C46 57 52 48 49 40 Z"
                      fill="#FAFBF8"
                    />
                    <path
                      className="ruta55-road-anim"
                      d="M44 42 C39 49 34 57 35 72"
                      fill="none"
                      stroke="#F4AB24"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                  </svg>

                  <div className="text-left">
                    <span className="block text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0C2339] leading-none">
                      {isEn ? 'Your Path 55' : 'Tu Ruta 55'}
                      <span className="text-[#F4AB24]">+</span>
                    </span>
                    <span className="block text-xs font-bold text-[#486375] mt-1">
                      {isEn
                        ? 'Free · No registration · ES / EN'
                        : 'Gratis · Sin registro · Español e Inglés'}
                    </span>
                  </div>
                </button>

                {/* 3 animated interactive category context chips */}
                <div className="w-full grid grid-cols-3 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onNavigate('/tu-ruta-55')}
                    className="ruta55-chip-1 min-h-[44px] flex flex-col items-center justify-center gap-1 rounded-xl bg-white/95 hover:bg-white border border-[#0C2339]/10 hover:border-[#F4AB24] px-2 py-2 text-[11px] sm:text-xs font-bold text-[#0C2339] shadow-2xs cursor-pointer transition-colors"
                  >
                    <Utensils className="w-4 h-4 text-[#006A64]" aria-hidden="true" />
                    <span>{isEn ? 'Food' : 'Alimentos'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('/tu-ruta-55')}
                    className="ruta55-chip-2 min-h-[44px] flex flex-col items-center justify-center gap-1 rounded-xl bg-white/95 hover:bg-white border border-[#0C2339]/10 hover:border-[#F4AB24] px-2 py-2 text-[11px] sm:text-xs font-bold text-[#0C2339] shadow-2xs cursor-pointer transition-colors"
                  >
                    <Zap className="w-4 h-4 text-[#D97706]" aria-hidden="true" />
                    <span>{isEn ? 'Energy' : 'Electricidad'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('/tu-ruta-55')}
                    className="ruta55-chip-3 min-h-[44px] flex flex-col items-center justify-center gap-1 rounded-xl bg-white/95 hover:bg-white border border-[#0C2339]/10 hover:border-[#F4AB24] px-2 py-2 text-[11px] sm:text-xs font-bold text-[#0C2339] shadow-2xs cursor-pointer transition-colors"
                  >
                    <HeartPulse className="w-4 h-4 text-[#006A64]" aria-hidden="true" />
                    <span>{isEn ? 'Medicare' : 'Medicare'}</span>
                  </button>
                </div>

                {/* Direct shortcut link */}
                <button
                  type="button"
                  onClick={() => onNavigate('/tu-ruta-55')}
                  className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#006A64] hover:text-[#0C2339] bg-white px-3.5 py-1.5 rounded-full border border-[#006A64]/25 shadow-2xs cursor-pointer transition-colors"
                >
                  <span>perquindeleon.com/tu-ruta-55 · /55</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* All Platform Tools (2x2 Grid) */}
        <section
          aria-labelledby="perquin-tools-heading"
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12 space-y-6"
        >
          <div className="space-y-1">
            <h2
              id="perquin-tools-heading"
              className="text-2xl sm:text-3xl font-extrabold text-[#0C2339]"
            >
              {isEn ? 'Available Platforms & Resources' : 'Plataformas y Recursos Disponibles'}
            </h2>
            <p className="text-sm sm:text-base text-[#486375]">
              {isEn
                ? 'Choose the tool you need today.'
                : 'Elige la herramienta que necesitas hoy.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {tools.map((tool) => (
              <article
                key={tool.id}
                className={`rounded-3xl p-6 flex flex-col justify-between gap-5 border-2 transition-shadow ${
                  tool.featured
                    ? 'bg-white border-[#F4AB24] shadow-md'
                    : 'bg-white border-[#0C2339]/12 shadow-xs'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-extrabold ${
                        tool.featured
                          ? 'bg-[#F4AB24]/25 text-[#0C2339]'
                          : 'bg-[#E8F4F1] text-[#006A64]'
                      }`}
                    >
                      {tool.badge}
                    </span>
                    {tool.icon}
                  </div>
                  <h3 className="text-xl font-extrabold text-[#0C2339]">{tool.title}</h3>
                  <p className="text-sm sm:text-base text-[#486375] leading-relaxed">
                    {tool.desc}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#0C2339]/10">
                  <span className="text-xs font-semibold text-[#486375]">{tool.shortNote}</span>
                  <button
                    type="button"
                    onClick={() => onNavigate(tool.path)}
                    className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-extrabold cursor-pointer ${
                      tool.featured
                        ? 'bg-[#006A64] hover:bg-[#0C2339] text-white'
                        : 'bg-[#0C2339] hover:bg-[#006A64] text-white'
                    }`}
                  >
                    {tool.cta}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>

      {/* Footer with info@perquindeleon.com & Legal Notice */}
      <footer className="bg-[#0C2339] text-white py-10 px-4 sm:px-6 lg:px-8 border-t-4 border-[#F4AB24]">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-base font-extrabold text-[#F4AB24]">
              Perquin de León · perquindeleon.com
            </p>
            <p className="text-sm text-white/90 leading-relaxed">
              {isEn
                ? 'Independent educational platform. Not affiliated with or endorsed by any government agency. Using our directories is 100% free — we never ask for Social Security numbers, bank accounts, or payments.'
                : 'Plataforma educativa independiente. No está afiliada ni respaldada por organismos gubernamentales. Consultar nuestros directorios es 100 % gratuito: nunca pedimos número de Seguro Social, cuentas bancarias ni pagos.'}
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2 text-sm font-bold">
              <a
                href="mailto:info@perquindeleon.com"
                className="inline-flex items-center gap-1.5 text-[#F4AB24] hover:underline"
              >
                <Mail className="w-4 h-4" aria-hidden="true" />
                <span>info@perquindeleon.com</span>
              </a>
              <button
                type="button"
                onClick={() => onNavigate('/privacidad')}
                className="text-white/95 hover:text-[#F4AB24] underline cursor-pointer"
              >
                {isEn ? 'Privacy & Terms' : 'Privacidad y Términos'}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/tu-ruta-55')}
                className="text-white/95 hover:text-[#F4AB24] underline cursor-pointer"
              >
                {isEn ? 'Your Path 55+' : 'Tu Ruta 55+'}
              </button>
            </div>
          </div>

          <div className="text-sm text-white/80 md:text-right self-end">
            © 2026 Perquin de León · @perquindeleon
          </div>
        </div>
      </footer>
    </div>
  );
};
