import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ClipboardList,
  Compass,
  Database,
  Globe,
  Home,
  Lock,
  ShieldCheck,
} from 'lucide-react';

export const PrivacyPage: React.FC = () => {
  const [isEn, setIsEn] = useState<boolean>(
    () => typeof document !== 'undefined' && document.documentElement.lang === 'en'
  );

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.lang = isEn ? 'en' : 'es';
    document.title = isEn
      ? 'Privacy & Terms — Perquin de León'
      : 'Privacidad y Términos — Perquin de León';
  }, [isEn]);

  const handleToggleLang = () => {
    setIsEn((prev) => !prev);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFBF8] text-[#0C2339]">
      {/* General Perquin de León Brand Header */}
      <header className="no-print sticky top-0 z-40 bg-[#FAFBF8] border-b border-[#0C2339]/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <a
              href="/"
              className="flex items-center gap-2.5 text-left rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4AB24]"
            >
              <img
                src="/perquin-portrait.webp"
                alt="Perquin de León"
                className="w-10 h-10 rounded-full object-cover object-top grayscale border-2 border-[#F4AB24] shrink-0"
              />
              <div>
                <span className="block text-base font-extrabold text-[#0C2339] leading-tight">
                  Perquin de León
                </span>
                <span className="block text-xs font-semibold text-[#486375]">
                  perquindeleon.com
                </span>
              </div>
            </a>

            <a
              href="/"
              className="min-h-[44px] inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white hover:bg-[#FFF9EC] border border-[#0C2339]/20 text-sm font-extrabold text-[#006A64]"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isEn ? 'Home' : 'Inicio'}</span>
            </a>
          </div>

          <nav
            aria-label={isEn ? 'Site sections' : 'Secciones del sitio'}
            className="hidden md:flex items-center gap-2 text-sm font-bold"
          >
            <a href="/tu-ruta-55" className="px-3 py-2 rounded-xl hover:bg-white text-[#0C2339]">
              {isEn ? 'Your Path 55+' : 'Tu Ruta 55+'}
            </a>
            <a href="/comprar-casa" className="px-3 py-2 rounded-xl hover:bg-white text-[#0C2339]">
              {isEn ? 'Homebuying 2027' : 'Comprar Casa'}
            </a>
            <a href="/plan-financiero-50" className="px-3 py-2 rounded-xl hover:bg-white text-[#0C2339]">
              Plan 50+
            </a>
            <a href="/formulario" className="px-3 py-2 rounded-xl hover:bg-white text-[#0C2339]">
              Realtors
            </a>
          </nav>

          <button
            type="button"
            onClick={handleToggleLang}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0C2339] text-white text-sm font-bold cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4AB24]"
          >
            <Globe className="w-4 h-4 text-[#F4AB24]" aria-hidden="true" />
            <span>{isEn ? 'Español' : 'English'}</span>
          </button>
        </div>
      </header>

      <main className="flex-1">
        <section className="bg-[#0C2339] text-white py-8 sm:py-10 px-4 sm:px-6 lg:px-8 border-b-4 border-[#F4AB24]">
          <div className="max-w-4xl mx-auto space-y-2">
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-extrabold bg-[#F4AB24] text-[#0C2339]">
              {isEn ? 'Privacy, Terms & Transparency' : 'Privacidad, Términos y Transparencia'}
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold">
              {isEn
                ? 'Privacy Policy & Terms of Use — Perquin de León'
                : 'Privacidad y Términos de Uso — Perquin de León'}
            </h1>
            <p className="text-sm sm:text-base text-white/90 leading-relaxed">
              {isEn
                ? 'Clear explanation of data handling across the home page (/), Your Path 55+ (/tu-ruta-55, /55), Homebuying 2027 (/comprar-casa, /incentivos-florida), Financial Plan 50+ (/plan-financiero-50), and the Realtors Portal (/formulario).'
                : 'Descripción clara del manejo de datos en la portada (/), Tu Ruta 55+ (/tu-ruta-55 y /55), Comprar Casa 2027 (/comprar-casa e /incentivos-florida), Plan 50+ (/plan-financiero-50) y el Portal para Realtors (/formulario).'}
            </p>
          </div>
        </section>

        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-6 sm:p-8 space-y-6 text-sm text-slate-700 leading-relaxed">
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-[#2B7A55] shrink-0 mt-0.5" />
              <p className="text-xs sm:text-sm leading-relaxed">
                <strong>
                  {isEn
                    ? 'Independence & data separation commitment:'
                    : 'Compromiso de independencia y separación de datos:'}
                </strong>{' '}
                {isEn ? (
                  <>
                    <code>perquindeleon.com</code> is an independent educational platform (not affiliated with or endorsed by any government agency). Browsing <strong>Your Path 55+</strong>, <strong>Homebuying 2027</strong>, and <strong>Plan 50+</strong> is 100% free, requires no registration, and saves your calculations/favorites locally on your device. Only voluntary requests (the free 55+ guide or realtor alerts on <code>/</code>, and the professional questionnaire on <code>/formulario</code>) transmit the contact details you submit to our server.
                  </>
                ) : (
                  <>
                    <code>perquindeleon.com</code> es una plataforma educativa independiente (no afiliada ni respaldada por organismos gubernamentales). Consultar <strong>Tu Ruta 55+</strong>, <strong>Comprar Casa 2027</strong> y <strong>Plan 50+</strong> es gratuito, sin registro obligatorio y guarda tus cálculos o favoritos localmente en tu dispositivo. Únicamente las solicitudes voluntarias (guía 55+ o alertas para realtors en <code>/</code> cuando el canal está activo, y el cuestionario profesional en <code>/formulario</code>) transmiten al servidor los datos de contacto que envías.
                  </>
                )}
              </p>
            </div>

            <section className="space-y-2.5">
              <h2 className="text-base sm:text-lg font-extrabold text-[#102C46]">
                {isEn ? '1. Tools & local-only browser storage' : '1. Herramientas gratuitas y uso local en tu navegador'}
              </h2>
              <ul className="list-disc pl-5 space-y-2 text-slate-700">
                <li>
                  <strong>{isEn ? 'Your Path 55+ (/tu-ruta-55 and /55):' : 'Tu Ruta 55+ (/tu-ruta-55 y /55):'}</strong>{' '}
                  {isEn
                    ? 'Bilingual directory for food, utilities, housing, health, medications, and retirement programs. Your filters, document checklists, and saved items in My Path stay only in your browser localStorage.'
                    : 'Directorio bilingüe para explorar ayudas de alimentos, electricidad, vivienda, salud, medicamentos y retiro. Tus filtros, listas de documentos y programas guardados en Mi Ruta permanecen únicamente en el localStorage de tu navegador.'}
                </li>
                <li>
                  <strong>{isEn ? 'Homebuying 2027 (/comprar-casa & /incentivos-florida):' : 'Comprar Casa 2027 (/comprar-casa e /incentivos-florida):'}</strong>{' '}
                  {isEn
                    ? 'Mortgage calculator, readiness diagnostic, and Florida builder incentives guide. Simulations are saved locally and PDFs are generated in your browser.'
                    : 'Calculadora hipotecaria, diagnóstico y guía de incentivos en Florida. Tus simulaciones se guardan localmente y el PDF se genera en tu navegador.'}
                </li>
                <li>
                  <strong>{isEn ? 'Financial Plan 50+ (/plan-financiero-50):' : 'Plan de Supervivencia Financiera 50+ (/plan-financiero-50):'}</strong>{' '}
                  {isEn
                    ? 'Educational cash-flow and runway diagnostic for adults 50+. All numbers stay strictly on your device.'
                    : 'Herramienta educativa de flujo de efectivo después de los 50 años. Todas tus cifras permanecen estrictamente en tu dispositivo.'}
                </li>
              </ul>
            </section>

            <section className="space-y-2.5">
              <h2 className="text-base sm:text-lg font-extrabold text-[#102C46] flex items-center gap-2">
                <Database className="w-5 h-5 text-[#2B7A55] shrink-0" />
                <span>
                  {isEn
                    ? '2. Voluntary forms: Guide, Realtor alerts & /formulario'
                    : '2. Formularios voluntarios: Guía 55+, Alertas Realtors y /formulario'}
                </span>
              </h2>
              <ul className="list-disc pl-5 space-y-2 text-slate-700">
                <li>
                  <strong>{isEn ? 'Free 55+ Guide & Realtor Alerts on /:' : 'Guía gratis 55+ y Alertas para Realtors en /:'}</strong>{' '}
                  {isEn
                    ? 'Purpose: register your email request to receive the educational 55+ guide or realtor availability notices. Channel & destination: sent via HTTPS to /api/ruta55/intake (Cloudflare D1, encrypted at rest). Note for review: automated email dispatch is pending final provider activation; if inactive, the form preserves your input and shows an error instead of faking delivery.'
                    : 'Finalidad: registrar tu correo para recibir la guía educativa 55+ o avisos de disponibilidad para realtors. Canal y destino: se envía por HTTPS a /api/ruta55/intake (Cloudflare D1, correo cifrado). Pendiente de revisión: el despacho automático por correo está en activación final; si el canal está desactivado, el formulario conserva tus datos y muestra un aviso en lugar de fingir el envío.'}
                </li>
                <li>
                  <strong>{isEn ? 'Professional Questionnaire (/formulario):' : 'Cuestionario profesional para realtors (/formulario):'}</strong>{' '}
                  {isEn
                    ? 'Collects your full name, email, WhatsApp, and 12 operational answers about your brand and offer. Stored in Cloudflare Pages / D1 solely to prepare your custom proposal (/propuesta/[token]).'
                    : 'Recopila únicamente tu nombre completo, correo electrónico, WhatsApp y las 12 respuestas operativas sobre tu marca y oferta. Se almacena en Cloudflare Pages / D1 exclusivamente para preparar tu propuesta (/propuesta/[token]).'}
                </li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="text-base sm:text-lg font-extrabold text-[#102C46] flex items-center gap-2">
                <Lock className="w-5 h-5 text-amber-600 shrink-0" />
                <span>
                  {isEn
                    ? '3. Data we NEVER request'
                    : '3. Datos que NUNCA solicitamos'}
                </span>
              </h2>
              <p>
                {isEn
                  ? 'Across the entire site we NEVER ask for passwords, SMS/2FA verification codes, Social Security Numbers (SSN), IDs/passports, or bank/card numbers.'
                  : 'En ninguna parte del sitio solicitamos contraseñas, códigos 2FA/SMS, número de Seguro Social (SSN), documentos de identidad ni cuentas bancarias o tarjetas.'}
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base sm:text-lg font-extrabold text-[#102C46]">
                {isEn ? '4. Retention, opt-out & data deletion' : '4. Conservación, baja y eliminación de datos'}
              </h2>
              <p>
                {isEn ? (
                  <>
                    You may request updates, opt-out from alerts, or permanent deletion of your submitted contact records at any time by writing to{' '}
                    <a href="mailto:info@perquindeleon.com" className="font-bold text-[#006A64] underline">
                      info@perquindeleon.com
                    </a>
                    . (Exact retention period for guide/alert subscriptions is pending final operational policy review.)
                  </>
                ) : (
                  <>
                    Puedes solicitar en cualquier momento la baja de alertas, actualización o eliminación definitiva de tus datos escribiendo a{' '}
                    <a href="mailto:info@perquindeleon.com" className="font-bold text-[#006A64] underline">
                      info@perquindeleon.com
                    </a>
                    . (El plazo exacto de conservación para suscripciones de guía/alertas queda señalado para confirmación en la política operativa final.)
                  </>
                )}
              </p>
            </section>

            <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center gap-3">
              <a
                href="/"
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0C2339] hover:bg-[#006A64] text-white text-sm font-bold transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>{isEn ? 'Back to home page' : 'Volver a la portada principal'}</span>
              </a>

              <a
                href="/tu-ruta-55"
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#F4AB24] hover:bg-[#e59e1b] text-[#0C2339] text-sm font-extrabold transition-colors"
              >
                <Compass className="w-4 h-4" />
                <span>{isEn ? 'Go to Your Path 55+' : 'Ir a Tu Ruta 55+'}</span>
              </a>

              <a
                href="/comprar-casa"
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-[#102C46] text-sm font-bold transition-colors"
              >
                <Home className="w-4 h-4" />
                <span>{isEn ? 'Go to buyer guide' : 'Ir a la guía de compradores'}</span>
              </a>

              <a
                href="/formulario"
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-[#102C46] text-sm font-bold transition-colors"
              >
                <ClipboardList className="w-4 h-4" />
                <span>{isEn ? 'Realtors Portal' : 'Portal para Realtors'}</span>
              </a>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default PrivacyPage;
