import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Info,
  Loader2,
  Lock,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { PortalLayout } from '../components/PortalLayout.tsx';
import type {
  ApiErrorResponse,
  CreateProjectResponse,
  IntakeAnswers,
  ProjectStatus,
} from '../types.ts';
import {
  MAX_INTAKE_ANSWER_LENGTH,
  POR_DEFINIR_VALUE,
  buildIntakePayload,
  createEmptyIntakeState,
  generateClientSubmissionId,
  getFirstErrorStep,
  validateIntakeForm,
  validateIntakeStep,
  type IntakeFormState,
  type IntakeWizardStep,
} from '../utils/intakeValidation.ts';

const STEP_META: readonly {
  step: IntakeWizardStep;
  shortTitle: string;
  shortTitleEn: string;
  title: string;
  titleEn: string;
  description: string;
  descriptionEn: string;
}[] = [
  {
    step: 1,
    shortTitle: 'Contacto',
    shortTitleEn: 'Contact',
    title: 'Paso 1 — Contacto y marca',
    titleEn: 'Step 1 — Contact & Brand',
    description:
      'Datos para coordinar el piloto y preparar tu propuesta inicial.',
    descriptionEn:
      'Details to coordinate your pilot and prepare your initial proposal.',
  },
  {
    step: 2,
    shortTitle: 'Oferta',
    shortTitleEn: 'Offer',
    title: 'Paso 2 — Oferta prioritaria y comprador ideal',
    titleEn: 'Step 2 — Priority Offer & Ideal Buyer',
    description:
      'Qué servicio o propiedad verificada quieres destacar primero y a quién va dirigida.',
    descriptionEn:
      'Which verified service or property you want to highlight first and who it is for.',
  },
  {
    step: 3,
    shortTitle: 'Confianza',
    shortTitleEn: 'Trust',
    title: 'Paso 3 — Confianza, tono y materiales',
    titleEn: 'Step 3 — Trust, Tone & Materials',
    description:
      'Respaldo real, estilo de comunicación y recursos autorizados disponibles.',
    descriptionEn:
      'Verified credentials, communication style, and available approved assets.',
  },
  {
    step: 4,
    shortTitle: 'Cierre',
    shortTitleEn: 'Wrap-up',
    title: 'Paso 4 — Conversión, presupuesto y aprobación',
    titleEn: 'Step 4 — Conversion, Budget & Approval',
    description:
      'Cómo atenderás los contactos, referencia del piloto y responsable de aprobar.',
    descriptionEn:
      'How you will handle leads, pilot budget reference, and approval contact.',
  },
];

const STATUS_LABELS: Record<ProjectStatus, { es: string; en: string }> = {
  received: { es: 'Recibida', en: 'Received' },
  under_review: { es: 'En revisión', en: 'Under review' },
  changes_requested: { es: 'Cambios solicitados', en: 'Changes requested' },
  approved: { es: 'Aprobada', en: 'Approved' },
  in_production: { es: 'En producción', en: 'In production' },
};

const INPUT_CLASS_BASE =
  'w-full min-h-[44px] rounded-xl border px-3.5 py-2.5 text-base text-slate-900 bg-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2B7A55]/30 focus:border-[#2B7A55] transition-colors';

function getInputClassName(hasError: boolean): string {
  return `${INPUT_CLASS_BASE} ${
    hasError ? 'border-red-500 bg-red-50/40' : 'border-slate-300'
  }`;
}

export const IntakeFormPage: React.FC = () => {
  const [isEn, setIsEn] = useState<boolean>(
    () => typeof document !== 'undefined' && document.documentElement.lang === 'en'
  );
  const [step, setStep] = useState<IntakeWizardStep>(1);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (document.documentElement.lang === 'en') {
      setIsEn(true);
    }
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<{ lang?: 'es' | 'en' }>).detail;
      if (detail?.lang) {
        setIsEn(detail.lang === 'en');
      }
    };
    window.addEventListener('portal-lang-change', handler);
    return () => window.removeEventListener('portal-lang-change', handler);
  }, []);
  const [formState, setFormState] = useState<IntakeFormState>(() =>
    createEmptyIntakeState()
  );
  const [clientSubmissionId, setClientSubmissionId] = useState<string>(() =>
    generateClientSubmissionId()
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const isSubmittingRef = useRef<boolean>(false);
  const [submissionResult, setSubmissionResult] =
    useState<CreateProjectResponse | null>(null);

  const currentStepMeta = STEP_META[step - 1];

  const updateContactField = (
    field: 'name' | 'email' | 'whatsapp',
    value: string
  ) => {
    setFormState((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    if (formError) setFormError(null);
  };

  const updateAnswerField = (key: keyof IntakeAnswers, value: string) => {
    setFormState((prev) => ({
      ...prev,
      answers: {
        ...prev.answers,
        [key]: value,
      },
    }));
    const errorKey = `answers.${key}`;
    if (fieldErrors[errorKey]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[errorKey];
        return next;
      });
    }
    if (formError) setFormError(null);
  };

  const applyPorDefinir = (key: keyof IntakeAnswers) => {
    updateAnswerField(key, POR_DEFINIR_VALUE);
  };

  const handleNextStep = (event?: React.MouseEvent<HTMLButtonElement>) => {
    event?.preventDefault();
    const stepErrors = validateIntakeStep(step, formState);
    if (Object.keys(stepErrors).length > 0) {
      setFieldErrors((prev) => ({ ...prev, ...stepErrors }));
      setFormError(
        isEn
          ? 'Please review the highlighted fields in this step before continuing.'
          : 'Revisa los campos marcados en este paso antes de continuar.'
      );
      return;
    }
    setFormError(null);
    if (step < 4) {
      setStep((prev) => (prev + 1) as IntakeWizardStep);
    }
  };

  const handlePreviousStep = () => {
    setFormError(null);
    if (step > 1) {
      setStep((prev) => (prev - 1) as IntakeWizardStep);
    }
  };

  const submitIntake = async () => {
    if (isSubmittingRef.current || isSubmitting) return;

    const fullValidation = validateIntakeForm(formState);
    if (!fullValidation.valid) {
      setFieldErrors(fullValidation.fieldErrors);
      setFormError(fullValidation.error);
      setStep(getFirstErrorStep(fullValidation.fieldErrors));
      return;
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    setFormError(null);
    setFieldErrors({});

    try {
      const payload = buildIntakePayload(formState, clientSubmissionId);
      const response = await fetch('/api/projects', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = (await response.json().catch(() => null)) as
        | CreateProjectResponse
        | ApiErrorResponse
        | null;

      if (!response.ok) {
        const errorData = data as ApiErrorResponse | null;
        if (response.status === 400 && errorData?.fieldErrors) {
          setFieldErrors(errorData.fieldErrors);
          setFormError(
            errorData.error ||
              'Por favor revisa los campos marcados e inténtalo nuevamente.'
          );
          setStep(getFirstErrorStep(errorData.fieldErrors));
          return;
        }
        setFormError(
          errorData?.error ||
            'No pudimos registrar tu cuestionario en este momento. Intenta de nuevo.'
        );
        return;
      }

      if (!data || !('project' in data)) {
        setFormError(
          'El servidor devolvió una respuesta inesperada. Por favor intenta de nuevo.'
        );
        return;
      }

      setSubmissionResult(data);
    } catch {
      setFormError(
        'Ocurrió un error de conexión al enviar el cuestionario. Verifica tu internet e intenta nuevamente.'
      );
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleFormSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (step < 4) {
      handleNextStep();
      return;
    }
    void submitIntake();
  };

  const handleStartNewForm = () => {
    setFormState(createEmptyIntakeState());
    setClientSubmissionId(generateClientSubmissionId());
    setFieldErrors({});
    setFormError(null);
    setSubmissionResult(null);
    setStep(1);
  };

  const renderPorDefinirButton = (
    key: keyof IntakeAnswers,
    label = isEn ? 'Use "TBD"' : 'Usar "por definir"'
  ) => (
    <button
      type="button"
      onClick={() => applyPorDefinir(key)}
      disabled={isSubmitting}
      className="inline-flex items-center min-h-[44px] px-3 py-1.5 rounded-lg text-xs font-semibold text-[#102C46] bg-slate-100 hover:bg-[#F1F9EC] hover:text-[#215D41] border border-slate-200 transition-colors"
    >
      {label}
    </button>
  );

  const renderFieldError = (key: string) => {
    const message = fieldErrors[key];
    if (!message) return null;
    return (
      <p
        id={`error-${key.replace(/\./g, '-')}`}
        role="alert"
        className="mt-1.5 text-xs font-semibold text-red-700 flex items-center gap-1"
      >
        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
        <span>{message}</span>
      </p>
    );
  };

  if (submissionResult) {
    const { project, deduplicated } = submissionResult;
    const statusLabel = STATUS_LABELS[project.status]?.[isEn ? 'en' : 'es'] ?? project.status;

    return (
      <PortalLayout
        activeRoute="formulario"
        badge={isEn ? 'Questionnaire submitted' : 'Cuestionario registrado'}
        title={isEn ? 'Your request has been registered' : 'Tu solicitud quedó registrada'}
        subtitle={
          isEn
            ? 'Thank you for sharing your brand details and priority offer.'
            : 'Gracias por compartir la información de tu marca y tu oferta prioritaria.'
        }
      >
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8 space-y-6">
          <div className="flex items-start gap-3.5 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950">
            <CheckCircle2 className="w-6 h-6 text-[#2B7A55] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="text-base sm:text-lg font-extrabold text-[#102C46]">
                {deduplicated
                  ? isEn
                    ? 'Active request located without duplicates'
                    : 'Solicitud activa localizada sin duplicados'
                  : isEn
                    ? 'Questionnaire submitted successfully'
                    : 'Cuestionario enviado correctamente'}
              </h2>
              <p className="text-sm text-emerald-900 leading-relaxed">
                {deduplicated
                  ? isEn
                    ? 'An active request with these same project or session details already existed. We kept your original record without creating duplicates.'
                    : 'Ya existía una solicitud activa con estos mismos datos de proyecto o sesión. Conservamos tu registro original sin crear duplicados.'
                  : isEn
                    ? 'We received your answers and generated your initial record to prepare your proposal.'
                    : 'Recibimos tus respuestas correctamente y generamos tu ficha inicial para preparar la propuesta.'}
              </p>
            </div>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#F8FAFC] border border-slate-200 rounded-xl p-4 sm:p-5">
            <div>
              <dt className="text-xs font-bold uppercase tracking-wider text-slate-500">
                {isEn ? 'Request code' : 'Código de solicitud'}
              </dt>
              <dd className="mt-1 text-lg font-extrabold text-[#102C46]">
                {project.requestCode}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-bold uppercase tracking-wider text-slate-500">
                {isEn ? 'Current status' : 'Estado actual'}
              </dt>
              <dd className="mt-1 inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-[#F1F9EC] text-[#215D41] border border-[#2B7A55]/25">
                {statusLabel} ({project.status})
              </dd>
            </div>
            <div>
              <dt className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Marca / nombre profesional
              </dt>
              <dd className="mt-1 text-sm font-semibold text-slate-800">
                {project.marca}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Oferta prioritaria
              </dt>
              <dd className="mt-1 text-sm font-semibold text-slate-800">
                {project.ofertaPrioritaria}
              </dd>
            </div>
          </dl>

          <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-2">
            <h3 className="text-sm font-extrabold text-[#102C46]">
              ¿Qué sigue ahora?
            </h3>
            <p className="text-sm text-slate-700 leading-relaxed">
              Perquin revisará tus respuestas y preparará la{' '}
              <strong>propuesta v1</strong> con el enfoque, esquema de miniweb,
              plan de reels, alcance, costos y calendario. Recibirás un enlace
              privado para revisarla y solicitar ajustes antes de aprobar o
              comenzar la producción.
            </p>
            <p className="text-xs text-slate-500">
              Si tienes fotos o enlaces adicionales, puedes enviarlos aparte
              citando tu código <strong>{project.requestCode}</strong>.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2 border-t border-slate-200">
            <a
              href="/privacidad"
              className="inline-flex items-center justify-center min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-[#102C46] hover:bg-slate-50 transition-colors"
            >
              Ver política de privacidad del portal
            </a>
            <button
              type="button"
              onClick={handleStartNewForm}
              className="inline-flex items-center justify-center min-h-[44px] px-4 py-2.5 rounded-xl bg-[#102C46] hover:bg-[#1C4368] text-white text-sm font-semibold transition-colors"
            >
              Enviar otra solicitud
            </button>
          </div>
        </div>
      </PortalLayout>
    );
  }

  return (
    <PortalLayout
      activeRoute="formulario"
      badge={
        isEn
          ? 'Real Estate Pilot · Initial Questionnaire'
          : 'Piloto inmobiliario · Cuestionario inicial'
      }
      title={
        isEn
          ? 'Questionnaire for your web & content proposal'
          : 'Cuestionario para tu propuesta web y de contenido'
      }
      subtitle={
        isEn
          ? 'Complete these 4 steps so we understand your brand, the buyers you want to reach, and the offer you want to highlight first.'
          : 'Completa estos 4 pasos para conocer tu marca, los compradores que quieres atraer y la oferta que deseas destacar primero.'
      }
    >
      <div className="space-y-6">
        {/* Progress Header */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <span className="text-sm font-extrabold text-[#102C46]">
              {isEn ? `Step ${step} of 4` : `Paso ${step} de 4`}
            </span>
            <span className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#2B7A55]" />
              <span>{isEn ? 'Takes approx. 15–20 minutes' : 'Toma aprox. 15–20 minutos'}</span>
            </span>
          </div>

          <div
            className="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden"
            role="progressbar"
            aria-valuenow={step}
            aria-valuemin={1}
            aria-valuemax={4}
            aria-label={isEn ? `Step ${step} of 4` : `Paso ${step} de 4`}
          >
            <div
              className="bg-[#2B7A55] h-full transition-all duration-300"
              style={{ width: `${(step / 4) * 100}%` }}
            />
          </div>

          <div className="grid grid-cols-4 gap-2">
            {STEP_META.map((item) => {
              const isCurrent = item.step === step;
              const isCompleted = item.step < step;
              return (
                <div
                  key={item.step}
                  className={`rounded-lg px-2 sm:px-2.5 py-2 text-center border text-xs font-bold transition-colors ${
                    isCurrent
                      ? 'bg-[#102C46] text-white border-[#102C46]'
                      : isCompleted
                        ? 'bg-[#F1F9EC] text-[#215D41] border-[#2B7A55]/30'
                        : 'bg-slate-50 text-slate-500 border-slate-200'
                  }`}
                >
                  <span className="block text-[11px] opacity-80">
                    {isEn ? `Step ${item.step}` : `Paso ${item.step}`}
                  </span>
                  <span className="block truncate">
                    {isEn ? item.shortTitleEn : item.shortTitle}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Main Form Card */}
        <form
          onSubmit={handleFormSubmit}
          noValidate
          className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 sm:p-8 space-y-6"
        >
          <div className="space-y-1 border-b border-slate-200 pb-4">
            <h2 className="text-lg sm:text-xl font-extrabold text-[#102C46]">
              {isEn ? currentStepMeta.titleEn : currentStepMeta.title}
            </h2>
            <p className="text-sm text-slate-600">
              {isEn ? currentStepMeta.descriptionEn : currentStepMeta.description}
            </p>
          </div>

          {formError && (
            <div
              role="alert"
              className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-900 text-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
              {step === 4 && (
                <button
                  type="button"
                  onClick={() => void submitIntake()}
                  disabled={isSubmitting}
                  className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-lg bg-red-700 hover:bg-red-800 text-white text-xs font-bold shrink-0 disabled:opacity-60"
                >
                  {isEn ? 'Retry submission' : 'Reintentar envío'}
                </button>
              )}
            </div>
          )}

          {step === 1 && (
            <div className="space-y-5">
              {/* Guide §2 Banner */}
              <div className="p-4 rounded-xl bg-[#F1F9EC] border border-[#2B7A55]/30 text-slate-800 text-xs sm:text-sm space-y-1.5">
                <p className="font-bold text-[#102C46] flex items-center gap-1.5">
                  <Info className="w-4 h-4 text-[#2B7A55] shrink-0" />
                  <span>{isEn ? 'How this questionnaire works' : 'Cómo funciona este cuestionario'}</span>
                </p>
                <p className="leading-relaxed">
                  {isEn ? (
                    <>
                      It takes about <strong>15–20 minutes</strong>. With these answers we will prepare an initial proposal with your mini-site, reels, scope, and timeline. If you do not have an item yet, write{' '}
                      <strong className="text-[#215D41]">"por definir"</strong>.
                    </>
                  ) : (
                    <>
                      Te tomará unos <strong>15–20 minutos</strong>. Con estas
                      respuestas prepararemos una propuesta inicial con la idea de la
                      miniweb, los reels, el alcance y el calendario. Si algún dato
                      no lo tienes todavía, escribe{' '}
                      <strong className="text-[#215D41]">"por definir"</strong>.
                    </>
                  )}
                </p>
              </div>

              {/* Guide §7 Security Notice */}
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs sm:text-sm flex items-start gap-2.5">
                <Lock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  {isEn ? (
                    <>
                      <strong>Security notice:</strong> We never ask for passwords,
                      verification codes, government IDs, or bank details. If we
                      work together later, we prefer collaborator permissions
                      instead of shared passwords.
                    </>
                  ) : (
                    <>
                      <strong>Aviso de seguridad:</strong> No pedimos contraseñas,
                      códigos de verificación, documentos de identidad ni datos
                      bancarios. Si más adelante trabajamos juntos, preferimos
                      permisos de colaborador en lugar de contraseñas compartidas.
                    </>
                  )}
                </p>
              </div>

              <div>
                <label
                  htmlFor="intake-name"
                  className="block text-sm font-bold text-[#102C46] mb-1.5"
                >
                  {isEn ? 'Full name' : 'Nombre completo'} <span className="text-red-600">*</span>
                </label>
                <input
                  id="intake-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  maxLength={120}
                  value={formState.name}
                  onChange={(e) => updateContactField('name', e.target.value)}
                  placeholder={isEn ? 'e.g., Camila Duarte' : 'Ej.: Camila Duarte'}
                  aria-invalid={Boolean(fieldErrors.name)}
                  aria-describedby={
                    fieldErrors.name ? 'error-name' : undefined
                  }
                  className={getInputClassName(Boolean(fieldErrors.name))}
                />
                {renderFieldError('name')}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label
                    htmlFor="intake-email"
                    className="block text-sm font-bold text-[#102C46] mb-1.5"
                  >
                    {isEn ? 'Email address' : 'Correo electrónico'} <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="intake-email"
                    name="email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    maxLength={254}
                    value={formState.email}
                    onChange={(e) => updateContactField('email', e.target.value)}
                    placeholder={isEn ? 'you@email.com' : 'tu@correo.com'}
                    aria-invalid={Boolean(fieldErrors.email)}
                    aria-describedby={
                      fieldErrors.email ? 'error-email' : undefined
                    }
                    className={getInputClassName(Boolean(fieldErrors.email))}
                  />
                  {renderFieldError('email')}
                </div>

                <div>
                  <label
                    htmlFor="intake-whatsapp"
                    className="block text-sm font-bold text-[#102C46] mb-1.5"
                  >
                    WhatsApp <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="intake-whatsapp"
                    name="whatsapp"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    maxLength={40}
                    value={formState.whatsapp}
                    onChange={(e) =>
                      updateContactField('whatsapp', e.target.value)
                    }
                    placeholder="Ej.: +1 809 555 0199"
                    aria-invalid={Boolean(fieldErrors.whatsapp)}
                    aria-describedby={
                      fieldErrors.whatsapp ? 'error-whatsapp' : undefined
                    }
                    className={getInputClassName(Boolean(fieldErrors.whatsapp))}
                  />
                  {renderFieldError('whatsapp')}
                </div>
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <label
                    htmlFor="intake-marca"
                    className="block text-sm font-bold text-[#102C46]"
                  >
                    Marca o nombre profesional{' '}
                    <span className="text-red-600">*</span>
                  </label>
                  {renderPorDefinirButton('marca')}
                </div>
                <input
                  id="intake-marca"
                  name="answers.marca"
                  type="text"
                  maxLength={MAX_INTAKE_ANSWER_LENGTH}
                  value={formState.answers.marca}
                  onChange={(e) => updateAnswerField('marca', e.target.value)}
                  placeholder='Ej.: Duarte Living SD (o "por definir")'
                  aria-invalid={Boolean(fieldErrors['answers.marca'])}
                  aria-describedby={
                    fieldErrors['answers.marca']
                      ? 'error-answers-marca'
                      : undefined
                  }
                  className={getInputClassName(
                    Boolean(fieldErrors['answers.marca'])
                  )}
                />
                <p className="mt-1 text-xs text-slate-500">
                  Nombre comercial, firma personal o marca con la que te conocen
                  tus clientes.
                </p>
                {renderFieldError('answers.marca')}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <label
                    htmlFor="intake-ofertaPrioritaria"
                    className="block text-sm font-bold text-[#102C46]"
                  >
                    Oferta prioritaria <span className="text-red-600">*</span>
                  </label>
                  {renderPorDefinirButton('ofertaPrioritaria')}
                </div>
                <textarea
                  id="intake-ofertaPrioritaria"
                  name="answers.ofertaPrioritaria"
                  rows={3}
                  maxLength={MAX_INTAKE_ANSWER_LENGTH}
                  value={formState.answers.ofertaPrioritaria}
                  onChange={(e) =>
                    updateAnswerField('ofertaPrioritaria', e.target.value)
                  }
                  placeholder="Ej.: Apartamentos verificados en Piantini y Naco desde USD 185,000, o asesoría personalizada para compradores."
                  aria-invalid={Boolean(
                    fieldErrors['answers.ofertaPrioritaria']
                  )}
                  aria-describedby={
                    fieldErrors['answers.ofertaPrioritaria']
                      ? 'error-answers-ofertaPrioritaria'
                      : undefined
                  }
                  className={getInputClassName(
                    Boolean(fieldErrors['answers.ofertaPrioritaria'])
                  )}
                />
                <p className="mt-1 text-xs text-slate-500">
                  Indica una propiedad verificada o tu servicio principal. Si aún
                  no tienes inventario autorizado para publicar, podemos partir de
                  una página de presentación y asesoría.
                </p>
                {renderFieldError('answers.ofertaPrioritaria')}
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <label
                    htmlFor="intake-publico"
                    className="block text-sm font-bold text-[#102C46]"
                  >
                    Comprador ideal / público prioritario{' '}
                    <span className="text-red-600">*</span>
                  </label>
                  {renderPorDefinirButton('publico')}
                </div>
                <textarea
                  id="intake-publico"
                  name="answers.publico"
                  rows={2}
                  maxLength={MAX_INTAKE_ANSWER_LENGTH}
                  value={formState.answers.publico}
                  onChange={(e) => updateAnswerField('publico', e.target.value)}
                  placeholder="Ej.: Familias jóvenes que buscan primera vivienda o dominicanos en el exterior interesados en invertir."
                  aria-invalid={Boolean(fieldErrors['answers.publico'])}
                  aria-describedby={
                    fieldErrors['answers.publico']
                      ? 'error-answers-publico'
                      : undefined
                  }
                  className={getInputClassName(
                    Boolean(fieldErrors['answers.publico'])
                  )}
                />
                {renderFieldError('answers.publico')}
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <label
                    htmlFor="intake-zona"
                    className="block text-sm font-bold text-[#102C46]"
                  >
                    Zonas prioritarias <span className="text-red-600">*</span>
                  </label>
                  {renderPorDefinirButton('zona')}
                </div>
                <input
                  id="intake-zona"
                  name="answers.zona"
                  type="text"
                  maxLength={MAX_INTAKE_ANSWER_LENGTH}
                  value={formState.answers.zona}
                  onChange={(e) => updateAnswerField('zona', e.target.value)}
                  placeholder="Ej.: Piantini, Naco, Evaristo Morales o Santo Domingo Este"
                  aria-invalid={Boolean(fieldErrors['answers.zona'])}
                  aria-describedby={
                    fieldErrors['answers.zona']
                      ? 'error-answers-zona'
                      : undefined
                  }
                  className={getInputClassName(
                    Boolean(fieldErrors['answers.zona'])
                  )}
                />
                {renderFieldError('answers.zona')}
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <label
                    htmlFor="intake-presupuestoComprador"
                    className="block text-sm font-bold text-[#102C46]"
                  >
                    Presupuesto estimado del comprador{' '}
                    <span className="text-red-600">*</span>
                  </label>
                  {renderPorDefinirButton('presupuestoComprador')}
                </div>
                <input
                  id="intake-presupuestoComprador"
                  name="answers.presupuestoComprador"
                  type="text"
                  maxLength={MAX_INTAKE_ANSWER_LENGTH}
                  value={formState.answers.presupuestoComprador}
                  onChange={(e) =>
                    updateAnswerField('presupuestoComprador', e.target.value)
                  }
                  placeholder='Ej.: USD 160,000 - USD 320,000 (o "por definir")'
                  aria-invalid={Boolean(
                    fieldErrors['answers.presupuestoComprador']
                  )}
                  aria-describedby={
                    fieldErrors['answers.presupuestoComprador']
                      ? 'error-answers-presupuestoComprador'
                      : undefined
                  }
                  className={getInputClassName(
                    Boolean(fieldErrors['answers.presupuestoComprador'])
                  )}
                />
                <p className="mt-1 text-xs text-slate-500">
                  Rango aproximado del comprador que quieres atraer en este
                  piloto.
                </p>
                {renderFieldError('answers.presupuestoComprador')}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <label
                    htmlFor="intake-pruebaConfianza"
                    className="block text-sm font-bold text-[#102C46]"
                  >
                    Pruebas de confianza y respaldo{' '}
                    <span className="text-red-600">*</span>
                  </label>
                  {renderPorDefinirButton('pruebaConfianza')}
                </div>
                <textarea
                  id="intake-pruebaConfianza"
                  name="answers.pruebaConfianza"
                  rows={3}
                  maxLength={MAX_INTAKE_ANSWER_LENGTH}
                  value={formState.answers.pruebaConfianza}
                  onChange={(e) =>
                    updateAnswerField('pruebaConfianza', e.target.value)
                  }
                  placeholder="Ej.: 5 años asesorando en Santo Domingo, certificaciones, testimonios autorizados o acompañamiento legal/hipotecario."
                  aria-invalid={Boolean(fieldErrors['answers.pruebaConfianza'])}
                  aria-describedby={
                    fieldErrors['answers.pruebaConfianza']
                      ? 'error-answers-pruebaConfianza'
                      : undefined
                  }
                  className={getInputClassName(
                    Boolean(fieldErrors['answers.pruebaConfianza'])
                  )}
                />
                <p className="mt-1 text-xs text-slate-500">
                  Solo datos verificables que podamos respaldar con autorización.
                </p>
                {renderFieldError('answers.pruebaConfianza')}
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <label
                    htmlFor="intake-tono"
                    className="block text-sm font-bold text-[#102C46]"
                  >
                    Tono y dirección visual{' '}
                    <span className="text-red-600">*</span>
                  </label>
                  {renderPorDefinirButton('tono')}
                </div>
                <textarea
                  id="intake-tono"
                  name="answers.tono"
                  rows={2}
                  maxLength={MAX_INTAKE_ANSWER_LENGTH}
                  value={formState.answers.tono}
                  onChange={(e) => updateAnswerField('tono', e.target.value)}
                  placeholder="Ej.: Cercano, profesional, claro y elegante, sin exageraciones."
                  aria-invalid={Boolean(fieldErrors['answers.tono'])}
                  aria-describedby={
                    fieldErrors['answers.tono']
                      ? 'error-answers-tono'
                      : undefined
                  }
                  className={getInputClassName(
                    Boolean(fieldErrors['answers.tono'])
                  )}
                />
                {renderFieldError('answers.tono')}
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <label
                    htmlFor="intake-materiales"
                    className="block text-sm font-bold text-[#102C46]"
                  >
                    Materiales disponibles (fotos, logo, enlaces){' '}
                    <span className="text-red-600">*</span>
                  </label>
                  {renderPorDefinirButton('materiales')}
                </div>

                {/* Guide §7 inline reminder beside materiales */}
                <div className="mb-2.5 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs flex items-start gap-2">
                  <Lock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">
                    Comparte solo enlaces o descripciones de fotos, logo o
                    testimonios autorizados.{' '}
                    <strong>
                      Nunca envíes contraseñas, códigos de verificación,
                      documentos de identidad ni datos bancarios.
                    </strong>
                  </p>
                </div>

                <textarea
                  id="intake-materiales"
                  name="answers.materiales"
                  rows={3}
                  maxLength={MAX_INTAKE_ANSWER_LENGTH}
                  value={formState.answers.materiales}
                  onChange={(e) =>
                    updateAnswerField('materiales', e.target.value)
                  }
                  placeholder='Ej.: Carpeta en Drive con logo y 8 fotos autorizadas, o "por definir" para enviarlos después.'
                  aria-invalid={Boolean(fieldErrors['answers.materiales'])}
                  aria-describedby={
                    fieldErrors['answers.materiales']
                      ? 'error-answers-materiales'
                      : undefined
                  }
                  className={getInputClassName(
                    Boolean(fieldErrors['answers.materiales'])
                  )}
                />
                {renderFieldError('answers.materiales')}
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-5">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <label
                    htmlFor="intake-accionPrincipal"
                    className="block text-sm font-bold text-[#102C46]"
                  >
                    Acción principal que quieres lograr{' '}
                    <span className="text-red-600">*</span>
                  </label>
                  {renderPorDefinirButton('accionPrincipal')}
                </div>
                <input
                  id="intake-accionPrincipal"
                  name="answers.accionPrincipal"
                  type="text"
                  maxLength={MAX_INTAKE_ANSWER_LENGTH}
                  value={formState.answers.accionPrincipal}
                  onChange={(e) =>
                    updateAnswerField('accionPrincipal', e.target.value)
                  }
                  placeholder="Ej.: Que escriban por WhatsApp para agendar llamada de calificación"
                  aria-invalid={Boolean(fieldErrors['answers.accionPrincipal'])}
                  aria-describedby={
                    fieldErrors['answers.accionPrincipal']
                      ? 'error-answers-accionPrincipal'
                      : undefined
                  }
                  className={getInputClassName(
                    Boolean(fieldErrors['answers.accionPrincipal'])
                  )}
                />
                {renderFieldError('answers.accionPrincipal')}
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <label
                    htmlFor="intake-atencionContactos"
                    className="block text-sm font-bold text-[#102C46]"
                  >
                    Atención de contactos y horarios{' '}
                    <span className="text-red-600">*</span>
                  </label>
                  {renderPorDefinirButton('atencionContactos')}
                </div>
                <input
                  id="intake-atencionContactos"
                  name="answers.atencionContactos"
                  type="text"
                  maxLength={MAX_INTAKE_ANSWER_LENGTH}
                  value={formState.answers.atencionContactos}
                  onChange={(e) =>
                    updateAnswerField('atencionContactos', e.target.value)
                  }
                  placeholder="Ej.: Yo misma respondo WhatsApp de lunes a sábado de 9:00 a. m. a 6:00 p. m."
                  aria-invalid={Boolean(
                    fieldErrors['answers.atencionContactos']
                  )}
                  aria-describedby={
                    fieldErrors['answers.atencionContactos']
                      ? 'error-answers-atencionContactos'
                      : undefined
                  }
                  className={getInputClassName(
                    Boolean(fieldErrors['answers.atencionContactos'])
                  )}
                />
                {renderFieldError('answers.atencionContactos')}
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <label
                    htmlFor="intake-presupuestoProyecto"
                    className="block text-sm font-bold text-[#102C46]"
                  >
                    Presupuesto de referencia para el piloto{' '}
                    <span className="text-red-600">*</span>
                  </label>
                  {renderPorDefinirButton('presupuestoProyecto')}
                </div>
                <input
                  id="intake-presupuestoProyecto"
                  name="answers.presupuestoProyecto"
                  type="text"
                  maxLength={MAX_INTAKE_ANSWER_LENGTH}
                  value={formState.answers.presupuestoProyecto}
                  onChange={(e) =>
                    updateAnswerField('presupuestoProyecto', e.target.value)
                  }
                  placeholder='Ej.: USD 300 - USD 500 o "por definir"'
                  aria-invalid={Boolean(
                    fieldErrors['answers.presupuestoProyecto']
                  )}
                  aria-describedby={
                    fieldErrors['answers.presupuestoProyecto']
                      ? 'error-answers-presupuestoProyecto'
                      : undefined
                  }
                  className={getInputClassName(
                    Boolean(fieldErrors['answers.presupuestoProyecto'])
                  )}
                />
                <p className="mt-1 text-xs text-slate-600">
                  Es únicamente una referencia orientativa para dimensionar el
                  piloto. La propuesta formal, sus costos y los gastos externos
                  se revisan y aprueban por separado antes de asumir cualquier
                  compromiso.
                </p>
                {renderFieldError('answers.presupuestoProyecto')}
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <label
                    htmlFor="intake-aprobador"
                    className="block text-sm font-bold text-[#102C46]"
                  >
                    Persona responsable de aprobar{' '}
                    <span className="text-red-600">*</span>
                  </label>
                  {renderPorDefinirButton('aprobador')}
                </div>
                <input
                  id="intake-aprobador"
                  name="answers.aprobador"
                  type="text"
                  maxLength={MAX_INTAKE_ANSWER_LENGTH}
                  value={formState.answers.aprobador}
                  onChange={(e) =>
                    updateAnswerField('aprobador', e.target.value)
                  }
                  placeholder="Ej.: Camila Duarte (titular de la marca)"
                  aria-invalid={Boolean(fieldErrors['answers.aprobador'])}
                  aria-describedby={
                    fieldErrors['answers.aprobador']
                      ? 'error-answers-aprobador'
                      : undefined
                  }
                  className={getInputClassName(
                    Boolean(fieldErrors['answers.aprobador'])
                  )}
                />
                {renderFieldError('answers.aprobador')}
              </div>

              {/* Privacy notice before submit */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-700 flex items-start gap-2.5">
                <ShieldCheck className="w-5 h-5 text-[#2B7A55] shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  Al enviar este cuestionario, tus datos de contacto y las 12
                  respuestas se envían a <strong>Perquin — Web y Contenido</strong>{' '}
                  para elaborar tu propuesta y gestionar revisiones. Consulta los
                  detalles en nuestra{' '}
                  <a
                    href="/privacidad"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center min-h-[44px] py-1 font-bold text-[#102C46] underline hover:text-[#2B7A55]"
                  >
                    Política de privacidad
                  </a>
                  .
                </p>
              </div>
            </div>
          )}

          {/* Wizard Navigation Footer */}
          <div className="pt-4 border-t border-slate-200 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3">
            {step > 1 ? (
              <button
                type="button"
                onClick={handlePreviousStep}
                disabled={isSubmitting}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-bold transition-colors disabled:opacity-60"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>{isEn ? 'Previous' : 'Anterior'}</span>
              </button>
            ) : (
              <div className="text-xs text-slate-500">
                {isEn ? (
                  <>
                    Fields marked with <span className="text-red-600">*</span> are required.
                  </>
                ) : (
                  <>
                    Campos marcados con <span className="text-red-600">*</span> son obligatorios.
                  </>
                )}
              </div>
            )}

            {step < 4 ? (
              <button
                key="wizard-next-button"
                type="button"
                onClick={handleNextStep}
                disabled={isSubmitting}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-xl bg-[#102C46] hover:bg-[#1C4368] text-white text-sm font-bold shadow-sm transition-colors disabled:opacity-60"
              >
                <span>{isEn ? 'Next' : 'Siguiente'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                key="wizard-submit-button"
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-xl bg-[#2B7A55] hover:bg-[#36986A] text-white text-sm font-bold shadow-sm transition-colors disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{isEn ? 'Submitting...' : 'Enviando cuestionario...'}</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>{isEn ? 'Submit questionnaire' : 'Enviar cuestionario'}</span>
                  </>
                )}
              </button>
            )}
          </div>
        </form>
      </div>
    </PortalLayout>
  );
};

export default IntakeFormPage;
