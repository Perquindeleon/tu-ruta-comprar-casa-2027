import { RUTA55_CONFIG } from '../data/config';
import { DirectoryMode, ProgramsApiResponse } from '../types';

export interface FetchProgramsOptions {
  mode: DirectoryMode;
  refresh?: boolean;
  signal?: AbortSignal;
  fetcher?: typeof fetch;
}

/**
 * Decoupled data-access adapter for Tu Ruta 55+.
 * Talks only to the internal Pages Function endpoint (/api/ruta55/programs),
 * never directly to private Google Sheets or credentials from the frontend.
 */
export async function fetchRuta55Programs({
  mode,
  refresh = false,
  signal,
  fetcher = fetch,
}: FetchProgramsOptions): Promise<ProgramsApiResponse> {
  const searchParams =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search)
      : null;
  const qa = mode === 'preview' && searchParams?.get('qa') === '1';
  const qaError = mode === 'preview' && searchParams?.get('qa_error') === '1';
  const simProd = searchParams?.get('sim_prod') === '1';
  const endpoint = `${RUTA55_CONFIG.apiEndpoint}?mode=${encodeURIComponent(mode)}${
    qa ? '&qa=1' : ''
  }${qaError ? '&qa_error=1' : ''}${simProd ? '&sim_prod=1' : ''}${refresh ? '&refresh=1' : ''}`;

  try {
    const response = await fetcher(endpoint, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      signal,
    });

    if (!response.ok) {
      return {
        mode,
        programs: [],
        lastSuccessfulSync: null,
        totalCount: 0,
        isFallbackBackup: false,
        sourceStatus: 'error',
        errorMessage:
          response.status === 401 || response.status === 403
            ? 'Sesión privada expirada o sin autorización (Cloudflare Access).'
            : `HTTP ${response.status}`,
      };
    }

    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return {
        mode,
        programs: [],
        lastSuccessfulSync: null,
        totalCount: 0,
        isFallbackBackup: false,
        sourceStatus: 'error',
        errorMessage: 'La sesión privada requiere volver a autenticarse.',
      };
    }

    const payload = (await response.json()) as Partial<ProgramsApiResponse>;
    const programs = Array.isArray(payload.programs) ? payload.programs : [];

    return {
      mode: payload.mode === 'preview' ? 'preview' : 'production',
      programs,
      lastSuccessfulSync:
        typeof payload.lastSuccessfulSync === 'string'
          ? payload.lastSuccessfulSync
          : null,
      totalCount:
        typeof payload.totalCount === 'number'
          ? payload.totalCount
          : programs.length,
      draftCount:
        typeof payload.draftCount === 'number' ? payload.draftCount : 0,
      isFallbackBackup: Boolean(payload.isFallbackBackup),
      sourceStatus: payload.sourceStatus ?? 'live',
      errorMessage:
        typeof payload.errorMessage === 'string'
          ? payload.errorMessage
          : undefined,
      diagnostics: payload.diagnostics,
    };
  } catch (err) {
    return {
      mode,
      programs: [],
      lastSuccessfulSync: null,
      totalCount: 0,
      isFallbackBackup: false,
      sourceStatus: 'error',
      errorMessage: err instanceof Error ? err.message : 'Network error',
    };
  }
}
