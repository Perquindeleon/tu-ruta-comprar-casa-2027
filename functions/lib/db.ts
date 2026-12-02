import type {
  FeedbackDecision,
  FeedbackRecord,
  IntakeAnswers,
  IntakeFormPayload,
  ProjectRecord,
  ProjectStatus,
  ProjectSummary,
  ProposalRecord,
  ProposalStructuredContent,
  PublicProjectSummary,
  SubmitFeedbackRequest,
} from '../../src/portal/types.ts';

export type SqlParam = string | number | null;

export interface SqlStatement {
  sql: string;
  params?: readonly SqlParam[];
}

export interface SqlExecutor {
  all<T = Record<string, unknown>>(sql: string, params?: readonly SqlParam[]): Promise<T[]>;
  first<T = Record<string, unknown>>(sql: string, params?: readonly SqlParam[]): Promise<T | null>;
  run(sql: string, params?: readonly SqlParam[]): Promise<{ changes: number }>;
  batch(statements: readonly SqlStatement[]): Promise<Array<{ changes: number }>>;
}

export interface SqliteStatementLike {
  all(...params: SqlParam[]): unknown[];
  get(...params: SqlParam[]): unknown;
  run(...params: SqlParam[]): { changes: number | bigint };
}

export interface SqliteDatabaseLike {
  exec(sql: string): void;
  prepare(sql: string): SqliteStatementLike;
}

export function createD1Executor(db: D1Database): SqlExecutor {
  const bindStatement = (sql: string, params?: readonly SqlParam[]) => {
    const stmt = db.prepare(sql);
    return params && params.length > 0 ? stmt.bind(...params) : stmt;
  };

  return {
    async all<T = Record<string, unknown>>(sql: string, params?: readonly SqlParam[]): Promise<T[]> {
      const result = await bindStatement(sql, params).all<T>();
      return result.results ?? [];
    },
    async first<T = Record<string, unknown>>(sql: string, params?: readonly SqlParam[]): Promise<T | null> {
      const row = await bindStatement(sql, params).first<T>();
      return row ?? null;
    },
    async run(sql: string, params?: readonly SqlParam[]): Promise<{ changes: number }> {
      const result = await bindStatement(sql, params).run();
      return { changes: result.meta?.changes ?? 0 };
    },
    async batch(statements: readonly SqlStatement[]): Promise<Array<{ changes: number }>> {
      if (statements.length === 0) return [];
      const prepared = statements.map((s) => bindStatement(s.sql, s.params));
      const results = await db.batch(prepared);
      return results.map((r) => ({ changes: r.meta?.changes ?? 0 }));
    },
  };
}

export function createSqliteExecutor(db: SqliteDatabaseLike): SqlExecutor {
  db.exec('PRAGMA foreign_keys = ON;');

  return {
    async all<T = Record<string, unknown>>(sql: string, params?: readonly SqlParam[]): Promise<T[]> {
      return db.prepare(sql).all(...(params ?? [])) as T[];
    },
    async first<T = Record<string, unknown>>(sql: string, params?: readonly SqlParam[]): Promise<T | null> {
      const row = db.prepare(sql).get(...(params ?? [])) as T | undefined;
      return row ?? null;
    },
    async run(sql: string, params?: readonly SqlParam[]): Promise<{ changes: number }> {
      const result = db.prepare(sql).run(...(params ?? []));
      return { changes: Number(result.changes) };
    },
    async batch(statements: readonly SqlStatement[]): Promise<Array<{ changes: number }>> {
      if (statements.length === 0) return [];
      db.exec('BEGIN IMMEDIATE;');
      try {
        const results: Array<{ changes: number }> = [];
        for (const stmt of statements) {
          const res = db.prepare(stmt.sql).run(...(stmt.params ?? []));
          results.push({ changes: Number(res.changes) });
        }
        db.exec('COMMIT;');
        return results;
      } catch (err) {
        try {
          db.exec('ROLLBACK;');
        } catch {
          // ignore rollback error
        }
        throw err;
      }
    },
  };
}

interface ProjectRow {
  id: string;
  request_code: string;
  client_submission_id: string | null;
  dedup_key: string;
  name: string;
  email: string;
  whatsapp: string;
  answers_json: string;
  status: ProjectStatus;
  current_version: number;
  created_at: string;
  updated_at: string;
}

interface ProposalRow {
  id: string;
  project_id: string;
  version: number;
  token: string;
  content_json: string;
  pdf_filename: string | null;
  pdf_size_bytes: number | null;
  pdf_storage_key: string | null;
  created_at: string;
}

interface FeedbackRow {
  id: string;
  project_id: string;
  proposal_id: string;
  version: number;
  decision: FeedbackDecision;
  approver_name: string;
  comments: string;
  created_at: string;
}

interface ProposalPdfRow {
  storage_key: string;
  proposal_id: string;
  mime_type: string;
  size_bytes: number;
  data_base64: string;
  created_at: string;
}

function mapProjectRecord(row: ProjectRow): ProjectRecord {
  const answers = JSON.parse(row.answers_json) as IntakeAnswers;
  return {
    id: row.id,
    requestCode: row.request_code,
    name: row.name,
    email: row.email,
    whatsapp: row.whatsapp,
    status: row.status,
    currentVersion: Number(row.current_version),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    marca: answers.marca,
    ofertaPrioritaria: answers.ofertaPrioritaria,
    answers,
  };
}

function mapProjectSummary(row: ProjectRow): ProjectSummary {
  const record = mapProjectRecord(row);
  return {
    id: record.id,
    requestCode: record.requestCode,
    name: record.name,
    email: record.email,
    whatsapp: record.whatsapp,
    status: record.status,
    currentVersion: record.currentVersion,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    marca: record.marca,
    ofertaPrioritaria: record.ofertaPrioritaria,
  };
}

function mapPublicProjectSummary(row: ProjectRow): PublicProjectSummary {
  const record = mapProjectRecord(row);
  return {
    id: record.id,
    requestCode: record.requestCode,
    name: record.name,
    marca: record.marca,
    ofertaPrioritaria: record.ofertaPrioritaria,
    status: record.status,
    currentVersion: record.currentVersion,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

function mapProposalRecord(row: ProposalRow): ProposalRecord {
  return {
    id: row.id,
    projectId: row.project_id,
    version: Number(row.version),
    token: row.token,
    content: JSON.parse(row.content_json) as ProposalStructuredContent,
    pdfFilename: row.pdf_filename,
    pdfSizeBytes: row.pdf_size_bytes !== null ? Number(row.pdf_size_bytes) : null,
    hasPdf: Boolean(row.pdf_storage_key),
    createdAt: row.created_at,
  };
}

function mapFeedbackRecord(row: FeedbackRow): FeedbackRecord {
  return {
    id: row.id,
    projectId: row.project_id,
    proposalId: row.proposal_id,
    version: Number(row.version),
    decision: row.decision,
    approverName: row.approver_name,
    comments: row.comments,
    createdAt: row.created_at,
  };
}

async function computeDedupKey(
  email: string,
  whatsappDigits: string,
  marca: string,
  ofertaPrioritaria: string
): Promise<string> {
  const normalized = JSON.stringify([
    email.trim().toLowerCase(),
    whatsappDigits,
    marca.trim().toLowerCase(),
    ofertaPrioritaria.trim().toLowerCase(),
  ]);
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(normalized));
  const bytes = new Uint8Array(digest);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `active:${hex}`;
}

function generateRequestCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  let code = 'PRQ-';
  for (const byte of bytes) {
    code += alphabet[byte % alphabet.length];
  }
  return code;
}

function generateUrlToken(byteLength = 24): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  let binary = '';
  for (const b of bytes) {
    binary += String.fromCharCode(b);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function isUniqueConstraintError(err: unknown): boolean {
  const message = err instanceof Error ? err.message : String(err);
  return /UNIQUE constraint failed/i.test(message) || /SQLITE_CONSTRAINT/i.test(message);
}

export interface PdfAttachmentInput {
  cleanBase64: string;
  sizeBytes: number;
  filename: string;
}

export function createPortalRepository(sql: SqlExecutor) {
  async function findActiveProjectBySubmissionOrDedup(
    clientSubmissionId: string | undefined,
    dedupKey: string
  ): Promise<ProjectRow | null> {
    if (clientSubmissionId) {
      const byClientId = await sql.first<ProjectRow>(
        `SELECT * FROM projects
         WHERE client_submission_id = ? AND status != 'in_production'
         LIMIT 1`,
        [clientSubmissionId]
      );
      if (byClientId) return byClientId;
    }

    return sql.first<ProjectRow>(
      `SELECT * FROM projects
       WHERE dedup_key = ? AND status != 'in_production'
       LIMIT 1`,
      [dedupKey]
    );
  }

  return {
    async createOrDeduplicateProject(
      payload: IntakeFormPayload,
      whatsappDigits: string
    ): Promise<{ project: ProjectSummary; deduplicated: boolean }> {
      const dedupKey = await computeDedupKey(
        payload.email,
        whatsappDigits,
        payload.answers.marca,
        payload.answers.ofertaPrioritaria
      );

      const existing = await findActiveProjectBySubmissionOrDedup(
        payload.clientSubmissionId,
        dedupKey
      );
      if (existing) {
        return { project: mapProjectSummary(existing), deduplicated: true };
      }

      const id = crypto.randomUUID();
      const now = new Date().toISOString();
      const answersJson = JSON.stringify(payload.answers);

      for (let attempt = 0; attempt < 3; attempt++) {
        const requestCode = generateRequestCode();
        try {
          await sql.run(
            `INSERT INTO projects (
              id, request_code, client_submission_id, dedup_key,
              name, email, whatsapp, answers_json,
              status, current_version, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'received', 0, ?, ?)`,
            [
              id,
              requestCode,
              payload.clientSubmissionId ?? null,
              dedupKey,
              payload.name,
              payload.email,
              payload.whatsapp,
              answersJson,
              now,
              now,
            ]
          );

          const created = await sql.first<ProjectRow>(
            'SELECT * FROM projects WHERE id = ? LIMIT 1',
            [id]
          );
          if (!created) {
            throw new Error('Project row missing right after insert.');
          }
          return { project: mapProjectSummary(created), deduplicated: false };
        } catch (err) {
          if (!isUniqueConstraintError(err)) {
            throw err;
          }
          const raceExisting = await findActiveProjectBySubmissionOrDedup(
            payload.clientSubmissionId,
            dedupKey
          );
          if (raceExisting) {
            return { project: mapProjectSummary(raceExisting), deduplicated: true };
          }
          // Otherwise collision was on request_code — retry with a fresh code
        }
      }

      throw new Error('No se pudo asignar un código único de solicitud.');
    },

    async listProjects(): Promise<ProjectSummary[]> {
      const rows = await sql.all<ProjectRow>(
        'SELECT * FROM projects ORDER BY updated_at DESC, rowid DESC'
      );
      return rows.map(mapProjectSummary);
    },

    async getProjectDetail(projectId: string): Promise<{
      project: ProjectRecord;
      proposals: ProposalRecord[];
      feedback: FeedbackRecord[];
    } | null> {
      const projectRow = await sql.first<ProjectRow>(
        'SELECT * FROM projects WHERE id = ? LIMIT 1',
        [projectId]
      );
      if (!projectRow) return null;

      const proposalRows = await sql.all<ProposalRow>(
        'SELECT * FROM proposals WHERE project_id = ? ORDER BY version DESC',
        [projectId]
      );
      const feedbackRows = await sql.all<FeedbackRow>(
        'SELECT * FROM feedback WHERE project_id = ? ORDER BY created_at DESC, rowid DESC',
        [projectId]
      );

      return {
        project: mapProjectRecord(projectRow),
        proposals: proposalRows.map(mapProposalRecord),
        feedback: feedbackRows.map(mapFeedbackRecord),
      };
    },

    async createProposal(
      projectId: string,
      content: ProposalStructuredContent,
      pdf?: PdfAttachmentInput
    ): Promise<
      | { kind: 'not_found' }
      | { kind: 'conflict'; error: string }
      | { kind: 'created'; project: ProjectRecord; proposal: ProposalRecord }
    > {
      const projectRow = await sql.first<ProjectRow>(
        'SELECT * FROM projects WHERE id = ? LIMIT 1',
        [projectId]
      );
      if (!projectRow) return { kind: 'not_found' };

      if (projectRow.status === 'in_production') {
        return {
          kind: 'conflict',
          error: 'El proyecto ya está en producción y no permite crear nuevas versiones.',
        };
      }

      const maxRow = await sql.first<{ max_version: number | null }>(
        'SELECT MAX(version) AS max_version FROM proposals WHERE project_id = ?',
        [projectId]
      );
      const nextVersion =
        Math.max(Number(projectRow.current_version), Number(maxRow?.max_version ?? 0)) + 1;

      const proposalId = crypto.randomUUID();
      const token = generateUrlToken(24);
      const now = new Date().toISOString();
      const storageKey = pdf ? `pdf:${proposalId}` : null;

      const statements: SqlStatement[] = [
        {
          sql: `INSERT INTO proposals (
            id, project_id, version, token, content_json,
            pdf_filename, pdf_size_bytes, pdf_storage_key, created_at
          )
          SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?
          WHERE EXISTS (
            SELECT 1 FROM projects
            WHERE id = ? AND status != 'in_production'
          )`,
          params: [
            proposalId,
            projectId,
            nextVersion,
            token,
            JSON.stringify(content),
            pdf ? pdf.filename : null,
            pdf ? pdf.sizeBytes : null,
            storageKey,
            now,
            projectId,
          ],
        },
      ];

      if (pdf && storageKey) {
        statements.push({
          sql: `INSERT INTO proposal_pdfs (
            storage_key, proposal_id, mime_type, size_bytes, data_base64, created_at
          )
          SELECT ?, ?, 'application/pdf', ?, ?, ?
          WHERE EXISTS (
            SELECT 1 FROM proposals WHERE id = ?
          )`,
          params: [
            storageKey,
            proposalId,
            pdf.sizeBytes,
            pdf.cleanBase64,
            now,
            proposalId,
          ],
        });
      }

      statements.push({
        sql: `UPDATE projects
              SET current_version = ?, status = 'under_review', updated_at = ?
              WHERE id = ? AND status != 'in_production'`,
        params: [nextVersion, now, projectId],
      });

      let batchResults: Array<{ changes: number }>;
      try {
        batchResults = await sql.batch(statements);
      } catch (err) {
        if (isUniqueConstraintError(err)) {
          return {
            kind: 'conflict',
            error:
              'Ya se registró otra versión para esta solicitud en paralelo. Recarga el proyecto e inténtalo de nuevo.',
          };
        }
        throw err;
      }
      const proposalInsertResult = batchResults[0];
      const pdfInsertResult = pdf && storageKey ? batchResults[1] : null;
      const updateResult = batchResults[batchResults.length - 1];
      if (
        !proposalInsertResult ||
        proposalInsertResult.changes !== 1 ||
        (pdf && storageKey && (!pdfInsertResult || pdfInsertResult.changes !== 1)) ||
        !updateResult ||
        updateResult.changes !== 1
      ) {
        return {
          kind: 'conflict',
          error: 'No se pudo publicar la propuesta porque el estado del proyecto cambió.',
        };
      }

      const [updatedProject, createdProposal] = await Promise.all([
        sql.first<ProjectRow>('SELECT * FROM projects WHERE id = ? LIMIT 1', [projectId]),
        sql.first<ProposalRow>('SELECT * FROM proposals WHERE id = ? LIMIT 1', [proposalId]),
      ]);

      if (!updatedProject || !createdProposal) {
        throw new Error('Proposal creation state could not be loaded.');
      }

      return {
        kind: 'created',
        project: mapProjectRecord(updatedProject),
        proposal: mapProposalRecord(createdProposal),
      };
    },

    async attachProposalPdf(
      projectId: string,
      version: number,
      pdf: PdfAttachmentInput
    ): Promise<
      | { kind: 'not_found'; error: string }
      | { kind: 'conflict'; error: string }
      | { kind: 'attached'; proposal: ProposalRecord }
    > {
      const projectRow = await sql.first<ProjectRow>(
        'SELECT * FROM projects WHERE id = ? LIMIT 1',
        [projectId]
      );
      if (!projectRow) {
        return { kind: 'not_found', error: 'Proyecto no encontrado.' };
      }

      const proposalRow = await sql.first<ProposalRow>(
        'SELECT * FROM proposals WHERE project_id = ? AND version = ? LIMIT 1',
        [projectId, version]
      );
      if (!proposalRow) {
        return { kind: 'not_found', error: 'Versión de propuesta no encontrada.' };
      }

      if (projectRow.status === 'in_production') {
        return {
          kind: 'conflict',
          error: 'El proyecto ya está en producción y no permite modificar el PDF de la propuesta.',
        };
      }

      if (projectRow.status === 'approved') {
        return {
          kind: 'conflict',
          error:
            'La versión vigente ya fue aprobada; crea una nueva versión para adjuntar otro PDF.',
        };
      }

      if (Number(proposalRow.version) !== Number(projectRow.current_version)) {
        return {
          kind: 'conflict',
          error: 'Solo se puede adjuntar o reemplazar el PDF de la versión vigente.',
        };
      }

      const now = new Date().toISOString();
      const storageKey = `pdf:${proposalRow.id}`;
      const expectedVersion = Number(proposalRow.version);

      const batchResults = await sql.batch([
        {
          sql: `DELETE FROM proposal_pdfs
                WHERE proposal_id = ?
                  AND EXISTS (
                    SELECT 1 FROM projects
                    WHERE id = ? AND current_version = ? AND status NOT IN ('approved', 'in_production')
                  )`,
          params: [proposalRow.id, projectId, expectedVersion],
        },
        {
          sql: `INSERT INTO proposal_pdfs (
            storage_key, proposal_id, mime_type, size_bytes, data_base64, created_at
          )
          SELECT ?, ?, 'application/pdf', ?, ?, ?
          WHERE EXISTS (
            SELECT 1 FROM projects
            WHERE id = ? AND current_version = ? AND status NOT IN ('approved', 'in_production')
          )`,
          params: [
            storageKey,
            proposalRow.id,
            pdf.sizeBytes,
            pdf.cleanBase64,
            now,
            projectId,
            expectedVersion,
          ],
        },
        {
          sql: `UPDATE proposals
                SET pdf_filename = ?, pdf_size_bytes = ?, pdf_storage_key = ?
                WHERE id = ?
                  AND EXISTS (
                    SELECT 1 FROM projects
                    WHERE id = ? AND current_version = ? AND status NOT IN ('approved', 'in_production')
                  )`,
          params: [
            pdf.filename,
            pdf.sizeBytes,
            storageKey,
            proposalRow.id,
            projectId,
            expectedVersion,
          ],
        },
        {
          sql: `UPDATE projects
                SET updated_at = ?
                WHERE id = ? AND current_version = ? AND status NOT IN ('approved', 'in_production')`,
          params: [now, projectId, expectedVersion],
        },
      ]);

      const insertPdfResult = batchResults[1];
      const updateProposalResult = batchResults[2];
      const updateProjectResult = batchResults[3];
      if (
        !insertPdfResult ||
        insertPdfResult.changes !== 1 ||
        !updateProposalResult ||
        updateProposalResult.changes !== 1 ||
        !updateProjectResult ||
        updateProjectResult.changes !== 1
      ) {
        return {
          kind: 'conflict',
          error:
            'No se pudo adjuntar el PDF porque el estado o la versión vigente del proyecto cambió.',
        };
      }

      const updatedProposal = await sql.first<ProposalRow>(
        'SELECT * FROM proposals WHERE id = ? LIMIT 1',
        [proposalRow.id]
      );
      if (!updatedProposal) {
        throw new Error('Proposal row missing after PDF attach.');
      }

      return { kind: 'attached', proposal: mapProposalRecord(updatedProposal) };
    },

    async getPublicProposalByToken(token: string): Promise<{
      projectSummary: PublicProjectSummary;
      proposal: ProposalRecord;
      isCurrentVersion: boolean;
      currentVersion: number;
      feedback: FeedbackRecord[];
      hasPdf: boolean;
      pdfUrl: string | null;
    } | null> {
      const proposalRow = await sql.first<ProposalRow>(
        'SELECT * FROM proposals WHERE token = ? LIMIT 1',
        [token]
      );
      if (!proposalRow) return null;

      const projectRow = await sql.first<ProjectRow>(
        'SELECT * FROM projects WHERE id = ? LIMIT 1',
        [proposalRow.project_id]
      );
      if (!projectRow) return null;

      const feedbackRows = await sql.all<FeedbackRow>(
        'SELECT * FROM feedback WHERE proposal_id = ? ORDER BY created_at DESC, rowid DESC',
        [proposalRow.id]
      );

      const proposal = mapProposalRecord(proposalRow);
      const currentVersion = Number(projectRow.current_version);

      return {
        projectSummary: mapPublicProjectSummary(projectRow),
        proposal,
        isCurrentVersion: proposal.version === currentVersion,
        currentVersion,
        feedback: feedbackRows.map(mapFeedbackRecord),
        hasPdf: proposal.hasPdf,
        pdfUrl: proposal.hasPdf ? `/api/proposals/${encodeURIComponent(proposal.token)}/pdf` : null,
      };
    },

    async getProposalPdfByToken(token: string): Promise<{
      filename: string;
      mimeType: string;
      dataBase64: string;
      sizeBytes: number;
    } | null> {
      const proposalRow = await sql.first<ProposalRow>(
        'SELECT * FROM proposals WHERE token = ? LIMIT 1',
        [token]
      );
      if (!proposalRow || !proposalRow.pdf_storage_key) return null;

      const pdfRow = await sql.first<ProposalPdfRow>(
        'SELECT * FROM proposal_pdfs WHERE storage_key = ? AND proposal_id = ? LIMIT 1',
        [proposalRow.pdf_storage_key, proposalRow.id]
      );
      if (!pdfRow) return null;

      return {
        filename: proposalRow.pdf_filename || `propuesta-v${proposalRow.version}.pdf`,
        mimeType: pdfRow.mime_type || 'application/pdf',
        dataBase64: pdfRow.data_base64,
        sizeBytes: Number(pdfRow.size_bytes),
      };
    },

    async submitFeedback(
      token: string,
      input: SubmitFeedbackRequest
    ): Promise<
      | { kind: 'not_found' }
      | { kind: 'conflict'; error: string }
      | { kind: 'recorded'; project: PublicProjectSummary; feedback: FeedbackRecord }
    > {
      const proposalRow = await sql.first<ProposalRow>(
        'SELECT * FROM proposals WHERE token = ? LIMIT 1',
        [token]
      );
      if (!proposalRow) return { kind: 'not_found' };

      const projectRow = await sql.first<ProjectRow>(
        'SELECT * FROM projects WHERE id = ? LIMIT 1',
        [proposalRow.project_id]
      );
      if (!projectRow) return { kind: 'not_found' };

      if (projectRow.status === 'in_production') {
        return {
          kind: 'conflict',
          error: 'El proyecto ya inició producción y no admite nuevas respuestas sobre la propuesta.',
        };
      }

      if (Number(proposalRow.version) !== Number(projectRow.current_version)) {
        return {
          kind: 'conflict',
          error:
            'Este enlace corresponde a una versión anterior que ya fue reemplazada por una versión más reciente.',
        };
      }

      const feedbackId = crypto.randomUUID();
      const now = new Date().toISOString();

      const results = await sql.batch([
        {
          sql: `INSERT INTO feedback (
            id, project_id, proposal_id, version, decision, approver_name, comments, created_at
          )
          SELECT ?, ?, ?, ?, ?, ?, ?, ?
          WHERE EXISTS (
            SELECT 1 FROM projects
            WHERE id = ? AND current_version = ? AND status != 'in_production'
          )`,
          params: [
            feedbackId,
            projectRow.id,
            proposalRow.id,
            proposalRow.version,
            input.decision,
            input.approverName,
            input.comments,
            now,
            projectRow.id,
            proposalRow.version,
          ],
        },
        {
          sql: `UPDATE projects
                SET status = ?, updated_at = ?
                WHERE id = ? AND current_version = ? AND status != 'in_production'`,
          params: [input.decision, now, projectRow.id, proposalRow.version],
        },
      ]);

      if ((results[0]?.changes ?? 0) !== 1 || (results[1]?.changes ?? 0) !== 1) {
        return {
          kind: 'conflict',
          error: 'No se pudo registrar la respuesta porque la versión vigente cambió.',
        };
      }

      const [updatedProject, createdFeedback] = await Promise.all([
        sql.first<ProjectRow>('SELECT * FROM projects WHERE id = ? LIMIT 1', [projectRow.id]),
        sql.first<FeedbackRow>('SELECT * FROM feedback WHERE id = ? LIMIT 1', [feedbackId]),
      ]);

      if (!updatedProject || !createdFeedback) {
        throw new Error('Feedback state could not be loaded after commit.');
      }

      return {
        kind: 'recorded',
        project: mapPublicProjectSummary(updatedProject),
        feedback: mapFeedbackRecord(createdFeedback),
      };
    },

    async startProduction(projectId: string): Promise<
      | { kind: 'not_found' }
      | { kind: 'conflict'; error: string }
      | { kind: 'started'; project: ProjectRecord }
    > {
      const projectRow = await sql.first<ProjectRow>(
        'SELECT * FROM projects WHERE id = ? LIMIT 1',
        [projectId]
      );
      if (!projectRow) return { kind: 'not_found' };

      if (projectRow.status === 'in_production') {
        return {
          kind: 'conflict',
          error: 'El proyecto ya se encuentra en producción.',
        };
      }

      if (projectRow.status !== 'approved' || Number(projectRow.current_version) < 1) {
        return {
          kind: 'conflict',
          error:
            'No se puede pasar a producción hasta que el cliente apruebe explícitamente la versión vigente.',
        };
      }

      const latestFeedback = await sql.first<FeedbackRow>(
        `SELECT * FROM feedback
         WHERE project_id = ? AND version = ?
         ORDER BY created_at DESC, rowid DESC
         LIMIT 1`,
        [projectId, projectRow.current_version]
      );

      if (!latestFeedback || latestFeedback.decision !== 'approved') {
        return {
          kind: 'conflict',
          error:
            'La versión vigente no tiene una aprobación explícita registrada como última respuesta.',
        };
      }

      const now = new Date().toISOString();
      const updateResult = await sql.run(
        `UPDATE projects
         SET status = 'in_production', updated_at = ?
         WHERE id = ? AND status = 'approved' AND current_version = ?`,
        [now, projectId, projectRow.current_version]
      );

      if (updateResult.changes !== 1) {
        return {
          kind: 'conflict',
          error: 'No se pudo iniciar producción porque el estado del proyecto cambió.',
        };
      }

      const updatedProject = await sql.first<ProjectRow>(
        'SELECT * FROM projects WHERE id = ? LIMIT 1',
        [projectId]
      );
      if (!updatedProject) {
        throw new Error('Project missing after starting production.');
      }

      return { kind: 'started', project: mapProjectRecord(updatedProject) };
    },
  };
}
