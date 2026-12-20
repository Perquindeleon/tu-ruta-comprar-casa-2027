import { pageSeo } from '../pageSeo';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, Menu, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { PerquinWordmark } from './PerquinWordmark';
import { TuRutaACasaLogo } from './TuRutaACasaLogo';
import { Ruta55Logo } from '../ruta55/components/Ruta55Logo';

const paths = {
  benefits: { name: 'Tu Ruta 55+', href: '/tu-ruta-55' },
  house: { name: 'Tu Ruta a Casa', href: '/comprar-casa' },
  finance: { name: 'Tu Ruta Financiera', href: '/plan-financiero-50' },
  retirement: { name: 'Tu Ruta al Retiro', href: '' },
};
type Tool = keyof typeof paths;

export function RouteLink({ tool, children }: { tool: Tool; children: ReactNode }) {
  const { href } = paths[tool];
  return href ? <a href={href}>{children}</a> : <article>{children}</article>;
}

export function Logo({ tool }: { tool: Tool }) {
  if (tool === 'benefits') return <Ruta55Logo className="brand-logo" />;
  if (tool === 'house') return <TuRutaACasaLogo className="brand-logo" />;
  return <img className="brand-logo" src={tool === 'finance' ? '/tu-ruta-financiera.svg' : '/tu-ruta-al-retiro.svg'} alt={paths[tool].name} />;
}

type HeaderProps = {
  tool?: Tool;
  onStart?: () => void;
  onHome?: () => void;
  children?: ReactNode;
  extra?: ReactNode;
  controls?: ReactNode;
  banner?: ReactNode;
};

export function BrandHeader({ tool, onStart, onHome, children, extra, controls, banner }: HeaderProps) {
  const { lang, setLang } = useLanguage();
  const en = lang === 'en';
  useEffect(() => {
    const meta = pageSeo(location.pathname, en);
    if (!meta || tool === 'benefits') return;
    const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]') ?? document.createElement('link');
    canonical.rel = 'canonical';
    canonical.href = meta.url;
    document.head.appendChild(canonical);
    for (const [name, value] of Object.entries(meta.tags)) {
      document.querySelector(`meta[${name.startsWith('og:') ? 'property' : 'name'}="${name}"]`)?.setAttribute('content', value);
    }
    return () => { canonical.remove(); };
  }, [en, tool]);
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const header = useRef<HTMLElement>(null);
  useEffect(() => {
    const close = (e: Event) => {
      if (!header.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('focusin', close);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('focusin', close);
    };
  }, []);

  const links = children ?? <>
    <a href="/">{en ? 'Home' : 'Inicio'}</a>
    {Object.values(paths).filter(p => p.href).map(p => <a key={p.href} href={p.href}>{p.name}</a>)}
    <a href="/mi-historia">{en ? 'My story' : 'Mi historia'}</a>
  </>;
  return <header ref={header} className="brand-header no-print ruta55-no-print"
    onKeyDown={e => { if (e.key === 'Escape' && open) { setOpen(false); toggle.current?.focus(); } }}>
    <a className="brand-skip" href={tool === 'benefits' ? '#ruta55-main' : '#inicio'}>{en ? 'Skip to main content' : 'Saltar al contenido principal'}</a>
    {banner}
    <div className="brand-bar">
      {tool ? <>
        <button className="brand-tool" onClick={onStart}>
          <Logo tool={tool} />
          <small>{en ? 'By' : 'Por'} Perquin de León</small>
        </button>
        <a href="/" className="brand-back" aria-label={en ? 'Back to Perquin' : 'Volver a Perquin'}
          onClick={e => { if (onHome) { e.preventDefault(); onHome(); } }}>
          <ArrowLeft size={18}/><span>{en ? 'Home' : 'Inicio'}</span>
        </a>
      </> : <a href="/" className="brand-name"><PerquinWordmark /></a>}
      <nav className="brand-links" aria-label={en ? 'Main' : 'Principal'}>{links}</nav>
      {controls}
      <div className="brand-lang" role="group" aria-label={en ? 'Language' : 'Idioma'}>
        {(['es','en'] as const).map(code => <button key={code} lang={code} aria-pressed={lang === code}
          onClick={() => setLang(code)}>{code.toUpperCase()}</button>)}
      </div>
      <button className="brand-menu" ref={toggle} onClick={() => setOpen(!open)} aria-controls="brand-panel"
        aria-expanded={open} aria-label={open ? (en ? 'Close navigation menu' : 'Cerrar menú de navegación') : (en ? 'Open navigation menu' : 'Abrir menú de navegación')}>{open ? <X/> : <Menu/>}</button>
    </div>
    <nav id="brand-panel" hidden={!open} aria-label={en ? 'More options' : 'Más opciones'}
      onClick={e => { if ((e.target as Element).closest('button,a')) setOpen(false); }}>
      <div className="brand-compact">{links}</div>
      {extra ?? <>
        <a href="/formulario">{en ? 'Realtor services' : 'Servicios para Realtors'}</a>
        <a href="/incentivos-florida">{en ? 'Florida incentives' : 'Incentivos de Florida'}</a>
        <a href="/privacidad">{en ? 'Privacy & terms' : 'Privacidad y Términos'}</a>
        <a href="mailto:info@perquindeleon.com">{en ? 'Contact' : 'Contacto'}</a>
      </>}
    </nav>
  </header>;
}

export function BrandFooter() {
  const en = useLanguage().lang === 'en';
  return <footer className="brand-footer">
    <div className="wrap">
      <a href="/"><PerquinWordmark/></a>
      <p>{en
        ? 'Independent educational platform. No government affiliation or endorsement. Our directories are free. We never ask for Social Security numbers, bank accounts or payments.'
        : 'Plataforma educativa independiente. No está afiliada ni respaldada por organismos gubernamentales. Nuestros directorios son gratuitos. Nunca pedimos número de Seguro Social, cuentas bancarias ni pagos.'}</p>
      <div className="flex flex-wrap gap-x-6">
        <a href="mailto:info@perquindeleon.com">info@perquindeleon.com</a>
        <a href="/privacidad">{en ? 'Privacy & terms' : 'Privacidad y Términos'}</a>
        <a href="/tu-ruta-55">Tu Ruta 55+</a>
        <a href="/mi-historia">{en ? 'My story' : 'Mi historia'}</a>
      </div>
      <small>© 2026 Perquin de León · @perquindeleon</small>
    </div>
  </footer>;
}
