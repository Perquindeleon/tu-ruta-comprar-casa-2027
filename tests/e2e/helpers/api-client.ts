import { type APIRequestContext, type APIResponse } from '@playwright/test';

export interface IntakeAnswersPayload {
  marca: string;
  ofertaPrioritaria: string;
  publico: string;
  zona: string;
  presupuestoComprador: string;
  pruebaConfianza: string;
  tono: string;
  materiales: string;
  accionPrincipal: string;
  atencionContactos: string;
  presupuestoProyecto: string;
  aprobador: string;
}

export interface IntakeSubmissionPayload {
  clientSubmissionId?: string;
  name: string;
  email: string;
  whatsapp: string;
  answers: IntakeAnswersPayload;
}

export interface ProposalStructuredContent {
  title: string;
  summary: string;
  audience: string;
  positioning: string;
  headline: string;
  colors: [string, string, string];
  sections: {
    facts: string[];
    pending: string[];
    pageOutline: Array<{ section: string; purpose: string; notes?: string }>;
    sampleScript: string;
    sampleCaption: string;
  };
  reels: Array<{ title: string; hook: string; description: string }>;
  scope: string[];
  schedule: {
    startCondition: string;
    milestones: Array<{ name: string; timing: string }>;
  };
  fees: {
    pilotPrice: string;
    currency: string;
    externalCosts: string;
    paymentTerms: string;
    note: string;
  };
  exclusions: string[];
  responsibilities: {
    client: string[];
    perquin: string[];
  };
  revisions: string;
}

export async function submitIntakeApi(
  api: APIRequestContext,
  payload: unknown,
): Promise<APIResponse> {
  return api.post('/api/projects', { data: payload });
}

export async function getAdminSessionApi(api: APIRequestContext): Promise<APIResponse> {
  return api.get('/api/admin/session');
}

export async function loginAdminApi(
  api: APIRequestContext,
  password: string,
): Promise<APIResponse> {
  return api.post('/api/admin/login', { data: { password } });
}

export async function logoutAdminApi(api: APIRequestContext): Promise<APIResponse> {
  return api.post('/api/admin/logout');
}

export async function listAdminProjectsApi(api: APIRequestContext): Promise<APIResponse> {
  return api.get('/api/admin/projects');
}

export async function getAdminProjectApi(
  api: APIRequestContext,
  projectId: string,
): Promise<APIResponse> {
  return api.get(`/api/admin/projects/${encodeURIComponent(projectId)}`);
}

export async function postProposalRawApi(
  api: APIRequestContext,
  projectId: string,
  data: unknown,
): Promise<APIResponse> {
  return api.post(`/api/admin/projects/${encodeURIComponent(projectId)}/proposals`, {
    data,
  });
}

export async function postProposalPdfRawApi(
  api: APIRequestContext,
  projectId: string,
  version: number,
  data: unknown,
): Promise<APIResponse> {
  return api.post(
    `/api/admin/projects/${encodeURIComponent(projectId)}/proposals/${version}/pdf`,
    { data },
  );
}

export async function startProductionApi(
  api: APIRequestContext,
  projectId: string,
): Promise<APIResponse> {
  return api.post(`/api/admin/projects/${encodeURIComponent(projectId)}/start-production`);
}

export async function getProposalByTokenApi(
  api: APIRequestContext,
  token: string,
): Promise<APIResponse> {
  return api.get(`/api/proposals/${encodeURIComponent(token)}`);
}

export async function getProposalPdfApi(
  api: APIRequestContext,
  token: string,
): Promise<APIResponse> {
  return api.get(`/api/proposals/${encodeURIComponent(token)}/pdf`);
}

export async function submitFeedbackApi(
  api: APIRequestContext,
  token: string,
  payload: {
    decision: 'changes_requested' | 'approved' | string;
    approverName: string;
    comments: string;
  },
): Promise<APIResponse> {
  return api.post(`/api/proposals/${encodeURIComponent(token)}/feedback`, {
    data: payload,
  });
}

export async function sendLegacyPdfApi(
  api: APIRequestContext,
  payload: {
    email: string;
    pdfBase64: string;
    fileName?: string;
    filename?: string;
  },
): Promise<APIResponse> {
  return api.post('/api/send-pdf', { data: payload });
}
