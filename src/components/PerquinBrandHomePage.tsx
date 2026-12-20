import React, { useEffect, useState } from 'react';
import { ArrowRight, Building2, Play, ShieldCheck } from 'lucide-react';
import { BrandHeader, BrandFooter, Logo, RouteLink } from './Brand';
import { StoryIntro } from './Story';
import { useLanguage } from '../context/LanguageContext';
import { Ruta55ShowcaseCarousel } from './Ruta55ShowcaseCarousel';
import { RUTA55_CONFIG } from '../ruta55/data/config';

interface PerquinBrandHomePageProps {
  onNavigate: (
    path: '/' | '/comprar-casa' | '/incentivos-florida' | '/formulario' | '/privacidad' | '/plan-financiero-50' | '/tu-ruta-55'
  ) => void;
}

export const PerquinBrandHomePage: React.FC<PerquinBrandHomePageProps> = ({
  onNavigate,
}) => {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const formsOpen = RUTA55_CONFIG.formsPublicEnabled;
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
      if (!res.ok || data.ok !== true || data.stored === false ||
          !(data.stored === true || (data.accepted === true && data.status === 'registrada_pendiente_entrega'))) {
        setGuideError(
          data.status === 'pending_privacy_approval' || res.ok || res.status >= 500
            ? isEn
              ? 'We cannot save your request right now. Your contact is still here; you can also write to info@perquindeleon.com.'
              : 'Ahora mismo no podemos guardar tu solicitud. Tu dato sigue en pantalla; también puedes escribir a info@perquindeleon.com.'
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
      if (!res.ok || data.ok !== true || data.stored === false ||
          !(data.stored === true || (data.accepted === true && data.status === 'registrada_pendiente_entrega'))) {
        setRealtorError(
          data.status === 'pending_privacy_approval' || res.ok || res.status >= 500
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
    document.title = isEn ? 'Perquin de León | Free financial education' : 'Perquin de León | Educación financiera gratuita';
  }, [isEn]);

  useEffect(() => {
    if (location.hash === '#herramientas-perquin') document.getElementById('herramientas-perquin')?.scrollIntoView();
  }, []);

  const tools = [
    { id: 'benefits', desc: isEn ? 'Discover benefits and assistance you might be missing.' : 'Descubre ayudas y beneficios que podrías estar dejando pasar.', cta: isEn ? 'Find benefits' : 'Buscar ayudas' },
    { id: 'house', desc: isEn ? 'Find out how much you could afford for your next home.' : 'Descubre cuánto podrías pagar por tu próxima vivienda.', cta: isEn ? 'Calculate my payment' : 'Calcular mi pago' },
    { id: 'finance', desc: isEn ? 'Find out how long you could live without a paycheck.' : 'Descubre cuánto tiempo podrías vivir sin recibir un salario.', cta: isEn ? 'Assess my finances' : 'Evaluar mis finanzas' },
    { id: 'retirement', desc: isEn ? 'Prepare today for greater peace of mind in retirement.' : 'Prepárate hoy para disfrutar tu futuro con mayor tranquilidad.', cta: isEn ? 'Coming soon' : 'Próximamente' },
  ] as const;

  return (
    <div className="brand-page">
      <BrandHeader/>
      <main id="inicio">
        <section className="personal">
          <div className="wrap">
            <h1>{isEn ? "I'm Perquin." : 'Soy Perquin.'}
              <em>{isEn ? "Let's talk about money." : 'Hablemos de dinero.'}</em>
            </h1>
            <img src="/perquin-portrait.webp" alt="Perquin de León" fetchPriority="high"/>
            <div className="personal-body">
              <p>{isEn ? 'I learned how to build wealth, made financial mistakes and discovered how much the right information can change a decision.' : 'Aprendí a construir patrimonio, cometí errores financieros y descubrí que muchas decisiones cambian cuando tienes la información correcta.'}</p>
              <p>{isEn ? 'Today I share what I’ve learned to help you make better decisions about your money, your home and your future.' : 'Hoy comparto lo que he aprendido para ayudarte a tomar mejores decisiones sobre tu dinero, tu hogar y tu futuro.'}</p>
              <div className="actions">
                <a className="primary" href="#herramientas-perquin">{isEn ? 'Explore my tools' : 'Explora mis herramientas'} <ArrowRight size={18}/></a>
                <a className="secondary" href="/mi-historia">{isEn ? 'Get to know my story' : 'Conoce mi historia'}</a>
              </div>
            </div>
          </div>
        </section>
        <section id="herramientas-perquin" className="routes wrap">
          <h2>{isEn ? 'What do you need today?' : '¿Qué necesitas hoy?'}</h2>
          <div className="route-grid">
            {tools.map(({id,desc,cta}) => (
              <RouteLink key={id} tool={id}>
                <div><Logo tool={id}/></div>
                <p>{desc}</p>
                <strong>{cta}{id !== 'retirement' && <ArrowRight size={17}/>}</strong>
              </RouteLink>
            ))}
          </div>
        </section>
        <StoryIntro/>
        <section
          aria-label={isEn ? 'Featured tools and Tu Ruta 55+' : 'Herramientas destacadas y Tu Ruta 55+'}
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-2 sm:pt-4 pb-10"
        >
          <div className="py-8 lg:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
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
                  ? 'Tu Ruta 55+ for you and your family'
                  : 'Tu Ruta 55+ para ti y tu familia'}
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

            <div className="lg:col-span-6 min-w-0 flex flex-col items-center lg:items-stretch gap-4">
              <Ruta55ShowcaseCarousel
                isEn={isEn}
                onOpenRuta55={() => onNavigate('/tu-ruta-55')}
              />
            </div>
          </div>
        </section>
        <section
          aria-labelledby="perquin-video-heading"
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12"
        >
          <div className="bg-slate-100 rounded-2xl p-5 sm:p-8 flex flex-col md:flex-row items-center gap-6 justify-between">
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
                    alt=""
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
        </section>
        <section className="resources wrap">
          <h2>{isEn ? 'Educational resources' : 'Recursos educativos'}</h2>
          <div>
            <a href="/comprar-casa#biblioteca">{isEn ? 'Homebuying library' : 'Biblioteca para comprar casa'} <ArrowRight/></a>
            <a href="/comprar-casa#preguntas">{isEn ? 'Homebuying FAQs' : 'Preguntas sobre la compra de vivienda'} <ArrowRight/></a>
            <a href="/incentivos-florida">{isEn ? 'Florida builder incentives' : 'Incentivos de constructoras en Florida'} <ArrowRight/></a>
          </div>
        </section>
        <section
          aria-label={isEn ? 'Free 55+ guide' : 'Guía gratis 55+'}
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8"
        >
          <div className="bg-[#FFF9EC] rounded-2xl border border-[#F4AB24]/50 p-4 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1 max-w-xl">
              <p className="text-base font-extrabold text-[#0C2339]">
                {isEn ? 'Free 55+ guide coming soon' : 'Guía gratuita 55+ en preparación'}
              </p>
              <p className="text-xs sm:text-sm text-[#486375]">
                {formsOpen
                  ? (isEn
                    ? 'Leave your email or phone to request a notification (educational information, not personalized financial or legal advice). '
                    : 'Déjanos tu correo o teléfono para solicitar un aviso (información educativa, no es asesoría financiera ni legal personalizada). ')
                  : (isEn
                    ? 'Educational information, not personalized financial or legal advice. '
                    : 'Información educativa, no es asesoría financiera ni legal personalizada. ')}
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
            {!formsOpen ? (
              <p role="status" data-testid="guide-coming-soon" className="text-sm font-extrabold text-[#006A64] max-w-md">
                {isEn ? 'Coming soon' : 'Próximamente'}
              </p>
            ) : guideSent ? (
              <p role="status" className="text-sm font-extrabold text-[#006A64] max-w-md">
                {isEn
                  ? '✓ Request received. The guide is not ready yet.'
                  : '✓ Solicitud recibida. La guía todavía no está lista.'}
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
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[#006A64] hover:bg-[#0C2339] text-white text-sm font-extrabold cursor-pointer whitespace-normal disabled:opacity-60"
                  >
                    {guideSubmitting
                      ? isEn ? 'Registering…' : 'Registrando…'
                      : isEn ? 'Notify me when it’s available.' : 'Avísame cuando esté disponible.'}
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
        <section className="wrap">
          <article className="border-y py-8 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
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
              {!formsOpen ? (
                <p role="status" data-testid="realtor-alerts-coming-soon" className="text-xs font-bold text-[#006A64]">
                  {isEn ? 'Realtor alerts: coming soon.' : 'Alertas para Realtors: próximamente.'}
                </p>
              ) : realtorAlertSent ? (
                <p role="status" className="text-xs font-bold text-[#006A64]">
                  {isEn
                    ? '✓ Alert request received and pending delivery.'
                    : '✓ Solicitud recibida y pendiente de entrega.'}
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
        <section className="wrap pb-8">
          <div className="mt-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-sm font-extrabold text-[#0C2339]">
                {isEn ? 'Follow me:' : 'Sígueme:'}
              </span>
              {[
                { label: 'YouTube', href: 'https://www.youtube.com/channel/UCuxgES1MD7dksT9D3cDKR2w' },
                { label: 'Instagram', href: 'https://www.instagram.com/perquindeleon' },
                { label: 'TikTok', href: 'https://www.tiktok.com/@perquindeleon' },
                { label: 'Facebook', href: 'https://www.facebook.com/perquindeleon' },
              ].map((soc) => (
                <a
                  key={soc.label}
                  href={soc.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] inline-flex items-center px-3 py-1.5 rounded-xl bg-[#FAFBF8] hover:bg-[#E8F4F1] border border-[#0C2339]/15 text-xs sm:text-sm font-bold text-[#006A64]"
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
      <BrandFooter/>
    </div>
  );
};
