import React from 'react';
import { ArrowLeft, ClipboardList, Database, Lock, ShieldCheck } from 'lucide-react';
import { PortalLayout } from '../components/PortalLayout.tsx';

export const PrivacyPage: React.FC = () => {
  return (
    <PortalLayout
      activeRoute="privacidad"
      badge="Transparencia y protección de datos"
      title="Política de privacidad — Portal profesional y guía educativa"
      subtitle="Explicación clara sobre qué datos recopila el cuestionario para realtors (/formulario), dónde se almacenan y en qué se diferencia de la herramienta local para compradores."
    >
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8 space-y-6 text-sm text-slate-700 leading-relaxed">
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-[#2B7A55] shrink-0 mt-0.5" />
          <p className="text-xs sm:text-sm leading-relaxed">
            <strong>Compromiso claro de separación:</strong> El cuestionario
            profesional (<code>/formulario</code>) envía tus respuestas a{' '}
            <strong>Perquin — Web y Contenido</strong> para preparar y revisar tu
            propuesta, mientras que la calculadora y diagnóstico de compradores (
            <code>/</code> y <code>/incentivos-florida</code>) funcionan de
            forma local en tu navegador sin transferir información al portal.
          </p>
        </div>

        <section className="space-y-2">
          <h2 className="text-base sm:text-lg font-extrabold text-[#102C46] flex items-center gap-2">
            <Database className="w-5 h-5 text-[#2B7A55] shrink-0" />
            <span>
              1. Qué recopila <code>/formulario</code> y dónde se guarda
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
            A diferencia de la guía educativa, esta información{' '}
            <strong>sí se envía al servidor y se almacena</strong> en la base de
            datos del servicio de Perquin (<strong>Cloudflare Pages / D1</strong>)
            con la única finalidad de analizar tu caso, preparar la propuesta,
            gestionar los comentarios o aprobaciones por versión en{' '}
            <code>/propuesta/[token]</code> y coordinar el piloto autorizado.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base sm:text-lg font-extrabold text-[#102C46] flex items-center gap-2">
            <Lock className="w-5 h-5 text-amber-600 shrink-0" />
            <span>
              2. Principio de datos mínimos y datos que NUNCA pedimos
            </span>
          </h2>
          <p>
            Solo pedimos la información comercial indispensable para diseñar tu
            propuesta inicial. Si algún dato no está listo, puedes escribir{' '}
            <strong>"por definir"</strong>.
          </p>
          <p>
            En el cuestionario ni en el portal <strong>NUNCA</strong> te
            solicitaremos:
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
            Si el proyecto avanza a producción, preferimos permisos de
            colaborador en lugar de contraseñas compartidas.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base sm:text-lg font-extrabold text-[#102C46]">
            3. Diferencia con la guía educativa y calculadora de compradores
          </h2>
          <p>
            La guía educativa para compradores disponible en <code>/</code> y{' '}
            <code>/incentivos-florida</code> guarda sus simulaciones, respuestas
            del diagnóstico y checklist únicamente en el almacenamiento local de
            tu navegador (<code>localStorage</code> del dispositivo) y genera su
            PDF en el propio navegador.
          </p>
          <p>
            Ningún dato ingresado en la calculadora o diagnóstico de compradores
            se transfiere hacia <code>/formulario</code> ni a la base de datos
            del portal profesional (en la guía de compradores solo se procesa un
            envío temporal si el usuario solicita voluntariamente recibir su PDF
            por correo vía Resend, sin guardar perfiles financieros).
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base sm:text-lg font-extrabold text-[#102C46]">
            4. Seguridad de acceso, enlaces por versión y tus derechos
          </h2>
          <ul className="list-disc pl-5 space-y-1.5 text-slate-700">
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
              <strong>Actualización o eliminación:</strong> puedes solicitar en
              cualquier momento la corrección o eliminación de tu ficha y
              respuestas contactando directamente a Perquin por el correo o
              WhatsApp utilizados en el piloto.
            </li>
          </ul>
        </section>

        <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center gap-3">
          <a
            href="/formulario"
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#2B7A55] hover:bg-[#36986A] text-white text-sm font-bold transition-colors"
          >
            <ClipboardList className="w-4 h-4" />
            <span>Ir al cuestionario profesional</span>
          </a>

          <a
            href="/"
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-[#102C46] text-sm font-bold transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Volver a la guía de compradores</span>
          </a>
        </div>
      </div>
    </PortalLayout>
  );
};

export default PrivacyPage;
