export interface AnonymousTelemetrySummary {
  categories: Record<string, number>;
  states: Record<string, number>;
  zeroResultSearches: number;
  programsViewed: Record<string, number>;
  programsSaved: Record<string, number>;
  officialLinkClicks: Record<string, number>;
  pdfDownloads: number;
  wizardStepReached: Record<string, number>;
  testMode: boolean;
}

const STORAGE_KEY = 'ruta55_anonymous_telemetry_v1';

function createEmptyTelemetry(): AnonymousTelemetrySummary {
  return {
    categories: {},
    states: {},
    zeroResultSearches: 0,
    programsViewed: {},
    programsSaved: {},
    officialLinkClicks: {},
    pdfDownloads: 0,
    wizardStepReached: {},
    testMode: true,
  };
}

let inMemoryTelemetry: AnonymousTelemetrySummary = createEmptyTelemetry();

export function getAnonymousTelemetry(): AnonymousTelemetrySummary {
  if (typeof window === 'undefined') return inMemoryTelemetry;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return inMemoryTelemetry;
    const parsed = JSON.parse(raw) as Partial<AnonymousTelemetrySummary>;
    return {
      categories: parsed.categories ?? {},
      states: parsed.states ?? {},
      zeroResultSearches: parsed.zeroResultSearches ?? 0,
      programsViewed: parsed.programsViewed ?? {},
      programsSaved: parsed.programsSaved ?? {},
      officialLinkClicks: parsed.officialLinkClicks ?? {},
      pdfDownloads: parsed.pdfDownloads ?? 0,
      wizardStepReached: parsed.wizardStepReached ?? {},
      testMode: true,
    };
  } catch {
    return inMemoryTelemetry;
  }
}

function saveAnonymousTelemetry(data: AnonymousTelemetrySummary): void {
  inMemoryTelemetry = data;
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage errors
  }
}

/**
 * Records strictly anonymous, aggregated search/navigation metrics in test mode.
 * NEVER records personal data, immigration status, income, health info, or literal queries.
 */
function emitServerMetric(metricType: string, metricKey: string): void {
  if (typeof window === 'undefined' || typeof fetch !== 'function') return;
  try {
    void fetch('/api/ruta55/stats', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ metricType, metricKey }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // ignore network errors
  }
}

export function recordAnonymousMetric(
  event:
    | { type: 'search'; category?: string; jurisdiction?: string; resultCount: number }
    | { type: 'program_view'; programId: string }
    | { type: 'program_save'; programId: string }
    | { type: 'official_link_click'; programId: string }
    | { type: 'pdf_download' }
    | { type: 'wizard_step'; step: number }
): void {
  const current = getAnonymousTelemetry();
  if (event.type === 'search') {
    if (event.category) {
      current.categories[event.category] = (current.categories[event.category] ?? 0) + 1;
      emitServerMetric('category_search', event.category);
    }
    if (event.jurisdiction) {
      const jur = event.jurisdiction.trim().toUpperCase();
      current.states[jur] = (current.states[jur] ?? 0) + 1;
      emitServerMetric('jurisdiction', jur);
    }
    if (event.resultCount === 0) {
      current.zeroResultSearches += 1;
      emitServerMetric('zero_result_category', event.category || 'general');
    }
  } else if (event.type === 'program_view') {
    current.programsViewed[event.programId] =
      (current.programsViewed[event.programId] ?? 0) + 1;
    emitServerMetric('program_view', event.programId);
  } else if (event.type === 'program_save') {
    current.programsSaved[event.programId] =
      (current.programsSaved[event.programId] ?? 0) + 1;
    emitServerMetric('program_save', event.programId);
  } else if (event.type === 'official_link_click') {
    current.officialLinkClicks[event.programId] =
      (current.officialLinkClicks[event.programId] ?? 0) + 1;
    emitServerMetric('official_click', event.programId);
  } else if (event.type === 'pdf_download') {
    current.pdfDownloads = (current.pdfDownloads ?? 0) + 1;
    emitServerMetric('pdf_download', 'pdf');
  } else if (event.type === 'wizard_step') {
    const key = `step_${event.step}`;
    current.wizardStepReached[key] = (current.wizardStepReached[key] ?? 0) + 1;
    emitServerMetric(event.step === 1 ? 'advisor_start' : 'advisor_complete', key);
  }
  saveAnonymousTelemetry(current);
}

export function resetAnonymousTelemetry(): void {
  saveAnonymousTelemetry(createEmptyTelemetry());
}
