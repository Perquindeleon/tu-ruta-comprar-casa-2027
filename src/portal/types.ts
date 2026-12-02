export type ProjectStatus =
  | 'received'
  | 'under_review'
  | 'changes_requested'
  | 'approved'
  | 'in_production';

export type FeedbackDecision = 'changes_requested' | 'approved';

export interface IntakeAnswers {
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

export interface IntakeFormPayload {
  clientSubmissionId?: string;
  name: string;
  email: string;
  whatsapp: string;
  answers: IntakeAnswers;
}

export interface ProposalPageOutlineItem {
  section: string;
  purpose: string;
  notes?: string;
}

export interface ProposalReelItem {
  title: string;
  hook: string;
  description: string;
}

export interface ProposalScheduleMilestone {
  name: string;
  timing: string;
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
    pageOutline: ProposalPageOutlineItem[];
    sampleScript: string;
    sampleCaption: string;
  };
  reels: ProposalReelItem[];
  scope: string[];
  schedule: {
    startCondition: string;
    milestones: ProposalScheduleMilestone[];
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

export interface ProjectSummary {
  id: string;
  requestCode: string;
  name: string;
  email: string;
  whatsapp: string;
  status: ProjectStatus;
  currentVersion: number;
  createdAt: string;
  updatedAt: string;
  marca: string;
  ofertaPrioritaria: string;
}

export interface ProjectRecord extends ProjectSummary {
  answers: IntakeAnswers;
}

export interface PublicProjectSummary {
  id: string;
  requestCode: string;
  name: string;
  marca: string;
  ofertaPrioritaria: string;
  status: ProjectStatus;
  currentVersion: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProposalRecord {
  id: string;
  projectId: string;
  version: number;
  token: string;
  content: ProposalStructuredContent;
  pdfFilename: string | null;
  pdfSizeBytes: number | null;
  hasPdf: boolean;
  createdAt: string;
}

export interface FeedbackRecord {
  id: string;
  projectId: string;
  proposalId: string;
  version: number;
  decision: FeedbackDecision;
  approverName: string;
  comments: string;
  createdAt: string;
}

export interface CreateProjectResponse {
  project: ProjectSummary;
  deduplicated: boolean;
}

export interface AdminSessionResponse {
  authenticated: boolean;
  configured?: boolean;
  error?: string;
}

export interface AdminLoginRequest {
  password: string;
}

export interface AdminLoginResponse {
  authenticated: boolean;
}

export interface AdminProjectsListResponse {
  projects: ProjectSummary[];
}

export interface AdminProjectDetailResponse {
  project: ProjectRecord;
  proposals: ProposalRecord[];
  feedback: FeedbackRecord[];
}

export interface CreateProposalRequest {
  content: ProposalStructuredContent;
  pdfBase64?: string;
  pdfFilename?: string;
}

export interface CreateProposalResponse {
  project: ProjectRecord;
  proposal: ProposalRecord;
}

export interface AttachProposalPdfRequest {
  pdfBase64: string;
  pdfFilename?: string;
}

export interface AttachProposalPdfResponse {
  proposal: ProposalRecord;
}

export interface StartProductionResponse {
  project: ProjectRecord;
}

export interface PublicProposalResponse {
  projectSummary: PublicProjectSummary;
  proposal: ProposalRecord;
  isCurrentVersion: boolean;
  currentVersion: number;
  feedback: FeedbackRecord[];
  hasPdf: boolean;
  pdfUrl: string | null;
}

export interface SubmitFeedbackRequest {
  decision: FeedbackDecision;
  approverName: string;
  comments: string;
}

export interface SubmitFeedbackResponse {
  project: PublicProjectSummary;
  feedback: FeedbackRecord;
}

export interface ApiErrorResponse {
  error: string;
  fieldErrors?: Record<string, string>;
}
