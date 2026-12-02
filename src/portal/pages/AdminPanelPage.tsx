import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCopy,
  Download,
  ExternalLink,
  FileCheck2,
  FilePlus2,
  Lock,
  LogOut,
  Play,
  Printer,
  RefreshCw,
  Send,
  ShieldAlert,
  Sparkles,
  Upload,
} from 'lucide-react';
import { PortalLayout } from '../components/PortalLayout';
import { ProposalPreview } from '../components/ProposalPreview';
import type {
  AdminProjectDetailResponse,
  AdminProjectsListResponse,
  AdminSessionResponse,
  ApiErrorResponse,
  AttachProposalPdfResponse,
  CreateProposalResponse,
  ProjectStatus,
  ProjectSummary,
  StartProductionResponse,
} from '../types';
import {
  INTAKE_FIELD_LABELS,
  buildChatGptProposalPrompt,
} from '../utils/chatgptPrompt';
import {
  downloadProposalPdf,
  proposalPdfToBase64,
} from '../utils/proposalPdf';
import {
  FEEDBACK_DECISION_LABELS,
  PROJECT_STATUS_LABELS,
  formatBytesLabel,
  formatPortalDate,
  formatSampleProposalJson,
  parseAndValidateProposalJson,
  readPdfFileAsBase64,
} from '../utils/proposalSchema';

type AuthStatus =
  | 'unauthenticated'
  | 'authenticated'
  | 'unconfigured';

interface StagedPdfState {
  base64: string;
  filename: string;
  sizeBytes: number;
}

function getStatusBadgeClass(status: ProjectStatus): string {
  switch (status) {
    case 'approved':
      return 'bg-emerald-100 text-emerald-900 border-emerald-300';
    case 'in_production':
      return 'bg-[#102C46] text-[#C7E7A4] border-[#102C46]';
    case 'changes_requested':
      return 'bg-amber-100 text-amber-900 border-amber-300';
    case 'under_review':
      return 'bg-sky-100 text-sky-900 border-sky-300';
    case 'received':
    default:
      return 'bg-slate-100 text-slate-800 border-slate-300';
  }
}

export const AdminPanelPage: React.FC = () => {
  const [authStatus, setAuthStatus] = useState<AuthStatus>('unauthenticated');
  const [checkingSession, setCheckingSession] = useState<boolean>(true);
  const [unconfiguredError, setUnconfiguredError] = useState<string | null>(
    null
  );

  const [password, setPassword] = useState<string>('');
  const [loginLoading, setLoginLoading] = useState<boolean>(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [projectsLoading, setProjectsLoading] = useState<boolean>(false);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(
    null
  );
  const [detail, setDetail] = useState<AdminProjectDetailResponse | null>(null);
  const [detailLoading, setDetailLoading] = useState<boolean>(false);

  const [panelError, setPanelError] = useState<string | null>(null);
  const [panelNotice, setPanelNotice] = useState<string | null>(null);
  const [manualCopyState, setManualCopyState] = useState<{
    warning: string;
    text: string;
  } | null>(null);

  const [jsonText, setJsonText] = useState<string>('');
  const [stagedPdf, setStagedPdf] = useState<StagedPdfState | null>(null);
  const [stagedPdfError, setStagedPdfError] = useState<string | null>(null);
  const [publishingProposal, setPublishingProposal] = useState<boolean>(false);

  const [replacePdfStaged, setReplacePdfStaged] =
    useState<StagedPdfState | null>(null);
  const [replacePdfError, setReplacePdfError] = useState<string | null>(null);
  const [attachingPdf, setAttachingPdf] = useState<boolean>(false);
  const [startingProduction, setStartingProduction] = useState<boolean>(false);

  const stagedPdfInputRef = useRef<HTMLInputElement | null>(null);
  const replacePdfInputRef = useRef<HTMLInputElement | null>(null);
  const projectsRequestSeqRef = useRef<number>(0);
  const detailRequestSeqRef = useRef<number>(0);
  const loginSubmittingRef = useRef<boolean>(false);
  const publishingProposalRef = useRef<boolean>(false);
  const attachingPdfRef = useRef<boolean>(false);
  const startingProductionRef = useRef<boolean>(false);

  const clearPdfStagingState = useCallback(() => {
    setStagedPdf(null);
    setStagedPdfError(null);
    setReplacePdfStaged(null);
    setReplacePdfError(null);
    if (stagedPdfInputRef.current) {
      stagedPdfInputRef.current.value = '';
    }
    if (replacePdfInputRef.current) {
      replacePdfInputRef.current.value = '';
    }
  }, []);

  const jsonValidation = useMemo(
    () => parseAndValidateProposalJson(jsonText),
    [jsonText]
  );

  const handleSessionExpired = useCallback(() => {
    projectsRequestSeqRef.current += 1;
    detailRequestSeqRef.current += 1;
    setAuthStatus('unauthenticated');
    setProjects([]);
    setProjectsLoading(false);
    setSelectedProjectId(null);
    setDetail(null);
    setDetailLoading(false);
    setPanelNotice(null);
    setManualCopyState(null);
    clearPdfStagingState();
  }, [clearPdfStagingState]);

  const loadProjectDetail = useCallback(
    async (projectId: string) => {
      const requestSeq = ++detailRequestSeqRef.current;
      setDetailLoading(true);
      setPanelError(null);
      setStagedPdf(null);
      setStagedPdfError(null);
      setReplacePdfStaged(null);
      setReplacePdfError(null);
      if (stagedPdfInputRef.current) {
        stagedPdfInputRef.current.value = '';
      }
      if (replacePdfInputRef.current) {
        replacePdfInputRef.current.value = '';
      }
      try {
        const res = await fetch(
          `/api/admin/projects/${encodeURIComponent(projectId)}`,
          {
            method: 'GET',
            credentials: 'same-origin',
          }
        );

        if (requestSeq !== detailRequestSeqRef.current) {
          return;
        }

        if (res.status === 401) {
          handleSessionExpired();
          return;
        }
        if (res.status === 503) {
          const errData = (await res.json().catch(() => null)) as
            | ApiErrorResponse
            | null;
          if (requestSeq !== detailRequestSeqRef.current) {
            return;
          }
          setAuthStatus('unconfigured');
          setUnconfiguredError(
            errData?.error || 'El panel administrativo no está configurado.'
          );
          return;
        }

        const data = (await res.json()) as
          | AdminProjectDetailResponse
          | ApiErrorResponse;
        if (requestSeq !== detailRequestSeqRef.current) {
          return;
        }
        if (!res.ok || !('project' in data)) {
          setPanelError(
            'error' in data
              ? data.error
              : 'No se pudo cargar el detalle del proyecto.'
          );
          return;
        }

        setDetail(data);
        setSelectedProjectId(projectId);
        setStagedPdf(null);
        setStagedPdfError(null);
        setReplacePdfStaged(null);
        setReplacePdfError(null);
        if (stagedPdfInputRef.current) {
          stagedPdfInputRef.current.value = '';
        }
        if (replacePdfInputRef.current) {
          replacePdfInputRef.current.value = '';
        }

        if (data.proposals.length > 0) {
          setJsonText(JSON.stringify(data.proposals[0].content, null, 2));
        } else {
          setJsonText(formatSampleProposalJson(data.project));
        }
      } catch {
        if (requestSeq !== detailRequestSeqRef.current) {
          return;
        }
        setPanelError('Error de conexión al cargar la solicitud.');
      } finally {
        if (requestSeq === detailRequestSeqRef.current) {
          setDetailLoading(false);
        }
      }
    },
    [handleSessionExpired]
  );

  const loadProjects = useCallback(
    async (preferProjectId?: string | null) => {
      const requestSeq = ++projectsRequestSeqRef.current;
      setProjectsLoading(true);
      setPanelError(null);
      try {
        const res = await fetch('/api/admin/projects', {
          method: 'GET',
          credentials: 'same-origin',
        });

        if (requestSeq !== projectsRequestSeqRef.current) {
          return;
        }

        if (res.status === 401) {
          handleSessionExpired();
          return;
        }
        if (res.status === 503) {
          const errData = (await res.json().catch(() => null)) as
            | ApiErrorResponse
            | null;
          if (requestSeq !== projectsRequestSeqRef.current) {
            return;
          }
          setAuthStatus('unconfigured');
          setUnconfiguredError(
            errData?.error || 'El panel administrativo no está configurado.'
          );
          return;
        }

        const data = (await res.json()) as
          | AdminProjectsListResponse
          | ApiErrorResponse;
        if (requestSeq !== projectsRequestSeqRef.current) {
          return;
        }
        if (!res.ok || !('projects' in data)) {
          setPanelError(
            'error' in data
              ? data.error
              : 'No se pudo obtener la lista de solicitudes.'
          );
          return;
        }

        setProjects(data.projects);
        const targetId =
          preferProjectId &&
          data.projects.some((p) => p.id === preferProjectId)
            ? preferProjectId
            : (data.projects[0]?.id ?? null);

        if (targetId) {
          await loadProjectDetail(targetId);
        } else {
          detailRequestSeqRef.current += 1;
          setSelectedProjectId(null);
          setDetail(null);
          setDetailLoading(false);
          clearPdfStagingState();
        }
      } catch {
        if (requestSeq !== projectsRequestSeqRef.current) {
          return;
        }
        setPanelError('Error de conexión al cargar las solicitudes.');
      } finally {
        if (requestSeq === projectsRequestSeqRef.current) {
          setProjectsLoading(false);
        }
      }
    },
    [clearPdfStagingState, handleSessionExpired, loadProjectDetail]
  );

  useEffect(() => {
    let active = true;
    const checkSession = async () => {
      setCheckingSession(true);
      try {
        const res = await fetch('/api/admin/session', {
          method: 'GET',
          credentials: 'same-origin',
        });
        const data = (await res.json().catch(() => null)) as
          | AdminSessionResponse
          | null;

        if (!active) return;

        if (res.status === 503 || data?.configured === false) {
          setAuthStatus('unconfigured');
          setUnconfiguredError(
            data?.error ||
              'Faltan credenciales de administración configuradas en el servidor.'
          );
          return;
        }

        if (res.ok && data?.authenticated) {
          setAuthStatus('authenticated');
          await loadProjects(null);
        } else {
          setAuthStatus('unauthenticated');
        }
      } catch {
        if (active) {
          setAuthStatus('unauthenticated');
        }
      } finally {
        if (active) {
          setCheckingSession(false);
        }
      }
    };

    void checkSession();
    return () => {
      active = false;
    };
  }, [loadProjects]);

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (loginSubmittingRef.current) return;
    setLoginError(null);

    if (!password.trim()) {
      setLoginError('Ingresa la contraseña administrativa.');
      return;
    }

    loginSubmittingRef.current = true;
    setLoginLoading(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });

      const data = (await res.json().catch(() => null)) as
        | { authenticated?: boolean; error?: string }
        | null;

      if (res.status === 503) {
        setAuthStatus('unconfigured');
        setUnconfiguredError(
          data?.error || 'El acceso administrativo no está configurado.'
        );
        return;
      }

      if (!res.ok || !data?.authenticated) {
        setLoginError(data?.error || 'Contraseña inválida.');
        return;
      }

      setPassword('');
      setAuthStatus('authenticated');
      await loadProjects(null);
    } catch {
      setLoginError('No se pudo conectar con el servidor de autenticación.');
    } finally {
      loginSubmittingRef.current = false;
      setLoginLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/admin/logout', {
        method: 'POST',
        credentials: 'same-origin',
      });
    } catch {
      // Ignore network errors on logout
    }
    handleSessionExpired();
  };

  const copyTextWithNotice = async (text: string, successMessage: string) => {
    setPanelError(null);
    setManualCopyState(null);
    try {
      if (
        typeof navigator !== 'undefined' &&
        navigator.clipboard &&
        typeof navigator.clipboard.writeText === 'function'
      ) {
        await navigator.clipboard.writeText(text);
        setPanelNotice(successMessage);
        return;
      }
    } catch {
      // Clipboard fallback below
    }
    setPanelNotice(null);
    setManualCopyState({
      warning:
        'No se pudo copiar automáticamente al portapapeles. Copia el texto manualmente desde el recuadro inferior.',
      text,
    });
  };

  const handleCopyPrompt = async () => {
    if (!detail) return;
    const prompt = buildChatGptProposalPrompt(detail.project);
    await copyTextWithNotice(
      prompt,
      'Cuestionario + instrucción Sección 9 copiados al portapapeles.'
    );
  };

  const handleLoadSampleTemplate = () => {
    if (!detail) return;
    setJsonText(formatSampleProposalJson(detail.project));
    setPanelNotice('Plantilla de ejemplo cargada en el editor JSON.');
    setPanelError(null);
  };

  const handleLoadLatestProposal = () => {
    if (!detail || detail.proposals.length === 0) return;
    setJsonText(JSON.stringify(detail.proposals[0].content, null, 2));
    setPanelNotice(
      `Contenido de v${detail.proposals[0].version} cargado en el editor.`
    );
    setPanelError(null);
  };

  const handleDownloadGeneratedPdf = () => {
    if (!detail || !jsonValidation.valid) return;
    const nextVersion = detail.project.currentVersion + 1;
    const filename = downloadProposalPdf({
      content: jsonValidation.value,
      requestCode: detail.project.requestCode,
      marca: detail.project.marca,
      clientName: detail.project.name,
      version: nextVersion,
      status: detail.project.status,
      createdAt: new Date().toISOString(),
      statedProjectBudget: detail.project.answers.presupuestoProyecto,
    });
    setPanelNotice(`PDF generado y descargado (${filename}).`);
  };

  const handleGenerateAndStagePdf = () => {
    if (!detail || !jsonValidation.valid) return;
    setStagedPdfError(null);
    const nextVersion = detail.project.currentVersion + 1;
    const generated = proposalPdfToBase64({
      content: jsonValidation.value,
      requestCode: detail.project.requestCode,
      marca: detail.project.marca,
      clientName: detail.project.name,
      version: nextVersion,
      status: detail.project.status,
      createdAt: new Date().toISOString(),
      statedProjectBudget: detail.project.answers.presupuestoProyecto,
    });
    if (!generated.valid) {
      setStagedPdfError(generated.error);
      return;
    }
    setStagedPdf({
      base64: generated.base64,
      filename: generated.filename,
      sizeBytes: generated.sizeBytes,
    });
    setPanelNotice(
      `PDF generado y preparado para publicar (${generated.filename}, ${formatBytesLabel(generated.sizeBytes)}).`
    );
  };

  const handleStagedPdfFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    setStagedPdfError(null);
    const file = e.target.files?.[0];
    if (!file) {
      setStagedPdf(null);
      return;
    }
    const parsed = await readPdfFileAsBase64(file);
    if (!parsed.valid) {
      setStagedPdf(null);
      setStagedPdfError(parsed.error);
      return;
    }
    setStagedPdf({
      base64: parsed.base64,
      filename: parsed.filename,
      sizeBytes: parsed.sizeBytes,
    });
  };

  const handlePublishProposal = async () => {
    if (!detail || publishingProposalRef.current) return;
    setPanelError(null);
    setPanelNotice(null);

    if (!jsonValidation.valid) {
      setPanelError(jsonValidation.error);
      return;
    }

    publishingProposalRef.current = true;
    setPublishingProposal(true);
    try {
      const res = await fetch(
        `/api/admin/projects/${encodeURIComponent(detail.project.id)}/proposals`,
        {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            content: jsonValidation.value,
            ...(stagedPdf
              ? {
                  pdfBase64: stagedPdf.base64,
                  pdfFilename: stagedPdf.filename,
                }
              : {}),
          }),
        }
      );

      if (res.status === 401) {
        handleSessionExpired();
        return;
      }

      const data = (await res.json()) as
        | CreateProposalResponse
        | ApiErrorResponse;
      if (!res.ok || !('proposal' in data)) {
        setPanelError(
          'error' in data
            ? data.error
            : 'No se pudo publicar la versión de propuesta.'
        );
        return;
      }

      setStagedPdf(null);
      setStagedPdfError(null);
      setPanelNotice(
        `Propuesta v${data.proposal.version} publicada. Enlace cliente: /propuesta/${data.proposal.token}`
      );
      await loadProjects(detail.project.id);
    } catch {
      setPanelError('Error de conexión al publicar la propuesta.');
    } finally {
      publishingProposalRef.current = false;
      setPublishingProposal(false);
    }
  };

  const handleReplacePdfFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    setReplacePdfError(null);
    const file = e.target.files?.[0];
    if (!file) {
      setReplacePdfStaged(null);
      return;
    }
    const parsed = await readPdfFileAsBase64(file);
    if (!parsed.valid) {
      setReplacePdfStaged(null);
      setReplacePdfError(parsed.error);
      return;
    }
    setReplacePdfStaged({
      base64: parsed.base64,
      filename: parsed.filename,
      sizeBytes: parsed.sizeBytes,
    });
  };

  const handleAttachPdfToVersion = async (version: number) => {
    if (!detail || attachingPdfRef.current) return;
    setReplacePdfError(null);
    setPanelError(null);
    setPanelNotice(null);

    if (!replacePdfStaged) {
      setReplacePdfError(
        'Selecciona primero un archivo PDF válido (hasta 5 MB).'
      );
      return;
    }

    attachingPdfRef.current = true;
    setAttachingPdf(true);
    try {
      const res = await fetch(
        `/api/admin/projects/${encodeURIComponent(detail.project.id)}/proposals/${version}/pdf`,
        {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            pdfBase64: replacePdfStaged.base64,
            pdfFilename: replacePdfStaged.filename,
          }),
        }
      );

      if (res.status === 401) {
        handleSessionExpired();
        return;
      }

      const data = (await res.json()) as
        | AttachProposalPdfResponse
        | ApiErrorResponse;
      if (!res.ok || !('proposal' in data)) {
        const msg =
          'error' in data ? data.error : 'No se pudo adjuntar el archivo PDF.';
        setReplacePdfError(msg);
        setPanelError(msg);
        return;
      }

      setReplacePdfStaged(null);
      setPanelNotice(
        `PDF adjuntado correctamente a la versión v${version} (${data.proposal.pdfFilename}).`
      );
      await loadProjectDetail(detail.project.id);
    } catch {
      setReplacePdfError('Error de conexión al adjuntar el PDF.');
    } finally {
      attachingPdfRef.current = false;
      setAttachingPdf(false);
    }
  };

  const handleStartProduction = async () => {
    if (!detail || startingProductionRef.current) return;
    setPanelError(null);
    setPanelNotice(null);
    startingProductionRef.current = true;
    setStartingProduction(true);

    try {
      const res = await fetch(
        `/api/admin/projects/${encodeURIComponent(detail.project.id)}/start-production`,
        {
          method: 'POST',
          credentials: 'same-origin',
        }
      );

      if (res.status === 401) {
        handleSessionExpired();
        return;
      }

      const data = (await res.json()) as
        | StartProductionResponse
        | ApiErrorResponse;
      if (!res.ok || !('project' in data)) {
        setPanelError(
          'error' in data
            ? data.error
            : 'No se pudo iniciar producción todavía.'
        );
        return;
      }

      setPanelNotice(
        `Producción iniciada para ${data.project.requestCode} (estado: En producción).`
      );
      await loadProjects(detail.project.id);
    } catch {
      setPanelError('Error de conexión al intentar iniciar producción.');
    } finally {
      startingProductionRef.current = false;
      setStartingProduction(false);
    }
  };

  if (authStatus === 'unconfigured') {
    return (
      <PortalLayout
        activeRoute="panel"
        badge="Panel administrativo"
        title="Acceso administrativo no configurado"
        subtitle="El entorno requiere secretos administrativos configurados en el servidor para habilitar el acceso."
      >
        <div className="bg-white rounded-2xl border border-red-200 shadow-sm p-6 space-y-3">
          <div className="flex items-start gap-3 text-red-900">
            <ShieldAlert className="w-6 h-6 text-red-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="text-lg font-extrabold">
                Configuración de seguridad pendiente (503)
              </h2>
              <p className="text-sm text-red-800">
                {unconfiguredError ||
                  'Define ADMIN_PASSWORD y ADMIN_SESSION_SECRET en el entorno antes de usar /panel.'}
              </p>
            </div>
          </div>
        </div>
      </PortalLayout>
    );
  }

  if (authStatus !== 'authenticated') {
    return (
      <PortalLayout
        activeRoute="panel"
        badge="Acceso privado de Perquin"
        title="Panel de propuestas y seguimiento"
        subtitle="Inicia sesión con la clave administrativa para revisar cuestionarios, generar propuestas en JSON/PDF y gestionar aprobaciones."
      >
        <div className="max-w-md mx-auto bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#102C46] text-[#C7E7A4] flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-[#102C46]">
                Acceso administrativo
              </h2>
              <p className="text-xs text-slate-500">
                {checkingSession
                  ? 'Verificando sesión activa...'
                  : 'Sesión protegida mediante cookie HttpOnly.'}
              </p>
            </div>
          </div>

          {loginError && (
            <div
              role="alert"
              className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-900 flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label
                htmlFor="admin-password"
                className="block text-sm font-bold text-[#102C46] mb-1.5"
              >
                Contraseña de administrador
              </label>
              <input
                id="admin-password"
                name="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Ingresa la contraseña del panel"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2B7A55] focus:border-[#2B7A55]"
              />
            </div>

            <button
              type="submit"
              disabled={loginLoading}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#102C46] text-white font-bold text-sm hover:bg-[#1C4368] disabled:opacity-60 transition-colors"
            >
              <Lock className="w-4 h-4 text-[#C7E7A4]" />
              <span>{loginLoading ? 'Verificando...' : 'Iniciar sesión'}</span>
            </button>
          </form>
        </div>
      </PortalLayout>
    );
  }

  const isInProduction = detail?.project.status === 'in_production';
  const canStartProduction = detail?.project.status === 'approved';
  const latestVersion = detail?.proposals[0]?.version ?? 0;

  return (
    <PortalLayout
      activeRoute="panel"
      maxWidthClass="max-w-6xl"
      badge="Panel administrativo"
      title="Gestión de solicitudes y propuestas"
      subtitle="Convierte respuestas en propuestas v1/v2, valida el JSON, genera o adjunta el PDF revisado y habilita producción solo tras aprobación explícita."
    >
      <div className="space-y-6">
        {/* Barra superior de acciones de sesión */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-slate-200 px-4 py-3 shadow-sm">
          <div className="text-sm text-slate-700 font-medium">
            Solicitudes registradas:{' '}
            <strong className="text-[#102C46]">{projects.length}</strong>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void loadProjects(selectedProjectId)}
              disabled={projectsLoading}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-[#102C46] hover:bg-slate-50 disabled:opacity-60"
            >
              <RefreshCw
                className={`w-4 h-4 ${projectsLoading ? 'animate-spin' : ''}`}
              />
              <span>Actualizar lista</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 bg-slate-50 text-sm font-semibold text-slate-700 hover:bg-slate-100"
            >
              <LogOut className="w-4 h-4" />
              <span>Cerrar sesión</span>
            </button>
          </div>
        </div>

        {/* Mensajes de estado */}
        {panelError && (
          <div
            role="alert"
            className="no-print rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-900 flex items-start gap-2.5"
          >
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <span>{panelError}</span>
          </div>
        )}

        {panelNotice && (
          <div
            role="status"
            className="no-print rounded-xl bg-[#F1F9EC] border border-[#C7E7A4] px-4 py-3 text-sm text-[#102C46] flex items-start gap-2.5"
          >
            <CheckCircle2 className="w-5 h-5 text-[#2B7A55] shrink-0 mt-0.5" />
            <span>{panelNotice}</span>
          </div>
        )}

        {manualCopyState && (
          <div
            role="status"
            className="no-print rounded-xl bg-amber-50 border border-amber-300 px-4 py-3 text-sm text-amber-950 space-y-2.5"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <span className="font-semibold">{manualCopyState.warning}</span>
              </div>
              <button
                type="button"
                onClick={() => setManualCopyState(null)}
                className="min-h-[44px] px-3 py-1 rounded-lg border border-amber-300 bg-white text-xs font-bold text-amber-950 hover:bg-amber-100"
              >
                Cerrar
              </button>
            </div>
            <textarea
              readOnly
              rows={5}
              aria-label="Texto para copiar manualmente"
              value={manualCopyState.text}
              onFocus={(e) => e.currentTarget.select()}
              className="w-full rounded-xl border border-amber-300 bg-white p-3 font-mono text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Lista de proyectos */}
          <aside className="no-print lg:col-span-4 bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-3">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#102C46]">
              Solicitudes recibidas
            </h2>

            {projects.length === 0 ? (
              <p className="text-sm text-slate-500 py-4">
                Aún no hay cuestionarios enviados desde /formulario.
              </p>
            ) : (
              <div className="space-y-2.5">
                {projects.map((proj) => {
                  const isSelected = proj.id === selectedProjectId;
                  return (
                    <button
                      key={proj.id}
                      type="button"
                      onClick={() => void loadProjectDetail(proj.id)}
                      className={`w-full min-h-[44px] text-left rounded-xl border p-3.5 transition-colors space-y-1.5 ${
                        isSelected
                          ? 'border-[#2B7A55] bg-[#F1F9EC]/70 ring-1 ring-[#2B7A55]'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-[#102C46]">
                          {proj.requestCode}
                        </span>
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold border ${getStatusBadgeClass(proj.status)}`}
                        >
                          {PROJECT_STATUS_LABELS[proj.status]}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-[#102C46] truncate">
                        {proj.marca}
                      </p>
                      <p className="text-xs text-slate-600 truncate">
                        {proj.name} ·{' '}
                        {proj.currentVersion > 0
                          ? `v${proj.currentVersion}`
                          : 'Sin propuesta'}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </aside>

          {/* Detalle del proyecto seleccionado */}
          <div className="lg:col-span-8 space-y-6">
            {detailLoading ? (
              <div className="no-print bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-600">
                Cargando detalle de la solicitud...
              </div>
            ) : !detail ? (
              <div className="no-print bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-600">
                Selecciona una solicitud para trabajar su diagnóstico y propuesta.
              </div>
            ) : (
              <>
                {/* Ficha de contacto y 12 respuestas */}
                <section className="no-print bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-[#102C46] text-[#C7E7A4]">
                          {detail.project.requestCode}
                        </span>
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold border ${getStatusBadgeClass(detail.project.status)}`}
                        >
                          {PROJECT_STATUS_LABELS[detail.project.status]}
                        </span>
                        {detail.project.currentVersion > 0 && (
                          <span className="text-xs font-bold text-slate-600">
                            Versión vigente: v{detail.project.currentVersion}
                          </span>
                        )}
                      </div>
                      <h2 className="text-xl font-extrabold text-[#102C46]">
                        {detail.project.marca}
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-600">
                        {detail.project.name} · {detail.project.email} ·{' '}
                        {detail.project.whatsapp}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleCopyPrompt}
                        className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#2B7A55] text-white text-sm font-bold hover:bg-[#226244] transition-colors"
                      >
                        <ClipboardCopy className="w-4 h-4" />
                        <span>Copiar cuestionario + instrucción ChatGPT</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleStartProduction}
                        disabled={!canStartProduction || startingProduction}
                        className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#102C46] text-white text-sm font-bold hover:bg-[#1C4368] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        <Play className="w-4 h-4 text-[#C7E7A4]" />
                        <span>
                          {startingProduction
                            ? 'Iniciando...'
                            : isInProduction
                              ? 'En producción'
                              : 'Iniciar producción'}
                        </span>
                      </button>
                    </div>
                  </div>

                  {!canStartProduction && !isInProduction && (
                    <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5">
                      El paso a producción permanece bloqueado hasta que la
                      clienta apruebe explícitamente la versión vigente desde su
                      enlace <code>/propuesta/[token]</code>.
                    </p>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
                    {INTAKE_FIELD_LABELS.map(({ key, label }) => (
                      <div
                        key={key}
                        className="rounded-xl bg-[#F8FAFC] border border-slate-200 p-3 space-y-1"
                      >
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          {label}
                        </p>
                        <p className="text-slate-800 whitespace-pre-line break-words">
                          {detail.project.answers[key]}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Versiones publicadas y gestión de enlaces / PDF por versión */}
                <section className="no-print bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
                  <h3 className="text-base font-extrabold text-[#102C46]">
                    Versiones emitidas y enlaces de revisión
                  </h3>

                  {detail.proposals.length === 0 ? (
                    <p className="text-sm text-slate-500">
                      Todavía no has publicado la versión v1 de esta propuesta.
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {detail.proposals.map((prop) => {
                        const isCurrent =
                          prop.version === detail.project.currentVersion;
                        const canEditPdf =
                          isCurrent &&
                          detail.project.status !== 'approved' &&
                          detail.project.status !== 'in_production';
                        const sharePath = `/propuesta/${prop.token}`;
                        const fullShareUrl =
                          typeof window !== 'undefined'
                            ? `${window.location.origin}${sharePath}`
                            : sharePath;

                        return (
                          <div
                            key={prop.id}
                            className={`rounded-xl border p-4 space-y-3 ${
                              isCurrent
                                ? 'border-[#2B7A55] bg-[#F1F9EC]/50'
                                : 'border-slate-200 bg-slate-50/70'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-extrabold bg-[#102C46] text-[#C7E7A4]">
                                  Versión {prop.version}
                                </span>
                                <span
                                  className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                                    isCurrent
                                      ? 'bg-emerald-100 text-emerald-900'
                                      : 'bg-slate-200 text-slate-700'
                                  }`}
                                >
                                  {isCurrent
                                    ? 'Vigente'
                                    : 'Histórica (solo lectura)'}
                                </span>
                                <span className="text-xs text-slate-500">
                                  {formatPortalDate(prop.createdAt)}
                                </span>
                              </div>

                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    void copyTextWithNotice(
                                      fullShareUrl,
                                      `Enlace de revisión (${sharePath}) copiado.`
                                    )
                                  }
                                  className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-bold text-[#102C46] hover:bg-slate-50"
                                >
                                  <ClipboardCopy className="w-3.5 h-3.5" />
                                  <span>Copiar enlace</span>
                                </button>

                                <a
                                  href={sharePath}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#102C46] text-white text-xs font-bold hover:bg-[#1C4368]"
                                >
                                  <span>Abrir enlace</span>
                                  <ExternalLink className="w-3.5 h-3.5 text-[#C7E7A4]" />
                                </a>
                              </div>
                            </div>

                            <p className="text-xs font-mono text-slate-600 break-all">
                              {sharePath}
                            </p>

                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              {prop.hasPdf ? (
                                <div className="flex flex-wrap items-center gap-2 text-[#2B7A55] font-semibold">
                                  <FileCheck2 className="w-4 h-4" />
                                  <span>
                                    PDF adjunto: {prop.pdfFilename} (
                                    {formatBytesLabel(prop.pdfSizeBytes)})
                                  </span>
                                  <a
                                    href={`/api/proposals/${encodeURIComponent(prop.token)}/pdf`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center min-h-[44px] px-2 font-bold text-[#102C46] underline"
                                  >
                                    Ver PDF
                                  </a>
                                </div>
                              ) : (
                                <span className="text-amber-800 font-medium">
                                  Sin PDF adjunto todavía para esta versión.
                                </span>
                              )}
                            </div>

                            {canEditPdf && (
                              <div className="pt-2 border-t border-slate-200 space-y-2">
                                <label
                                  htmlFor={`replace-pdf-version-${prop.version}`}
                                  className="block text-xs font-bold text-[#102C46]"
                                >
                                  Adjuntar o reemplazar PDF revisado para versión{' '}
                                  {prop.version} (máx. 5 MB)
                                </label>
                                <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                                  <input
                                    key={`replace-pdf-${detail.project.id}-${prop.version}`}
                                    ref={replacePdfInputRef}
                                    id={`replace-pdf-version-${prop.version}`}
                                    type="file"
                                    accept="application/pdf,.pdf"
                                    onChange={handleReplacePdfFileChange}
                                    className="block w-full text-xs text-slate-600 file:mr-3 file:min-h-[44px] file:px-3 file:py-2 file:rounded-lg file:border file:border-slate-300 file:bg-white file:text-xs file:font-bold file:text-[#102C46] hover:file:bg-slate-50"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void handleAttachPdfToVersion(
                                        prop.version
                                      )
                                    }
                                    disabled={attachingPdf}
                                    className="min-h-[44px] shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#2B7A55] text-white text-xs font-bold hover:bg-[#226244] disabled:opacity-60"
                                  >
                                    <Upload className="w-4 h-4" />
                                    <span>
                                      {attachingPdf
                                        ? 'Subiendo...'
                                        : `Adjuntar / reemplazar PDF v${prop.version}`}
                                    </span>
                                  </button>
                                </div>
                                {replacePdfStaged && (
                                  <p className="text-xs text-[#2B7A55] font-medium">
                                    Archivo listo: {replacePdfStaged.filename} (
                                    {formatBytesLabel(
                                      replacePdfStaged.sizeBytes
                                    )}
                                    )
                                  </p>
                                )}
                                {replacePdfError && (
                                  <p
                                    role="alert"
                                    className="text-xs text-red-700 font-semibold"
                                  >
                                    {replacePdfError}
                                  </p>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>

                {/* Editor JSON de propuesta + herramientas PDF */}
                <section className="no-print bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-base font-extrabold text-[#102C46]">
                        Editor de propuesta estructurada (JSON)
                      </h3>
                      <p className="text-xs text-slate-600">
                        Pega el JSON generado con ChatGPT para crear la versión{' '}
                        <strong>v{latestVersion + 1}</strong>.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleLoadSampleTemplate}
                        className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-[#102C46] hover:bg-slate-50"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-[#2B7A55]" />
                        <span>Cargar plantilla de ejemplo</span>
                      </button>

                      {detail.proposals.length > 0 && (
                        <button
                          type="button"
                          onClick={handleLoadLatestProposal}
                          className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-[#102C46] hover:bg-slate-50"
                        >
                          <FilePlus2 className="w-3.5 h-3.5 text-[#2B7A55]" />
                          <span>Cargar última versión</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="proposal-json-editor"
                      className="block text-sm font-bold text-[#102C46] mb-1.5"
                    >
                      JSON de propuesta estructurada
                    </label>
                    <textarea
                      id="proposal-json-editor"
                      rows={12}
                      value={jsonText}
                      onChange={(e) => setJsonText(e.target.value)}
                      spellCheck={false}
                      placeholder="Pega aquí el JSON estructurado de la propuesta..."
                      className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3.5 font-mono text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2B7A55] focus:bg-white"
                    />
                  </div>

                  {!jsonValidation.valid ? (
                    <div
                      role="alert"
                      className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 space-y-1.5 text-xs text-amber-950"
                    >
                      <p className="font-bold">{jsonValidation.error}</p>
                      <ul className="list-disc pl-4 space-y-0.5">
                        {Object.entries(jsonValidation.fieldErrors).map(
                          ([field, msg]) => (
                            <li key={field}>
                              <code>{field}</code>: {msg}
                            </li>
                          )
                        )}
                      </ul>
                    </div>
                  ) : (
                    <div className="rounded-xl bg-[#F1F9EC] border border-[#C7E7A4] px-3.5 py-2.5 text-xs font-semibold text-[#2B7A55] flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>
                        JSON válido: todos los bloques requeridos (incluidos 3
                        colores, miniweb, reels y honorarios separados) están
                        completos.
                      </span>
                    </div>
                  )}

                  {/* Acciones PDF y publicación */}
                  <div className="border-t border-slate-200 pt-4 space-y-4">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => window.print()}
                        disabled={!jsonValidation.valid}
                        className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-bold text-[#102C46] hover:bg-slate-50 disabled:opacity-50"
                      >
                        <Printer className="w-4 h-4" />
                        <span>Imprimir / Guardar como PDF</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleDownloadGeneratedPdf}
                        disabled={!jsonValidation.valid}
                        className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-bold text-[#102C46] hover:bg-slate-50 disabled:opacity-50"
                      >
                        <Download className="w-4 h-4" />
                        <span>Descargar PDF generado</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleGenerateAndStagePdf}
                        disabled={!jsonValidation.valid || isInProduction}
                        className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#2B7A55] bg-[#F1F9EC] text-xs sm:text-sm font-bold text-[#102C46] hover:bg-[#e5f5da] disabled:opacity-50"
                      >
                        <FileCheck2 className="w-4 h-4 text-[#2B7A55]" />
                        <span>Generar PDF para esta versión</span>
                      </button>
                    </div>

                    <div className="rounded-xl bg-[#F8FAFC] border border-slate-200 p-3.5 space-y-2">
                      <label
                        htmlFor="staged-proposal-pdf"
                        className="block text-xs font-bold text-[#102C46]"
                      >
                        Opcional: seleccionar PDF revisado para publicar con la
                        nueva versión (máx. 5 MB)
                      </label>
                      <input
                        key={`staged-pdf-${detail.project.id}`}
                        ref={stagedPdfInputRef}
                        id="staged-proposal-pdf"
                        type="file"
                        accept="application/pdf,.pdf"
                        disabled={isInProduction}
                        onChange={handleStagedPdfFileChange}
                        className="block w-full text-xs text-slate-600 file:mr-3 file:min-h-[44px] file:px-3 file:py-2 file:rounded-lg file:border file:border-slate-300 file:bg-white file:text-xs file:font-bold file:text-[#102C46] hover:file:bg-slate-50"
                      />
                      {stagedPdf && (
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#2B7A55] font-semibold">
                          <span>
                            PDF preparado: {stagedPdf.filename} (
                            {formatBytesLabel(stagedPdf.sizeBytes)})
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setStagedPdf(null);
                              setStagedPdfError(null);
                              if (stagedPdfInputRef.current) {
                                stagedPdfInputRef.current.value = '';
                              }
                            }}
                            className="min-h-[44px] px-2 text-slate-600 underline"
                          >
                            Quitar archivo
                          </button>
                        </div>
                      )}
                      {stagedPdfError && (
                        <p
                          role="alert"
                          className="text-xs font-semibold text-red-700"
                        >
                          {stagedPdfError}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="text-xs text-slate-500">
                        {isInProduction
                          ? 'El proyecto ya está en producción; no se pueden emitir nuevas versiones.'
                          : 'Publicar crea una nueva versión y conserva las anteriores intactas.'}
                      </p>

                      <button
                        type="button"
                        onClick={handlePublishProposal}
                        disabled={
                          publishingProposal ||
                          !jsonValidation.valid ||
                          isInProduction
                        }
                        className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#102C46] text-white text-sm font-bold hover:bg-[#1C4368] disabled:opacity-50 transition-colors"
                      >
                        <Send className="w-4 h-4 text-[#C7E7A4]" />
                        <span>
                          {publishingProposal
                            ? 'Publicando...'
                            : 'Publicar propuesta'}
                        </span>
                      </button>
                    </div>
                  </div>
                </section>

                {/* Historial de feedback */}
                <section className="no-print bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-3">
                  <h3 className="text-base font-extrabold text-[#102C46]">
                    Historial de revisiones y aprobaciones
                  </h3>
                  {detail.feedback.length === 0 ? (
                    <p className="text-sm text-slate-500">
                      Todavía no se han registrado comentarios o aprobaciones de
                      la clienta.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {detail.feedback.map((fb) => (
                        <div
                          key={fb.id}
                          className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5 space-y-1.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-bold text-[#102C46]">
                              {fb.approverName} · Versión {fb.version}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full font-bold ${
                                fb.decision === 'approved'
                                  ? 'bg-emerald-100 text-emerald-900'
                                  : 'bg-amber-100 text-amber-900'
                              }`}
                            >
                              {FEEDBACK_DECISION_LABELS[fb.decision]}
                            </span>
                          </div>
                          <p className="text-sm text-slate-700 whitespace-pre-line">
                            {fb.comments || '(Sin comentarios adicionales)'}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {formatPortalDate(fb.createdAt)}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* Vista previa viva + superficie imprimible */}
                {jsonValidation.valid && (
                  <section className="space-y-3">
                    <h3 className="no-print text-base font-extrabold text-[#102C46]">
                      Vista previa en tiempo real e impresión
                    </h3>
                    <ProposalPreview
                      content={jsonValidation.value}
                      projectMeta={{
                        requestCode: detail.project.requestCode,
                        marca: detail.project.marca,
                        clientName: detail.project.name,
                        status: detail.project.status,
                        version:
                          detail.project.currentVersion > 0
                            ? detail.project.currentVersion
                            : undefined,
                        createdAt:
                          detail.proposals[0]?.createdAt ??
                          detail.project.updatedAt,
                        statedProjectBudget:
                          detail.project.answers.presupuestoProyecto,
                      }}
                    />
                  </section>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </PortalLayout>
  );
};

export default AdminPanelPage;
