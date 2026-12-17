import React, { useEffect } from 'react';
import { ArrowLeft, ClipboardList, Compass, Database, Lock, ShieldCheck } from 'lucide-react';
import { PortalLayout } from '../components/PortalLayout.tsx';

export const PrivacyPage: React.FC = () => {
  useEffect(() => {
    document.title = 'Privacidad y Términos — Perquin de León';
  }, []);

  return (
    <PortalLayout
      activeRoute="privacidad"
      badge="Privacidad, Términos y Transparencia"
      title="Privacidad y Términos de Uso — Perquin de León"
      subtitle="Descripción clara de la portada principal (/), Tu Ruta 55+ (/tu-ruta-55 y /55), Tu Ruta para Comprar Casa en 2027 (/comprar-casa), Plan de Supervivencia Financiera 50+ (/plan-financiero-50) y el Portal para Realtors (/formulario)."
    >
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8 space-y-6 text-sm text-slate-700 leading-relaxed">
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-[#2B7A55] shrink-0 mt-0.5" />
          <p className="text-xs sm:text-sm leading-relaxed">
            <strong>Compromiso de independencia y separación de datos:</strong>{' '}
            <code>perquindeleon.com</code> es una plataforma educativa independiente (no
            afiliada ni respaldada por organismos gubernamentales). El uso de la portada (
            <code>/</code>), <strong>Tu Ruta 55+</strong> (<code>/tu-ruta-55</code> y{' '}
            <code>/55</code>), <strong>Tu Ruta para Comprar Casa en 2027</strong> (
            <code>/comprar-casa</code> y <code>/incentivos-florida</code>) y{' '}
            <strong>Plan 50+</strong> (<code>/plan-financiero-50</code>) es gratuito, sin
            registro obligatorio y funciona de forma local en tu navegador. Únicamente el
            cuestionario profesional para realtors (<code>/formulario</code>) envía datos
            comerciales al servidor de <strong>Perquin — Web y Contenido</strong>.
          </p>
        </div>

        <section className="space-y-2.5">
          <h2 className="text-base sm:text-lg font-extrabold text-[#102C46]">
            1. Portada y descripción de cada herramienta
          </h2>
          <ul className="list-disc pl-5 space-y-2 text-slate-700">
            <li>
              <strong>Portada principal (<code>/</code> · perquindeleon.com):</strong>{' '}
              Punto de entrada central que presenta las herramientas disponibles, el
              contacto público <code>info@perquindeleon.com</code> y el acceso directo a
              cada ruta sin recopilar datos personales.
            </li>
            <li>
              <strong>Tu Ruta 55+ (<code>/tu-ruta-55</code> y <code>/55</code>):</strong>{' '}
              Directorio gratuito y bilingüe para explorar programas de asistencia en
              alimentos, electricidad, vivienda, salud, medicamentos y retiro. Tus filtros,
              listas de documentos y programas guardados en <em>Mi Ruta</em> permanecen en
              el almacenamiento local de tu navegador (<code>localStorage</code>). La
              elegibilidad y aprobación final corresponden exclusivamente a cada entidad
              oficial.
            </li>
            <li>
              <strong>
                Tu Ruta para Comprar Casa en 2027 (<code>/comprar-casa</code> e{' '}
                <code>/incentivos-florida</code>):
              </strong>{' '}
              Calculadora hipotecaria, diagnóstico y guía de incentivos para compradores.
              Guarda simulaciones en <code>localStorage</code> y genera su PDF en el
              navegador (solo procesa un envío temporal si solicitas voluntariamente
              recibir tu PDF por correo vía Resend, sin guardar perfiles financieros).
            </li>
            <li>
              <strong>
                Plan de Supervivencia Financiera 50+ (<code>/plan-financiero-50</code>):
              </strong>{' '}
              Herramienta educativa de diagnóstico financiero y flujo de efectivo después de
              los 50 años. Todos los cálculos y avances se procesan localmente en tu
              dispositivo (<code>localStorage</code>).
            </li>
            <li>
              <strong>
                Web y Contenido para Realtors (<code>/formulario</code>,{' '}
                <code>/propuesta/[token]</code> y <code>/panel</code>):
              </strong>{' '}
              Portal profesional de <strong>Perquin — Web y Contenido</strong> para agentes
              inmobiliarios que solicitan una propuesta personalizada.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-base sm:text-lg font-extrabold text-[#102C46] flex items-center gap-2">
            <Database className="w-5 h-5 text-[#2B7A55] shrink-0" />
            <span>
              2. Qué recopila <code>/formulario</code> y dónde se guarda
            </span>
          </h2>
          <p>
            Cuando completas el cuestionario profesional en{' '}
            <code>/formulario</code>, recopilamos únicamente tu{' '}
            <strong>nombre completo</strong>,{' '}
            <strong>correo electrónico</strong>, <strong>WhatsApp</strong> y las{' '}
            <strong>12 respuestas operativas</strong> sobre tu marca, oferta
            prioritaria, público, zona, materiales y aprobación.
          </p>
          <p>
            A diferencia de las herramientas educativas gratuitas, esta información{' '}
            <strong>sí se envía al servidor y se almacena</strong> en la base de
            datos del servicio de Perquin (<strong>Cloudflare Pages / D1</strong>)
            con la única finalidad de analizar tu caso, preparar la propuesta,
            gestionar los comentarios o aprobaciones por versión en{' '}
            <code>/propuesta/[token]</code> y coordinar el servicio solicitado.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base sm:text-lg font-extrabold text-[#102C46] flex items-center gap-2">
            <Lock className="w-5 h-5 text-amber-600 shrink-0" />
            <span>
              3. Principio de datos mínimos y datos que NUNCA pedimos
            </span>
          </h2>
          <p>
            Solo pedimos la información comercial indispensable cuando completas{' '}
            <code>/formulario</code>. En ninguna herramienta del sitio (ni en{' '}
            <code>/</code>, <code>/tu-ruta-55</code>, <code>/comprar-casa</code>,{' '}
            <code>/plan-financiero-50</code> ni <code>/formulario</code>){' '}
            <strong>NUNCA</strong> te solicitaremos:
          </p>
          <ul className="list-disc pl-5 space-y-1 text-slate-700">
            <li>Contraseñas de redes sociales, correo o cuentas externas.</li>
            <li>Códigos de verificación (SMS, correo o autenticación 2FA).</li>
            <li>
              Documentos de identidad (cédula, pasaporte, licencia o Seguro
              Social / SSN).
            </li>
            <li>
              Datos bancarios, números de cuenta o tarjetas de crédito/débito.
            </li>
          </ul>
          <p className="text-xs text-slate-600">
            Si un proyecto profesional avanza a producción, preferimos permisos de
            colaborador en lugar de contraseñas compartidas.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base sm:text-lg font-extrabold text-[#102C46]">
            4. Seguridad, términos de uso y contacto
          </h2>
          <ul className="list-disc pl-5 space-y-1.5 text-slate-700">
            <li>
              <strong>Uso informativo y no asesoría oficial:</strong> el contenido de
              Tu Ruta 55+, Comprar Casa 2027 y Plan 50+ tiene fines exclusivamente
              educativos. Verifica siempre requisitos, montos y fechas en las fuentes
              oficiales enlazadas en cada ficha.
            </li>
            <li>
              <strong>Panel protegido en servidor:</strong> el acceso
              administrativo en <code>/panel</code> y sus rutas API están
              protegidos en el servidor con autenticación obligatoria para evitar
              accesos de visitantes externos.
            </li>
            <li>
              <strong>Enlaces individuales por versión:</strong> cada versión de
              propuesta se comparte mediante un enlace único{' '}
              <code>/propuesta/[token]</code> donde queda constancia de quién
              revisa o aprueba, la fecha y la versión exacta.
            </li>
            <li>
              <strong>Actualización, eliminación o consultas:</strong> puedes solicitar
              en cualquier momento la corrección o eliminación de tus datos o reportar
              información desactualizada escribiendo a{' '}
              <a
                href="mailto:info@perquindeleon.com"
                className="font-bold text-[#006A64] underline"
              >
                info@perquindeleon.com
              </a>
              .
            </li>
          </ul>
        </section>

        <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center gap-3">
          <a
            href="/"
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0C2339] hover:bg-[#006A64] text-white text-sm font-bold transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Volver a la portada principal</span>
          </a>

          <a
            href="/tu-ruta-55"
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#F4AB24] hover:bg-[#e59e1b] text-[#0C2339] text-sm font-extrabold transition-colors"
          >
            <Compass className="w-4 h-4" />
            <span>Ir a Tu Ruta 55+</span>
          </a>

          <a
            href="/formulario"
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-[#102C46] text-sm font-bold transition-colors"
          >
            <ClipboardList className="w-4 h-4" />
            <span>Portal para Realtors</span>
          </a>
        </div>
      </div>
    </PortalLayout>
  );
};

export default PrivacyPage;
