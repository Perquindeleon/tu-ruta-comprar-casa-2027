import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Building2,
  ChevronDown,
  Compass,
  Globe,
  Home,
  Mail,
  Menu,
  Play,
  ShieldCheck,
  TrendingUp,
  X,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { Ruta55ShowcaseCarousel } from './Ruta55ShowcaseCarousel';
import { PerquinWordmark } from './PerquinWordmark';
import { TuRutaACasaLogo } from './TuRutaACasaLogo';
import { Ruta55Logo } from '../ruta55/components/Ruta55Logo';

interface PerquinBrandHomePageProps {
  onNavigate: (
    path: '/' | '/comprar-casa' | '/incentivos-florida' | '/formulario' | '/privacidad' | '/plan-financiero-50' | '/tu-ruta-55'
  ) => void;
}

export const PerquinBrandHomePage: React.FC<PerquinBrandHomePageProps> = ({
  onNavigate,
}) => {
  const { lang, setLang } = useLanguage();
  const isEn = lang === 'en';
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const moreMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMoreMenuOpen(false);
        setMobileMenuOpen(false);
      }
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setMoreMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);
  const [videoOpen, setVideoOpen] = useState(false);
  const [guideContact, setGuideContact] = useState('');
  const [guideSent, setGuideSent] = useState(false);
  const [guideSubmitting, setGuideSubmitting] = useState(false);
  const [guideError, setGuideError] = useState<string | null>(null);
  const [realtorName, setRealtorName] = useState('');
  const [realtorContact, setRealtorContact] = useState('');
  const [realtorAlertSent, setRealtorAlertSent] = useState(false);
  const [realtorSubmitting, setRealtorSubmitting] = useState(false);
  const [realtorError, setRealtorError] = useState<string | null>(null);

  const handleGuideSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = guideContact.trim();
    if (!trimmed) return;
    setGuideSubmitting(true);
    setGuideError(null);
    setGuideSent(false);
    try {
      const res = await fetch('/api/ruta55/intake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'lead_capture',
          contact: trimmed,
          interest: 'guia_55_plus',
          sourceForm: 'home_guide_55',
          sourcePath: '/',
          language: lang,
          consentGranted: true,
          consentPurpose: 'guia_educativa_55_plus',
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        accepted?: boolean;
        stored?: boolean;
        status?: string;
        error?: string;
      };
      if (!res.ok || !data.ok || (data.accepted !== true && data.stored !== true)) {
        setGuideError(
          data.status === 'pending_privacy_approval'
            ? isEn
              ? 'Delivery channel is not active yet in this environment. Your contact is preserved here; you can also write to info@perquindeleon.com.'
              : 'El canal de registro aún no está activo en este entorno. Conservamos tu dato en pantalla; también puedes escribir a info@perquindeleon.com.'
            : isEn
              ? 'Please enter a valid email or 10-digit phone number. Your input is still here so you can retry.'
              : 'Verifica tu correo o teléfono (10 dígitos). Conservamos tu dato en el campo para que reintentes.'
        );
        return;
      }
      setGuideError(null);
      setGuideSent(true);
      setGuideContact('');
    } catch {
      setGuideError(
        isEn
          ? 'Connection error while registering your request. Your input was preserved so you can try again.'
          : 'Error de conexión al registrar tu solicitud. Conservamos lo que escribiste para que puedas reintentar.'
      );
    } finally {
      setGuideSubmitting(false);
    }
  };

  const handleRealtorAlertSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nameTrimmed = realtorName.trim();
    const contactTrimmed = realtorContact.trim();
    if (!nameTrimmed || !contactTrimmed) return;
    setRealtorSubmitting(true);
    setRealtorError(null);
    setRealtorAlertSent(false);
    try {
      const res = await fetch('/api/ruta55/intake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'lead_capture',
          name: nameTrimmed,
          contact: contactTrimmed,
          interest: 'realtor_alerts',
          sourceForm: 'home_realtor_alerts',
          sourcePath: '/',
          language: lang,
          consentGranted: true,
          consentPurpose: 'alertas_profesionales_realtor',
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        accepted?: boolean;
        stored?: boolean;
        status?: string;
        error?: string;
      };
      if (!res.ok || !data.ok || (data.accepted !== true && data.stored !== true)) {
        setRealtorError(
          data.status === 'pending_privacy_approval'
            ? isEn
              ? 'Alerts channel is not active yet in this environment. Your name and contact are preserved here; use /formulario or info@perquindeleon.com.'
              : 'El canal de alertas aún no está activo en este entorno. Conservamos tu nombre y contacto; usa /formulario o escribe a info@perquindeleon.com.'
            : isEn
              ? 'Could not register realtor alerts right now. Please verify email or 10-digit phone; your fields are preserved.'
              : 'No pudimos guardar tus alertas (verifica correo o teléfono de 10 dígitos). Conservamos tus datos en pantalla.'
        );
        return;
      }
      setRealtorError(null);
      setRealtorAlertSent(true);
      setRealtorName('');
      setRealtorContact('');
    } catch {
      setRealtorError(
        isEn
          ? 'Connection error. Your name and contact were preserved so you can try again.'
          : 'Error de conexión. Conservamos tu nombre y contacto para que puedas reintentar.'
      );
    } finally {
      setRealtorSubmitting(false);
    }
  };

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.lang = lang;
    document.title = isEn
      ? 'Perquin de León | Free Tools for Homebuying, Retirement 50+, and Benefits 55+'
      : 'Perquin de León | Herramientas Gratuitas: Tu Ruta 55+, Comprar Casa y Plan 50+';
  }, [lang, isEn]);

  React.useEffect(() => {
    document.title = isEn
      ? 'Perquin de León | Your Path 55+, Tu Ruta a Casa & Financial Plan 50+'
      : 'Perquin de León | Tu Ruta 55+, Tu Ruta a Casa y Plan Financiero 50+';
  }, [isEn]);

  const tools = [
    {
      id: 'ruta55',
      badge: isEn ? 'FEATURED · FREE DIRECTORY' : 'DESTACADO · DIRECTORIO GRATUITO',
      problemTitle: isEn ? 'Find assistance' : 'Buscar ayudas',
      toolName: isEn ? 'Tu Ruta 55+ · Benefits and assistance programs' : 'Tu Ruta 55+',
      path: '/tu-ruta-55' as const,
      available: true,
      provisional: false,
      shortNote: isEn ? 'Free directory. No sign-up.' : 'Directorio gratuito, sin registro',
      desc: isEn
        ? 'Discover free assistance programs for food, utilities, healthcare, medications, home repairs, and retirement for adults 55+.'
        : 'Descubre programas gratuitos para alimentos, electricidad, salud, medicamentos, reparaciones y retiro para personas de 55 años o más.',
      cta: isEn ? 'Find assistance →' : 'Buscar ayudas →',
      logo: <Ruta55Logo className="h-9 w-auto" alt="Tu Ruta 55+" />,
      featured: true,
    },
    {
      id: 'comprar-casa',
      badge: isEn ? 'HOMEBUYING' : 'COMPRA DE VIVIENDA',
      problemTitle: isEn ? 'Calculate my payment' : 'Calcular mi pago',
      toolName: 'Tu Ruta a Casa',
      path: '/comprar-casa' as const,
      available: true,
      provisional: false,
      shortNote: isEn ? 'Free calculator' : 'Calculadora gratuita',
      desc: isEn
        ? 'Interactive mortgage calculator, down payment assistance programs in Florida, and builder incentives.'
        : 'Calculadora hipotecaria interactiva, programas de ayuda para el pago inicial en Florida e incentivos de constructoras.',
      cta: isEn ? 'Calculate my payment →' : 'Calcular mi pago →',
      logo: <TuRutaACasaLogo variant="horizontal" className="h-9 sm:h-10 w-auto" />,
      featured: false,
    },
    {
      id: 'retiro',
      badge: isEn ? 'COMING SOON' : 'PRÓXIMAMENTE',
      problemTitle: isEn ? 'Plan my retirement' : 'Planificar mi retiro',
      toolName: 'Tu Ruta al Retiro',
      path: null,
      available: false,
      provisional: true,
      shortNote: '',
      desc: isEn
        ? 'Social Security, pension, and retirement age, explained step by step.'
        : 'Seguro Social, pensión y edad de retiro, explicado paso a paso.',
      cta: isEn
        ? 'We will announce it here when it opens.'
        : 'Te avisaremos aquí cuando abra.',
      logo: (
        <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#071B33]/5 text-[#071B33] text-xs font-bold">
          <ShieldCheck className="w-4 h-4 text-[#008F91]" aria-hidden="true" />
          <span>Tu Ruta al Retiro</span>
        </span>
      ),
      featured: false,
    },
    {
      id: 'plan50',
      badge: isEn ? 'SAVINGS AND DEBT' : 'AHORROS Y DEUDAS',
      problemTitle: isEn ? 'Review my savings' : 'Revisar mis ahorros',
      toolName: 'Tu Ruta Financiera',
      path: '/plan-financiero-50' as const,
      available: true,
      provisional: false,
      shortNote: isEn ? 'Free review' : 'Revisión gratuita',
      desc: isEn
        ? 'Savings, debt, and budget after age 50. Practical review and action plan to protect your cash flow.'
        : 'Ahorro, deudas y presupuesto después de los 50. Revisión práctica para proteger tu flujo de efectivo.',
      cta: isEn ? 'Review my savings →' : 'Revisar mis ahorros →',
      logo: (
        <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#071B33]/5 text-[#071B33] text-xs font-bold">
          <TrendingUp className="w-4 h-4 text-[#008F91]" aria-hidden="true" />
          <span>Tu Ruta Financiera</span>
        </span>
      ),
      featured: false,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFBF8] text-[#0C2339]">
      {/* Unified V3 Editorial Brand Header */}
      <header className="sticky top-0 z-40 bg-white border-b border-[#071B33]/15">
        <div className="max-w-7xl mx-auto px-2.5 sm:px-6 lg:px-8 py-2.5 sm:py-3 flex items-center justify-between gap-2 sm:gap-4">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              setMoreMenuOpen(false);
              setMobileMenuOpen(false);
              onNavigate('/');
            }}
            aria-label={isEn ? 'PERQUIN — Home' : 'PERQUIN — Inicio'}
            className="inline-flex items-center py-1 rounded-lg shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFBC32]"
          >
            <PerquinWordmark compact />
          </a>

          <nav
            aria-label={isEn ? 'Primary navigation' : 'Navegación principal'}
            className="hidden lg:flex items-center gap-1.5 xl:gap-2"
          >
            <a
              href="/"
              aria-current="page"
              onClick={(e) => {
                e.preventDefault();
                setMoreMenuOpen(false);
                onNavigate('/');
              }}
              className="min-h-[44px] inline-flex items-center px-3 py-2 border-b-2 border-[#FFBC32] text-[#071B33] text-sm font-bold whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFBC32]"
            >
              {isEn ? 'Home' : 'Inicio'}
            </a>
            <a
              href="/tu-ruta-55"
              onClick={(e) => {
                e.preventDefault();
                setMoreMenuOpen(false);
                onNavigate('/tu-ruta-55');
              }}
              className="min-h-[44px] inline-flex items-center px-3 py-2 rounded-xl hover:bg-[#071B33]/5 text-[#071B33] text-sm font-semibold whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFBC32]"
            >
              Tu Ruta 55+
            </a>
            <a
              href="/comprar-casa"
              onClick={(e) => {
                e.preventDefault();
                setMoreMenuOpen(false);
                onNavigate('/comprar-casa');
              }}
              className="min-h-[44px] inline-flex items-center px-3 py-2 rounded-xl hover:bg-[#071B33]/5 text-[#071B33] text-sm font-semibold whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFBC32]"
            >
              Tu Ruta a Casa
            </a>
            <a
              href="/plan-financiero-50"
              onClick={(e) => {
                e.preventDefault();
                setMoreMenuOpen(false);
                onNavigate('/plan-financiero-50');
              }}
              className="min-h-[44px] inline-flex items-center px-3 py-2 rounded-xl hover:bg-[#071B33]/5 text-[#071B33] text-sm font-semibold whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFBC32]"
            >
              Tu Ruta Financiera
            </a>

            {/* More Dropdown */}
            <div ref={moreMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setMoreMenuOpen((v) => !v)}
                aria-expanded={moreMenuOpen}
                aria-haspopup="menu"
                aria-controls="perquin-more-menu"
                className="min-h-[44px] inline-flex items-center gap-1 px-3 py-2 rounded-xl hover:bg-[#071B33]/5 text-[#071B33] text-sm font-semibold whitespace-nowrap cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFBC32]"
              >
                <span>{isEn ? 'More' : 'Más'}</span>
                <ChevronDown
                  className={`w-4 h-4 text-[#008F91] transition-transform duration-150 ${
                    moreMenuOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {moreMenuOpen && (
                <div
                  id="perquin-more-menu"
                  role="menu"
                  aria-label={isEn ? 'More sections' : 'Más secciones'}
                  className="absolute right-0 mt-2 w-60 rounded-2xl bg-white border border-[#071B33]/15 shadow-lg py-2 z-50"
                >
                  <a
                    role="menuitem"
                    href="/formulario"
                    onClick={(e) => {
                      e.preventDefault();
                      setMoreMenuOpen(false);
                      onNavigate('/formulario');
                    }}
                    className="min-h-[44px] flex items-center px-4 py-2.5 text-sm font-semibold text-[#071B33] hover:bg-[#071B33]/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#FFBC32]"
                  >
                    {isEn ? 'Realtor Services' : 'Servicios para Realtors'}
                  </a>
                  <a
                    role="menuitem"
                    href="/incentivos-florida"
                    onClick={(e) => {
                      e.preventDefault();
                      setMoreMenuOpen(false);
                      onNavigate('/incentivos-florida');
                    }}
                    className="min-h-[44px] flex items-center px-4 py-2.5 text-sm font-semibold text-[#071B33] hover:bg-[#071B33]/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#FFBC32]"
                  >
                    {isEn ? 'Florida Incentives' : 'Incentivos de Florida'}
                  </a>
                  <a
                    role="menuitem"
                    href="/privacidad"
                    onClick={(e) => {
                      e.preventDefault();
                      setMoreMenuOpen(false);
                      onNavigate('/privacidad');
                    }}
                    className="min-h-[44px] flex items-center px-4 py-2.5 text-sm font-semibold text-[#071B33] hover:bg-[#071B33]/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#FFBC32]"
                  >
                    {isEn ? 'Privacy & Terms' : 'Privacidad y Términos'}
                  </a>
                  <a
                    role="menuitem"
                    href="mailto:info@perquindeleon.com"
                    onClick={() => setMoreMenuOpen(false)}
                    className="min-h-[44px] flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#008F91] hover:bg-[#071B33]/5 border-t border-[#071B33]/10 mt-1 pt-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#FFBC32]"
                  >
                    <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{isEn ? 'Contact' : 'Contacto'}</span>
                  </a>
                </div>
              )}
            </div>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setLang(isEn ? 'es' : 'en')}
              aria-label={isEn ? 'Switch language to Spanish' : 'Cambiar idioma a inglés'}
              className="inline-flex min-h-[44px] items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-xl bg-[#071B33] text-white text-xs sm:text-sm font-bold whitespace-nowrap cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFBC32]"
            >
              <Globe className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#FFBC32] shrink-0" aria-hidden="true" />
              <span>{isEn ? 'Español' : 'English'}</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-controls="perquin-mobile-menu"
              aria-label={isEn ? 'Open navigation menu' : 'Abrir menú de navegación'}
              className="lg:hidden min-h-[44px] inline-flex items-center gap-1 px-2.5 sm:px-3 py-2 rounded-xl border border-[#071B33]/25 bg-white text-[#071B33] text-xs sm:text-sm font-extrabold whitespace-nowrap cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFBC32]"
            >
              {mobileMenuOpen ? (
                <X className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <Menu className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>{isEn ? 'Menu' : 'Menú'}</span>
            </button>
          </div>
        </div>

        {/* Accessible Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <nav
            id="perquin-mobile-menu"
            aria-label={isEn ? 'Mobile navigation' : 'Navegación móvil'}
            className="lg:hidden border-t border-[#071B33]/15 bg-white px-4 py-3 space-y-1.5 shadow-md"
          >
            {[
              { path: '/' as const, label: isEn ? 'Home' : 'Inicio', active: true },
              { path: '/tu-ruta-55' as const, label: 'Tu Ruta 55+', active: false },
              { path: '/comprar-casa' as const, label: 'Tu Ruta a Casa', active: false },
              { path: '/plan-financiero-50' as const, label: 'Tu Ruta Financiera', active: false },
              { path: '/formulario' as const, label: isEn ? 'Realtor Services' : 'Servicios para Realtors', active: false },
              { path: '/incentivos-florida' as const, label: isEn ? 'Florida Incentives' : 'Incentivos de Florida', active: false },
              { path: '/privacidad' as const, label: isEn ? 'Privacy & Terms' : 'Privacidad y Términos', active: false },
            ].map((item) => (
              <a
                key={item.path}
                href={item.path}
                aria-current={item.active ? 'page' : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  setMobileMenuOpen(false);
                  onNavigate(item.path);
                }}
                className={`min-h-[44px] w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-base font-bold focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFBC32] ${
                  item.active
                    ? 'bg-[#071B33]/5 text-[#071B33] border-l-4 border-[#FFBC32]'
                    : 'text-[#071B33] hover:bg-[#071B33]/5'
                }`}
              >
                <span>{item.label}</span>
                <ArrowRight className="w-4 h-4 text-[#008F91]" aria-hidden="true" />
              </a>
            ))}
            <a
              href="mailto:info@perquindeleon.com"
              onClick={() => setMobileMenuOpen(false)}
              className="min-h-[44px] w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-base font-bold text-[#008F91] hover:bg-[#071B33]/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFBC32]"
            >
              <span className="inline-flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#008F91]" aria-hidden="true" />
                <span>{isEn ? 'Contact (info@perquindeleon.com)' : 'Contacto (info@perquindeleon.com)'}</span>
              </span>
            </a>
          </nav>
        )}
      </header>

      <main className="flex-1">
        {/* V3 Fase 02: Personal Brand Hero (#071B33, Playfair Display, Original B&W Portrait) */}
        <section
          aria-label={isEn ? 'Personal presentation — Perquin De León' : 'Presentación personal — Perquin De León'}
          className="bg-[#071B33] text-white border-b border-[#FFBC32]/30"
        >
          <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-9 lg:py-11 grid grid-cols-12 gap-3 sm:gap-6 lg:gap-8 items-center">
            <div className="col-span-7 sm:col-span-7 lg:col-span-7 space-y-2.5 sm:space-y-4 lg:space-y-5 text-left min-w-0">
              <h1 className="font-perquin-editorial text-[24px] sm:text-4xl lg:text-[54px] font-bold text-white tracking-tight leading-[1.1]">
                {isEn ? "I'm Perquin De León." : 'Soy Perquin De León.'}
              </h1>

              <p className="font-perquin-ui text-sm sm:text-lg lg:text-2xl text-slate-200 leading-snug sm:leading-relaxed max-w-xl">
                {isEn
                  ? "Let's talk about money, housing and retirement."
                  : 'Hablemos de dinero, vivienda y retiro.'}
              </p>

              <div className="pt-1 sm:pt-2">
                <a
                  href="#herramientas-perquin"
                  onClick={(e) => {
                    e.preventDefault();
                    document
                      .getElementById('herramientas-perquin')
                      ?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="min-h-[44px] sm:min-h-[48px] inline-flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-6 py-2.5 sm:py-3 rounded-xl bg-[#FFBC32] hover:bg-[#e5a620] text-[#071B33] text-xs sm:text-base font-extrabold shadow-sm transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-4 focus-visible:ring-white"
                >
                  <span>{isEn ? 'Explore tools' : 'Explorar herramientas'}</span>
                  <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="col-span-5 sm:col-span-5 lg:col-span-5 flex justify-end">
              <div className="w-full max-w-[125px] sm:max-w-[230px] lg:max-w-[360px] rounded-2xl overflow-hidden border border-white/15 bg-[#041224] shadow-xl">
                <img
                  src="/perquin-portrait.webp"
                  alt="Perquin De León"
                  className="w-full aspect-[4/4.3] object-cover object-top grayscale"
                />
              </div>
            </div>
          </div>
        </section>

        {/* V3 Fase 03: Four Approved Tools Grid (immediately below Hero) */}
        <section
          id="herramientas-perquin"
          aria-labelledby="perquin-tools-heading"
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10 pb-10 space-y-6"
        >
          <div className="space-y-1">
            <h2
              id="perquin-tools-heading"
              className="text-2xl sm:text-3xl font-extrabold text-[#071B33]"
            >
              {isEn ? 'Four clear paths for your next step' : 'Cuatro rutas claras para tu próximo paso'}
            </h2>
            <p className="text-sm sm:text-base text-[#486375]">
              {isEn
                ? 'Choose your goal to open the right free tool.'
                : 'Elige tu objetivo para abrir la herramienta gratuita adecuada.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {tools.map((tool) => {
              const cardClassName = `group rounded-3xl p-6 flex flex-col justify-between gap-5 border-2 transition-all focus:outline-none focus-visible:ring-4 focus-visible:ring-[#FFBC32] ${
                tool.featured
                  ? 'bg-white border-[#FFBC32] shadow-md hover:shadow-lg'
                  : tool.available
                    ? 'bg-white border-[#071B33]/12 shadow-xs hover:border-[#008F91] hover:shadow-md'
                    : 'bg-slate-50/90 border-[#071B33]/10 shadow-xs'
              }`;

              const cardContent = (
                <>
                  <div className="space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-extrabold ${
                          tool.featured
                            ? 'bg-[#FFBC32]/25 text-[#071B33]'
                            : tool.provisional
                              ? 'bg-slate-200/80 text-slate-700'
                              : 'bg-[#E8F4F1] text-[#006A64]'
                        }`}
                      >
                        {tool.badge}
                      </span>
                    </div>

                    <div className="min-h-[42px] flex items-center">
                      {tool.logo}
                    </div>

                    <h3 className="text-xl sm:text-2xl font-extrabold text-[#071B33] group-hover:text-[#006A64] transition-colors">
                      {tool.problemTitle}
                    </h3>
                    {tool.id !== 'retiro' && (
                      <p className="text-sm font-bold text-[#006A64]">
                        {tool.toolName}
                      </p>
                    )}
                    <p className="text-sm sm:text-base text-[#486375] leading-relaxed">
                      {tool.desc}
                    </p>
                  </div>

                  <div className="space-y-3 pt-3 border-t border-[#071B33]/10">
                    {!tool.available ? (
                      <p className="text-sm font-semibold text-[#486375]">
                        {tool.cta}
                      </p>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <span className="text-xs font-semibold text-[#486375]">
                          {tool.shortNote}
                        </span>
                        <span
                          className={`min-h-[44px] inline-flex items-center px-4 py-2 rounded-xl text-sm font-extrabold transition-colors whitespace-nowrap ${
                            tool.featured
                              ? 'bg-[#006A64] group-hover:bg-[#071B33] text-white'
                              : 'bg-[#071B33] group-hover:bg-[#006A64] text-white'
                          }`}
                        >
                          {tool.cta}
                        </span>
                      </div>
                    )}
                  </div>
                </>
              );

              if (!tool.available || !tool.path) {
                return (
                  <article key={tool.id} className={cardClassName}>
                    {cardContent}
                  </article>
                );
              }

              const targetPath = tool.path;
              return (
                <a
                  key={tool.id}
                  href={targetPath}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(targetPath);
                  }}
                  className={cardClassName}
                >
                  {cardContent}
                </a>
              );
            })}
          </div>

          {/* Secondary Professional Area: Servicios para Realtors (kept outside the 4 main tools) */}
          <article className="rounded-3xl bg-white border-2 border-[#071B33]/12 p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-2 max-w-xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E8F4F1] text-[#006A64] text-xs font-extrabold">
                <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isEn ? 'FOR REAL ESTATE AGENTS' : 'PARA AGENTES INMOBILIARIOS'}</span>
              </div>
              <h3 className="text-xl font-extrabold text-[#071B33]">
                {isEn ? 'Realtor Services & Alerts' : 'Servicios y Alertas para Realtors'}
              </h3>
              <p className="text-sm text-[#486375]">
                {isEn
                  ? 'Professional portal for real estate agents with educational proposals and digital content. '
                  : 'Portal profesional para agentes inmobiliarios con propuestas educativas y contenido personalizado. '}
                <a
                  href="/privacidad"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/privacidad');
                  }}
                  className="font-bold text-[#006A64] hover:text-[#071B33] underline"
                >
                  {isEn ? 'Privacy' : 'Privacidad'}
                </a>
              </p>
            </div>

            <div className="w-full lg:w-auto space-y-3">
              {realtorAlertSent ? (
                <p role="status" className="text-xs font-bold text-[#006A64]">
                  {isEn
                    ? '✓ Alert request received and pending delivery. We will notify you once the dispatch channel is enabled.'
                    : '✓ Solicitud recibida y pendiente de entrega. Te avisaremos al activar el canal de envío.'}
                </p>
              ) : (
                <form onSubmit={handleRealtorAlertSubmit} className="flex flex-col sm:flex-row sm:items-end flex-wrap gap-2">
                  <div className="flex flex-col gap-1 flex-1 min-w-[160px]">
                    <label
                      htmlFor="realtor-name-input"
                      className="text-xs font-bold text-[#071B33]"
                    >
                      {isEn ? 'Name' : 'Nombre'}
                    </label>
                    <input
                      id="realtor-name-input"
                      type="text"
                      required
                      value={realtorName}
                      onChange={(e) => {
                        setRealtorName(e.target.value);
                        if (realtorError) setRealtorError(null);
                      }}
                      placeholder={isEn ? 'Your name' : 'Tu nombre'}
                      className="min-h-[44px] min-w-0 px-3 py-2 rounded-lg border border-[#071B33]/20 bg-white text-xs sm:text-sm text-[#071B33] w-full"
                    />
                  </div>
                  <div className="flex flex-col gap-1 flex-1 min-w-[180px]">
                    <label
                      htmlFor="realtor-contact-input"
                      className="text-xs font-bold text-[#071B33]"
                    >
                      {isEn ? 'Email or phone' : 'Correo o teléfono'}
                    </label>
                    <input
                      id="realtor-contact-input"
                      type="text"
                      required
                      value={realtorContact}
                      onChange={(e) => {
                        setRealtorContact(e.target.value);
                        if (realtorError) setRealtorError(null);
                      }}
                      placeholder={isEn ? 'email@domain.com or phone' : 'correo@dominio.com o teléfono'}
                      className="min-h-[44px] min-w-0 px-3 py-2 rounded-lg border border-[#071B33]/20 bg-white text-xs sm:text-sm text-[#071B33] w-full"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={realtorSubmitting}
                    className="min-h-[44px] px-4 py-2 rounded-lg bg-[#006A64] hover:bg-[#071B33] text-white text-xs sm:text-sm font-extrabold cursor-pointer whitespace-nowrap disabled:opacity-60"
                  >
                    {realtorSubmitting
                      ? isEn ? 'Saving…' : 'Enviando…'
                      : isEn ? 'Request alerts' : 'Solicitar alertas'}
                  </button>
                </form>
              )}
              {realtorError && (
                <p role="alert" className="text-[11px] font-bold text-rose-700">
                  {realtorError}
                </p>
              )}
              <div className="flex justify-end">
                <a
                  href="/formulario"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/formulario');
                  }}
                  className="min-h-[44px] inline-flex items-center px-4 py-2 rounded-xl text-sm font-extrabold bg-[#071B33] hover:bg-[#006A64] text-white"
                >
                  {isEn ? 'Go to Realtor Portal →' : 'Ir al Portal Realtors →'}
                </a>
              </div>
            </div>
          </article>
        </section>

        {/* Secondary Location: Featured Tu Ruta 55+ + 3-Step Legible Demo */}
        <section
          aria-label={isEn ? 'Featured tools and Tu Ruta 55+' : 'Herramientas destacadas y Tu Ruta 55+'}
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-2 sm:pt-4 pb-10"
        >
          <div className="bg-white rounded-3xl border-2 border-[#006A64]/25 p-5 sm:p-8 lg:p-10 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E8F4F1] text-[#006A64] text-xs font-extrabold uppercase tracking-wider">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <span>
                  {isEn
                    ? 'Featured Free Resource · Perquin de León'
                    : 'Recurso Gratuito Destacado · Perquin de León'}
                </span>
              </div>

              <h2 className="text-2xl sm:text-4xl font-extrabold text-[#0C2339] tracking-tight leading-[1.15]">
                {isEn
                  ? 'Clear tools to protect your home, finances, and benefits.'
                  : 'Herramientas claras para proteger tu hogar, tus finanzas y tus ayudas.'}
              </h2>

              <p className="text-base sm:text-lg text-[#486375] leading-relaxed max-w-2xl">
                {isEn
                  ? 'Start with Tu Ruta 55+ — our free, bilingual directory designed for adults 55+ and their families to find official assistance programs without registering.'
                  : 'Comienza con Tu Ruta 55+ — nuestro directorio gratuito y bilingüe diseñado para que personas de 55 años o más y sus familias descubran ayudas oficiales sin registro.'}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href="/tu-ruta-55"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/tu-ruta-55');
                  }}
                  className="min-h-[52px] inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#F4AB24] hover:bg-[#e59b12] text-[#0C2339] text-base font-extrabold shadow-xs focus:outline-none focus-visible:ring-4 focus-visible:ring-[#0C2339]"
                >
                  <span>
                    {isEn ? 'Explore Tu Ruta 55+' : 'Explorar Tu Ruta 55+'}
                  </span>
                  <ArrowRight className="w-5 h-5" aria-hidden="true" />
                </a>
                <a
                  href="/comprar-casa"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/comprar-casa');
                  }}
                  className="min-h-[52px] inline-flex items-center gap-2 px-6 py-3 rounded-2xl border-2 border-[#0C2339]/20 bg-white hover:bg-[#FAFBF8] text-[#0C2339] text-base font-bold focus:outline-none focus-visible:ring-4 focus-visible:ring-[#F4AB24]"
                >
                  <span>Tu Ruta a Casa</span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-6 flex flex-col items-center lg:items-stretch gap-4">
              <Ruta55ShowcaseCarousel
                isEn={isEn}
                onOpenRuta55={() => onNavigate('/tu-ruta-55')}
              />
            </div>
          </div>
        </section>

        {/* P1-5: Guía gratis 55+ + Sígueme row (after tools) */}
        <section
          aria-label={isEn ? 'Free 55+ guide and social links' : 'Guía gratis 55+ y redes sociales'}
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8"
        >
          <div className="bg-[#FFF9EC] rounded-2xl border border-[#F4AB24]/50 p-4 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1 max-w-xl">
              <p className="text-base font-extrabold text-[#0C2339]">
                {isEn ? 'Request the free 55+ guide by email' : 'Solicita la guía gratis 55+ por correo'}
              </p>
              <p className="text-xs sm:text-sm text-[#486375]">
                {isEn
                  ? 'You will receive an educational 55+ assistance guide by email or SMS/WhatsApp once the delivery channel is enabled (not personalized financial or legal advice). '
                  : 'Recibirás una guía educativa con pasos para consultar ayudas 55+ por correo electrónico o mensaje/WhatsApp al habilitarse el canal de envío (no es asesoría financiera ni legal personalizada). '}
                <a
                  href="/privacidad"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/privacidad');
                  }}
                  className="font-bold text-[#006A64] underline"
                >
                  {isEn ? 'Privacy policy' : 'Política de privacidad'}
                </a>
                .
              </p>
            </div>
            {guideSent ? (
              <p role="status" className="text-sm font-extrabold text-[#006A64] max-w-md">
                {isEn
                  ? '✓ Request received and pending delivery. Automated dispatch will be enabled once the delivery channel is activated.'
                  : '✓ Solicitud recibida y pendiente de entrega. El envío automático se habilitará al activar el canal de envío.'}
              </p>
            ) : (
              <div className="space-y-2 w-full lg:w-auto">
                <form onSubmit={handleGuideSubmit} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full lg:w-auto">
                  <label htmlFor="home-guide-contact-top" className="sr-only">
                    {isEn ? 'Email or phone' : 'Correo electrónico o teléfono'}
                  </label>
                  <input
                    id="home-guide-contact-top"
                    type="text"
                    required
                    value={guideContact}
                    onChange={(e) => {
                      setGuideContact(e.target.value);
                      if (guideError) setGuideError(null);
                    }}
                    placeholder={isEn ? 'Email or phone...' : 'Correo o teléfono...'}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#0C2339]/25 bg-white text-sm text-[#0C2339] sm:w-64"
                  />
                  <button
                    type="submit"
                    disabled={guideSubmitting}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[#006A64] hover:bg-[#0C2339] text-white text-sm font-extrabold cursor-pointer whitespace-nowrap disabled:opacity-60"
                  >
                    {guideSubmitting
                      ? isEn ? 'Registering…' : 'Registrando…'
                      : isEn ? 'Request free guide' : 'Solicitar guía gratis'}
                  </button>
                </form>
                {guideError && (
                  <p role="alert" className="text-xs font-bold text-rose-700 max-w-md">
                    {guideError}
                  </p>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Voluntary On-Click Launch Video Section (no rental claims) */}
        <section
          aria-labelledby="perquin-video-heading"
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12"
        >
          <div className="bg-white rounded-3xl border border-[#0C2339]/15 p-6 sm:p-8 shadow-xs flex flex-col md:flex-row items-center gap-6 justify-between">
            <div className="space-y-3 max-w-2xl">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFF9EC] border border-[#F4AB24]/50 text-xs font-extrabold text-[#0C2339]">
                {isEn ? '1-MINUTE VIDEO GUIDE' : 'GUÍA EN VIDEO · 1 MINUTO'}
              </span>
              <h2
                id="perquin-video-heading"
                className="text-2xl sm:text-3xl font-extrabold text-[#0C2339]"
              >
                {isEn
                  ? 'See how Tu Ruta 55+ works step by step'
                  : 'Mira cómo se usa Tu Ruta 55+ paso a paso'}
              </h2>
              <p className="text-sm sm:text-base text-[#486375] leading-relaxed">
                {isEn
                  ? 'Press play on the preview card to watch our short walkthrough with Spanish subtitles. Nothing loads until you press play.'
                  : 'Pulsa reproducir en la tarjeta de vista previa para ver la guía breve con subtítulos en español. El video solo carga cuando tú decides verlo.'}
              </p>
            </div>

            <div className="w-full md:w-[320px] shrink-0">
              {!videoOpen ? (
                <button
                  type="button"
                  onClick={() => setVideoOpen(true)}
                  aria-label={isEn ? 'Watch how to use Your Path 55+' : 'Ver cómo se usa Tu Ruta 55+'}
                  className="relative w-full rounded-2xl overflow-hidden border-2 border-[#F4AB24] shadow-md group cursor-pointer focus:outline-none focus-visible:ring-4 focus-visible:ring-[#F4AB24] bg-[#0C2339]"
                >
                  <img
                    src="/perquin-portrait.webp"
                    alt="Perquin de León — Ver cómo se usa Tu Ruta 55+"
                    className="w-full h-52 object-cover object-top grayscale group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-[#0C2339]/40 group-hover:bg-[#0C2339]/25 flex flex-col items-center justify-center gap-2 transition-colors p-3">
                    <span className="w-14 h-14 rounded-full bg-[#F4AB24] text-[#0C2339] flex items-center justify-center shadow-lg">
                      <Play className="w-6 h-6 ml-0.5" aria-hidden="true" />
                    </span>
                    <span className="px-3 py-1 rounded-full bg-[#0C2339]/85 text-white text-xs font-extrabold">
                      {isEn ? 'Play with subtitles' : 'Reproducir con subtítulos'}
                    </span>
                  </div>
                </button>
              ) : (
                <div className="rounded-2xl overflow-hidden border-2 border-[#0C2339] bg-black shadow-md">
                  <video
                    controls
                    autoPlay
                    playsInline
                    preload="metadata"
                    poster="/perquin-portrait.webp"
                    className="w-full max-h-[420px] mx-auto"
                  >
                    <source src="/video/tu-ruta-55-lanzamiento.mp4" type="video/mp4" />
                    <track
                      kind="subtitles"
                      src="/video/tu-ruta-55-lanzamiento.vtt"
                      srcLang="es"
                      label="Español"
                      default
                    />
                  </video>
                </div>
              )}
            </div>
          </div>

          {/* P1-5: Sígueme + Guía gratis 55+ después del video */}
          <div className="mt-6 bg-white rounded-2xl border border-[#0C2339]/12 p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-sm font-extrabold text-[#0C2339]">
                {isEn ? 'Follow me:' : 'Sígueme:'}
              </span>
              {[
                { label: 'YouTube', href: 'https://www.youtube.com/@perquindeleon' },
                { label: 'Instagram', href: 'https://www.instagram.com/perquindeleon' },
                { label: 'TikTok', href: 'https://www.tiktok.com/@perquindeleon' },
                { label: 'Facebook', href: 'https://www.facebook.com/perquindeleon' },
              ].map((soc) => (
                <a
                  key={soc.label}
                  href={soc.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[40px] inline-flex items-center px-3 py-1.5 rounded-xl bg-[#FAFBF8] hover:bg-[#E8F4F1] border border-[#0C2339]/15 text-xs sm:text-sm font-bold text-[#006A64]"
                >
                  {soc.label}
                </a>
              ))}
            </div>
            <p className="text-xs text-[#486375]">
              {isEn
                ? 'Educational content only — not personalized financial or legal advice.'
                : 'Contenido educativo e informativo, no asesoría personalizada.'}
            </p>
          </div>
        </section>
      </main>

      {/* Footer with info@perquindeleon.com & Legal Notice */}
      <footer className="bg-[#071B33] text-white py-10 px-4 sm:px-6 lg:px-8 border-t-4 border-[#FFBC32]">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-4 pb-1">
              <p className="text-base font-extrabold text-[#FFBC32]">
                Perquin de León · perquindeleon.com
              </p>
              <TuRutaACasaLogo variant="dark" className="h-7 w-auto" />
            </div>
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
              <a
                href="/privacidad"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/privacidad');
                }}
                className="text-white/95 hover:text-[#F4AB24] underline"
              >
                {isEn ? 'Privacy & Terms' : 'Privacidad y Términos'}
              </a>
              <a
                href="/tu-ruta-55"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/tu-ruta-55');
                }}
                className="text-white/95 hover:text-[#F4AB24] underline"
              >
                {isEn ? 'Your Path 55+' : 'Tu Ruta 55+'}
              </a>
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
