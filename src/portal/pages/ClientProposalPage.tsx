import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  FileDown,
  Lock,
  MessageSquarePlus,
  Sparkles,
} from 'lucide-react';
import { PortalLayout } from '../components/PortalLayout';
import { ProposalPreview } from '../components/ProposalPreview';
import type {
  ApiErrorResponse,
  FeedbackDecision,
  PublicProposalResponse,
  SubmitFeedbackResponse,
} from '../types';
import {
  FEEDBACK_DECISION_LABELS,
  PROJECT_STATUS_LABELS,
  buildSection6ApprovalTemplate,
  formatBytesLabel,
  formatPortalDate,
} from '../utils/proposalSchema';

export interface ClientProposalPageProps {
  token: string;
}

async function fetchProposalFromApi(rawToken: string): Promise<
  | { ok: true; data: PublicProposalResponse }
  | { ok: false; error: string }
> {
  try {
    const res = await fetch(
      `/api/proposals/${encodeURIComponent(rawToken.trim())}`,
      {
        method: 'GET',
      }
    );

    const body = (await res.json().catch(() => null)) as
      | PublicProposalResponse
      | ApiErrorResponse
      | null;

    if (!res.ok || !body || !('proposal' in body)) {
      return {
        ok: false,
        error:
          body && 'error' in body
            ? body.error
            : 'Propuesta no encontrada. Verifica que el enlace esté completo o solicita la versión vigente.',
      };
    }

    return { ok: true, data: body };
  } catch {
    return {
      ok: false,
      error: 'No pudimos cargar la propuesta en este momento.',
    };
  }
}

export const ClientProposalPage: React.FC<ClientProposalPageProps> = ({
  token,
}) => {
  const [prevToken, setPrevToken] = useState<string>(token);
  const [loading, setLoading] = useState<boolean>(Boolean(token.trim()));
  const [loadError, setLoadError] = useState<string | null>(
    token.trim() ? null : 'El enlace de propuesta no es válido o está incompleto.'
  );
  const [data, setData] = useState<PublicProposalResponse | null>(null);

  const [approverName, setApproverName] = useState<string>('');
  const [comments, setComments] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);
  const [formNotice, setFormNotice] = useState<string | null>(null);
  const [submittingDecision, setSubmittingDecision] =
    useState<FeedbackDecision | null>(null);
  const isSubmittingRef = useRef<boolean>(false);

  if (token !== prevToken) {
    setPrevToken(token);
    setApproverName('');
    setComments('');
    setFormError(null);
    setFormNotice(null);
    setSubmittingDecision(null);
    setData(null);
    const hasToken = Boolean(token.trim());
    setLoading(hasToken);
    setLoadError(
      hasToken ? null : 'El enlace de propuesta no es válido o está incompleto.'
    );
  }

  const refreshProposal = useCallback(async () => {
    const trimmed = token.trim();
    if (!trimmed) {
      setLoading(false);
      setData(null);
      setLoadError('El enlace de propuesta no es válido o está incompleto.');
      return;
    }

    setLoading(true);
    const result = await fetchProposalFromApi(trimmed);
    if (result.ok) {
      setLoadError(null);
      setData(result.data);
      setApproverName((prev) => prev || result.data.projectSummary.name || '');
    } else {
      setData(null);
      setLoadError(result.error);
    }
    setLoading(false);
  }, [token]);

  useEffect(() => {
    isSubmittingRef.current = false;
    const trimmed = token.trim();
    if (!trimmed) return;

    let active = true;
    const run = async () => {
      const result = await fetchProposalFromApi(trimmed);
      if (!active) return;
      if (result.ok) {
        setLoadError(null);
        setData(result.data);
        setApproverName((prev) => prev || result.data.projectSummary.name || '');
      } else {
        setData(null);
        setLoadError(result.error);
      }
      setLoading(false);
    };

    void run();
    return () => {
      active = false;
    };
  }, [token]);

  const handleUseApprovalTemplate = () => {
    if (!data) return;
    setComments(
      buildSection6ApprovalTemplate(
        data.projectSummary.marca,
        data.proposal.version
      )
    );
    setFormError(null);
  };

  const handleSubmitDecision = async (decision: FeedbackDecision) => {
    if (!data || isSubmittingRef.current) return;
    setFormError(null);
    setFormNotice(null);

    const trimmedName = approverName.trim();
    if (trimmedName.length < 2) {
      setFormError('Ingresa el nombre completo de quien revisa o aprueba.');
      return;
    }

    const trimmedComments = comments.trim();
    if (decision === 'changes_requested' && trimmedComments.length === 0) {
      setFormError(
        'Describe los cambios concretos que deseas solicitar antes de enviar.'
      );
      return;
    }

    const effectiveComments =
      decision === 'approved' && trimmedComments.length === 0
        ? buildSection6ApprovalTemplate(
            data.projectSummary.marca,
            data.proposal.version
          )
        : trimmedComments;

    isSubmittingRef.current = true;
    setSubmittingDecision(decision);
    try {
      const res = await fetch(
        `/api/proposals/${encodeURIComponent(token.trim())}/feedback`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            decision,
            approverName: trimmedName,
            comments: effectiveComments,
          }),
        }
      );

      const body = (await res.json().catch(() => null)) as
        | SubmitFeedbackResponse
        | ApiErrorResponse
        | null;

      if (res.status === 409) {
        setFormError(
          body && 'error' in body
            ? body.error
            : 'Esta versión ya no permite registrar respuestas.'
        );
        await refreshProposal();
        return;
      }

      if (!res.ok || !body || !('feedback' in body)) {
        setFormError(
          body && 'error' in body
            ? body.error
            : 'No se pudo registrar tu respuesta.'
        );
        return;
      }

      setFormNotice(
        decision === 'approved'
          ? `Aprobación registrada para la versión v${data.proposal.version}.`
          : `Solicitud de cambios registrada para la versión v${data.proposal.version}.`
      );
      setComments('');
      await refreshProposal();
    } catch {
      setFormError('Error de conexión al enviar tu respuesta.');
    } finally {
      isSubmittingRef.current = false;
      setSubmittingDecision(null);
    }
  };

  if (loading) {
    return (
      <PortalLayout
        activeRoute="propuesta"
        badge="Revisión de propuesta"
        title="Cargando propuesta..."
        subtitle="Estamos preparando el detalle de tu propuesta y sus entregables."
      >
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-600">
          Cargando información de la propuesta...
        </div>
      </PortalLayout>
    );
  }

  if (loadError || !data) {
    return (
      <PortalLayout
        activeRoute="propuesta"
        badge="Enlace de propuesta"
        title="Propuesta no disponible"
        subtitle="No pudimos encontrar una propuesta asociada a este enlace."
      >
        <div
          role="alert"
          className="bg-white rounded-2xl border border-amber-200 shadow-sm p-6 sm:p-8 space-y-4"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-1.5">
              <h2 className="text-lg font-extrabold text-[#102C46]">
                Enlace no encontrado o inválido
              </h2>
              <p className="text-sm text-slate-700">
                {loadError ||
                  'El enlace puede estar incompleto o corresponder a una solicitud inexistente.'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-3 pt-2">
            <a
              href="/formulario"
              className="min-h-[44px] inline-flex items-center px-4 py-2 rounded-xl bg-[#102C46] text-white text-sm font-bold hover:bg-[#1C4368]"
            >
              Ir al cuestionario
            </a>
            <a
              href="/"
              className="min-h-[44px] inline-flex items-center px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm font-bold text-[#102C46] hover:bg-slate-50"
            >
              Volver al inicio
            </a>
          </div>
        </div>
      </PortalLayout>
    );
  }

  const {
    projectSummary,
    proposal,
    isCurrentVersion,
    currentVersion,
    feedback,
    hasPdf,
    pdfUrl,
  } = data;

  const isInProduction = projectSummary.status === 'in_production';
  const canSubmitFeedback = isCurrentVersion && !isInProduction;

  return (
    <PortalLayout
      activeRoute="propuesta"
      badge={`Propuesta v${proposal.version} · ${projectSummary.requestCode}`}
      title={`${projectSummary.marca} — Propuesta v${proposal.version}`}
      subtitle="Revisa el enfoque, esquema de miniweb, plan de reels, costos y condiciones antes de aprobar."
    >
      <div className="space-y-6">
        {/* Resumen superior y descarga de PDF */}
        <section className="no-print bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-extrabold bg-[#102C46] text-[#C7E7A4]">
                Versión {proposal.version} (v{proposal.version})
              </span>
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-[#F1F9EC] text-[#2B7A55] border border-[#C7E7A4]">
                {PROJECT_STATUS_LABELS[projectSummary.status]}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600">
              Solicitud {projectSummary.requestCode} · Emitida el{' '}
              {formatPortalDate(proposal.createdAt)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {hasPdf && pdfUrl ? (
              <a
                href={pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2B7A55] text-white text-sm font-bold hover:bg-[#226244] transition-colors"
              >
                <FileDown className="w-4 h-4" />
                <span>
                  Ver / Descargar PDF ({formatBytesLabel(proposal.pdfSizeBytes)}
                  )
                </span>
              </a>
            ) : (
              <span className="text-xs font-medium text-slate-500 bg-slate-100 border border-slate-200 rounded-xl px-3.5 py-2.5">
                PDF revisado aún pendiente de adjuntar
              </span>
            )}
          </div>
        </section>

        {/* Banner de versión obsoleta o proyecto en producción */}
        {!isCurrentVersion && (
          <div
            role="alert"
            className="no-print rounded-2xl border-2 border-amber-300 bg-amber-50 p-5 flex items-start gap-3 text-amber-950"
          >
            <AlertTriangle className="w-6 h-6 text-amber-700 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="text-base font-extrabold">
                Esta versión (v{proposal.version}) ya no es la versión vigente
              </h2>
              <p className="text-sm leading-relaxed">
                Ya existe una nueva versión (<strong>v{currentVersion}</strong>).
                Este enlace permanece disponible en modo de solo lectura y no
                permite aprobar ni solicitar cambios. Solicita el enlace de v
                {currentVersion} para continuar.
              </p>
            </div>
          </div>
        )}

        {isCurrentVersion && isInProduction && (
          <div
            role="status"
            className="no-print rounded-2xl border border-[#102C46]/20 bg-[#102C46] text-white p-5 flex items-start gap-3"
          >
            <Lock className="w-6 h-6 text-[#C7E7A4] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="text-base font-extrabold">
                Proyecto en producción
              </h2>
              <p className="text-sm text-slate-200 leading-relaxed">
                La propuesta v{proposal.version} ya fue aprobada y el proyecto
                se encuentra en producción. Los materiales finales se enviarán
                para aprobación de publicación antes de lanzar.
              </p>
            </div>
          </div>
        )}

        {/* Contenido completo de la propuesta */}
        <ProposalPreview
          content={proposal.content}
          projectMeta={{
            requestCode: projectSummary.requestCode,
            marca: projectSummary.marca,
            clientName: projectSummary.name,
            status: projectSummary.status,
            version: proposal.version,
            createdAt: proposal.createdAt,
          }}
        />

        {/* Formulario de aprobación / cambios (solo versión vigente y no en producción) */}
        {canSubmitFeedback && (
          <section className="no-print bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-5">
            <div className="space-y-1">
              <h2 className="text-lg font-extrabold text-[#102C46]">
                Tu decisión sobre la versión v{proposal.version}
              </h2>
              <p className="text-sm text-slate-600">
                Puedes solicitar ajustes consolidados o aprobar explícitamente
                esta versión para autorizar el inicio de producción.
              </p>
            </div>

            <div className="rounded-xl bg-[#F1F9EC] border border-[#C7E7A4] p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#2B7A55]">
                  Texto estándar de aprobación (Sección 6)
                </p>
                <button
                  type="button"
                  onClick={handleUseApprovalTemplate}
                  className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#2B7A55]/40 text-xs font-bold text-[#102C46] hover:bg-slate-50"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#2B7A55]" />
                  <span>Usar texto de aprobación</span>
                </button>
              </div>
              <p className="text-xs sm:text-sm text-[#102C46] italic leading-relaxed">
                “
                {buildSection6ApprovalTemplate(
                  projectSummary.marca,
                  proposal.version
                )}
                ”
              </p>
            </div>

            {formError && (
              <div
                role="alert"
                className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-900 flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            {formNotice && (
              <div
                role="status"
                className="rounded-xl bg-[#F1F9EC] border border-[#C7E7A4] px-4 py-3 text-sm text-[#102C46] flex items-start gap-2"
              >
                <CheckCircle2 className="w-4 h-4 text-[#2B7A55] shrink-0 mt-0.5" />
                <span>{formNotice}</span>
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label
                  htmlFor="client-approver-name"
                  className="block text-sm font-bold text-[#102C46] mb-1.5"
                >
                  Nombre de quien aprueba o revisa{' '}
                  <span className="text-red-600">*</span>
                </label>
                <input
                  id="client-approver-name"
                  type="text"
                  maxLength={120}
                  value={approverName}
                  onChange={(e) => setApproverName(e.target.value)}
                  placeholder="Ej.: Laura Méndez"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2B7A55]"
                />
              </div>

              <div>
                <label
                  htmlFor="client-feedback-comments"
                  className="block text-sm font-bold text-[#102C46] mb-1.5"
                >
                  Comentarios o cambios solicitados
                </label>
                <textarea
                  id="client-feedback-comments"
                  rows={4}
                  maxLength={4000}
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  placeholder="Indica qué deseas ajustar o confirma tu aprobación para iniciar producción..."
                  className="w-full rounded-xl border border-slate-300 bg-white p-3.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2B7A55]"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-end gap-3 pt-1">
                <button
                  type="button"
                  disabled={submittingDecision !== null}
                  onClick={() => void handleSubmitDecision('changes_requested')}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-amber-400 bg-amber-50 text-amber-950 text-sm font-bold hover:bg-amber-100 disabled:opacity-50 transition-colors"
                >
                  <MessageSquarePlus className="w-4 h-4 text-amber-700" />
                  <span>
                    {submittingDecision === 'changes_requested'
                      ? 'Enviando cambios...'
                      : 'Solicitar cambios'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={submittingDecision !== null}
                  onClick={() => void handleSubmitDecision('approved')}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#2B7A55] text-white text-sm font-bold hover:bg-[#226244] disabled:opacity-50 transition-colors"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {submittingDecision === 'approved'
                      ? 'Registrando aprobación...'
                      : 'Aprobar propuesta'}
                  </span>
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Historial de respuestas registradas */}
        <section className="no-print bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-3">
          <h2 className="text-base font-extrabold text-[#102C46]">
            Historial de revisiones de esta versión
          </h2>
          {feedback.length === 0 ? (
            <p className="text-sm text-slate-500">
              Aún no hay comentarios ni aprobaciones registradas para la versión
              v{proposal.version}.
            </p>
          ) : (
            <div className="space-y-3">
              {feedback.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-extrabold text-[#102C46]">
                      {item.approverName} · Versión v{item.version}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-bold ${
                        item.decision === 'approved'
                          ? 'bg-emerald-100 text-emerald-900'
                          : 'bg-amber-100 text-amber-900'
                      }`}
                    >
                      {FEEDBACK_DECISION_LABELS[item.decision]}
                    </span>
                  </div>
                  <p className="text-sm text-slate-700 whitespace-pre-line">
                    {item.comments}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Registrado el {formatPortalDate(item.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </PortalLayout>
  );
};

export default ClientProposalPage;
