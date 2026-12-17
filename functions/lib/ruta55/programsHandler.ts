import type {
  DirectoryMode,
  ProgramsApiResponse,
  SyncDiagnostics,
} from '../../../src/ruta55/types';
import { verifyCloudflareAccessJwt } from './cfAccess';
import {
  normalizeRuta55PayloadWithDiagnostics,
  type RawSheetPayload,
} from './normalizer';
import { QA_SYNTHETIC_PAYLOAD } from './qaFixtures';
import phase20ModalidadASimulation from '../../../src/ruta55/data/phase20ModalidadASimulation.json';
import { fetchFromGoogleSheetsApiV4 } from './sheetsApi';

export interface Ruta55Env {
  GOOGLE_SERVICE_ACCOUNT_EMAIL?: string;
  GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY?: string;
  RUTA55_SHEETS_SPREADSHEET_ID?: string;
  RUTA55_SHEETS_WEBAPP_URL?: string;
  RUTA55_SHEETS_TOKEN?: string;
  RUTA55_PREVIEW_KEY?: string;
  RUTA55_CF_ACCESS_ENABLED?: string;
  CF_ACCESS_TEAM_DOMAIN?: string;
  CF_ACCESS_AUD?: string;
  RUTA55_CACHE_TTL_SECONDS?: string;
  RUTA55_PUBLICATION_ENABLED?: string;
}

interface MemoryCacheEntry {
  expiresAt: number;
  syncedAt: string;
  syncDurationMs: number;
  architecture: 'google_sheets_api' | 'apps_script_or_bridge';
  rawPayload: RawSheetPayload;
}

let memoryCache: MemoryCacheEntry | null = null;
let lastKnownGoodBackup: {
  syncedAt: string;
  syncDurationMs: number;
  architecture: 'google_sheets_api' | 'apps_script_or_bridge';
  rawPayload: RawSheetPayload;
} | null = null;

function jsonReply(body: ProgramsApiResponse, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, private',
      Vary: 'Cookie, Cf-Access-Jwt-Assertion',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

async function resolveMode(request: Request, env: Ruta55Env): Promise<DirectoryMode> {
  const url = new URL(request.url);
  if (url.searchParams.get('force_production') === '1') {
    return 'production';
  }

  // 1. Cloudflare Access authenticated reviewer (strict cryptographic JWT verification):
  // Automatically grants preview mode across all routes without requiring ?preview=1 in the URL.
  if (env.RUTA55_CF_ACCESS_ENABLED === 'true') {
    const teamDomain = env.CF_ACCESS_TEAM_DOMAIN?.trim();
    const aud = env.CF_ACCESS_AUD?.trim();
    if (teamDomain && aud) {
      const jwtValid = await verifyCloudflareAccessJwt(request, teamDomain, aud);
      if (jwtValid) return 'preview';
    }
  }

  const requestedMode = url.searchParams.get('mode');
  if (requestedMode !== 'preview') {
    return 'production';
  }

  // 2. Server-to-server header authorization (never via URL query string)
  const configuredKey = env.RUTA55_PREVIEW_KEY?.trim();
  if (!configuredKey) {
    const host = url.hostname.toLowerCase();
    return host === 'localhost' || host === '127.0.0.1' ? 'preview' : 'production';
  }
  const providedKey = request.headers.get('x-preview-key')?.trim() || '';
  return providedKey === configuredKey ? 'preview' : 'production';
}

export async function handleRuta55ProgramsGet(
  request: Request,
  env: Ruta55Env
): Promise<Response> {
  const url = new URL(request.url);
  const mode = await resolveMode(request, env);
  const forceRefresh = mode === 'preview' && url.searchParams.get('refresh') === '1';

  // Hard publication kill-switch: production remains locked until explicitly enabled by Perquin
  const publicationEnabled =
    env.RUTA55_PUBLICATION_ENABLED?.trim().toLowerCase() === 'true';
  if (mode === 'production' && !publicationEnabled) {
    return jsonReply({
      mode: 'production',
      programs: [],
      lastSuccessfulSync: null,
      totalCount: 0,
      draftCount: 0,
      isFallbackBackup: false,
      sourceStatus: 'pending_publication',
      publicationBlocked: true,
    });
  }

  // Isolated QA error simulation (strictly gated behind authorized preview mode)
  if (mode === 'preview' && url.searchParams.get('qa_error') === '1') {
    return jsonReply({
      mode,
      programs: [],
      lastSuccessfulSync: null,
      totalCount: 0,
      draftCount: 0,
      isFallbackBackup: false,
      sourceStatus: 'error',
      errorMessage: 'Simulated upstream error (qa_error=1)',
    });
  }

  // Clean Modalidad A production-equivalent simulator inside Cloudflare Preview (?sim_prod=1)
  // Strictly gated behind authenticated preview mode; never accessible to anonymous visitors.
  if (mode === 'preview' && url.searchParams.get('sim_prod') === '1') {
    const simPayload = phase20ModalidadASimulation as unknown as RawSheetPayload;
    const { programs } = normalizeRuta55PayloadWithDiagnostics(simPayload, 'production');
    return jsonReply({
      mode: 'production',
      programs,
      lastSuccessfulSync: simPayload.syncedAt ?? null,
      totalCount: programs.length,
      draftCount: 0,
      isFallbackBackup: false,
      sourceStatus: 'live',
      diagnostics: undefined,
    });
  }

  // Isolated QA fictitious fixtures (strictly gated behind authorized preview mode; NEVER shown to anonymous visitors)
  if (mode === 'preview' && url.searchParams.get('qa') === '1') {
    const { programs, diagnostics } = normalizeRuta55PayloadWithDiagnostics(
      QA_SYNTHETIC_PAYLOAD,
      mode
    );
    return jsonReply({
      mode,
      programs,
      lastSuccessfulSync: QA_SYNTHETIC_PAYLOAD.syncedAt ?? null,
      totalCount: programs.length,
      draftCount: mode === 'preview' ? diagnostics.draftsCount : 0,
      isFallbackBackup: false,
      sourceStatus: 'live',
      diagnostics: {
        ...diagnostics,
        connectionState: 'live',
        architecture: 'apps_script_or_bridge',
        lastSyncAt: QA_SYNTHETIC_PAYLOAD.syncedAt ?? null,
        syncDurationMs: 1,
        cacheStatus: 'bypassed',
      },
    });
  }

  const hasServiceAccount = Boolean(
    env.GOOGLE_SERVICE_ACCOUNT_EMAIL?.trim() &&
      env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY?.trim()
  );
  const webappUrl = env.RUTA55_SHEETS_WEBAPP_URL?.trim();

  if (!hasServiceAccount && !webappUrl) {
    const emptyDiag: SyncDiagnostics | undefined =
      mode === 'preview'
        ? {
            connectionState: 'unconfigured',
            architecture: 'unconfigured',
            lastSyncAt: null,
            syncDurationMs: 0,
            rawProgramsReceived: 0,
            uniqueProgramsCount: 0,
            draftsCount: 0,
            approvedCount: 0,
            sourcesCount: 0,
            locationsCount: 0,
            immigrationProfilesCount: 0,
            coverageRowsCount: 0,
            incompleteRecordsCount: 0,
            duplicatesDetected: 0,
            validationErrors: [],
            cacheStatus: 'miss',
          }
        : undefined;

    return jsonReply({
      mode,
      programs: [],
      lastSuccessfulSync: null,
      totalCount: 0,
      draftCount: 0,
      isFallbackBackup: false,
      sourceStatus: 'unconfigured',
      diagnostics: emptyDiag,
    });
  }

  const rawTtlSeconds = Number.parseInt(env.RUTA55_CACHE_TTL_SECONDS || '300', 10);
  const ttlSeconds =
    Number.isFinite(rawTtlSeconds) && rawTtlSeconds > 0
      ? Math.min(300, rawTtlSeconds)
      : 300;
  const ttlMs = ttlSeconds * 1000;
  const now = Date.now();

  if (!forceRefresh && memoryCache && now < memoryCache.expiresAt) {
    const { programs, diagnostics } = normalizeRuta55PayloadWithDiagnostics(
      memoryCache.rawPayload,
      mode
    );
    return jsonReply({
      mode,
      programs,
      lastSuccessfulSync: memoryCache.syncedAt,
      totalCount: programs.length,
      draftCount: mode === 'preview' ? diagnostics.draftsCount : 0,
      isFallbackBackup: false,
      sourceStatus: 'cached',
      diagnostics:
        mode === 'preview'
          ? {
              ...diagnostics,
              connectionState: 'cached',
              architecture: memoryCache.architecture,
              lastSyncAt: memoryCache.syncedAt,
              syncDurationMs: memoryCache.syncDurationMs,
              cacheStatus: 'hit',
            }
          : undefined,
    });
  }

  const startMs = Date.now();
  const architecture: 'google_sheets_api' | 'apps_script_or_bridge' =
    hasServiceAccount ? 'google_sheets_api' : 'apps_script_or_bridge';

  try {
    let rawPayload: RawSheetPayload;

    if (hasServiceAccount) {
      rawPayload = await fetchFromGoogleSheetsApiV4({
        serviceAccountEmail: env.GOOGLE_SERVICE_ACCOUNT_EMAIL!.trim(),
        privateKeyPem: env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY!.trim(),
        spreadsheetId: env.RUTA55_SHEETS_SPREADSHEET_ID,
      });
    } else {
      const targetUrl = new URL(webappUrl!);
      if (env.RUTA55_SHEETS_TOKEN?.trim()) {
        targetUrl.searchParams.set('token', env.RUTA55_SHEETS_TOKEN.trim());
      }
      const upstream = await fetch(targetUrl.toString(), {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      if (!upstream.ok) {
        throw new Error(`Upstream status ${upstream.status}`);
      }
      rawPayload = (await upstream.json()) as RawSheetPayload;
    }

    const syncDurationMs = Date.now() - startMs;
    const syncedAt = rawPayload.syncedAt || new Date().toISOString();

    memoryCache = {
      expiresAt: now + ttlMs,
      syncedAt,
      syncDurationMs,
      architecture,
      rawPayload,
    };
    lastKnownGoodBackup = {
      syncedAt,
      syncDurationMs,
      architecture,
      rawPayload,
    };

    const { programs, diagnostics } = normalizeRuta55PayloadWithDiagnostics(
      rawPayload,
      mode
    );

    return jsonReply({
      mode,
      programs,
      lastSuccessfulSync: syncedAt,
      totalCount: programs.length,
      draftCount: mode === 'preview' ? diagnostics.draftsCount : 0,
      isFallbackBackup: false,
      sourceStatus: 'live',
      diagnostics:
        mode === 'preview'
          ? {
              ...diagnostics,
              connectionState: 'live',
              architecture,
              lastSyncAt: syncedAt,
              syncDurationMs,
              cacheStatus: forceRefresh ? 'bypassed' : 'miss',
            }
          : undefined,
    });
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : 'Upstream sync failed';
    if (lastKnownGoodBackup) {
      const { programs, diagnostics } = normalizeRuta55PayloadWithDiagnostics(
        lastKnownGoodBackup.rawPayload,
        mode
      );
      return jsonReply({
        mode,
        programs,
        lastSuccessfulSync: lastKnownGoodBackup.syncedAt,
        totalCount: programs.length,
        draftCount: mode === 'preview' ? diagnostics.draftsCount : 0,
        isFallbackBackup: true,
        sourceStatus: 'backup',
        errorMessage: mode === 'preview' ? errorMsg : 'Directory temporarily using backup snapshot',
        diagnostics:
          mode === 'preview'
            ? {
                ...diagnostics,
                connectionState: 'backup',
                architecture: lastKnownGoodBackup.architecture,
                lastSyncAt: lastKnownGoodBackup.syncedAt,
                syncDurationMs: lastKnownGoodBackup.syncDurationMs,
                cacheStatus: 'fallback_backup',
              }
            : undefined,
      });
    }

    return jsonReply({
      mode,
      programs: [],
      lastSuccessfulSync: null,
      totalCount: 0,
      draftCount: 0,
      isFallbackBackup: false,
      sourceStatus: 'error',
      errorMessage: mode === 'preview' ? errorMsg : 'Directory temporarily unavailable',
      diagnostics:
        mode === 'preview'
          ? {
              connectionState: 'error',
              architecture,
              lastSyncAt: null,
              syncDurationMs: Date.now() - startMs,
              rawProgramsReceived: 0,
              uniqueProgramsCount: 0,
              draftsCount: 0,
              approvedCount: 0,
              sourcesCount: 0,
              locationsCount: 0,
              immigrationProfilesCount: 0,
              coverageRowsCount: 0,
              incompleteRecordsCount: 0,
              duplicatesDetected: 0,
              validationErrors: [errorMsg],
              cacheStatus: 'miss',
            }
          : undefined,
    });
  }
}
