import { RUTA55_CONFIG } from '../data/config';
import type { MiRutaProgressMap, MiRutaTaskKey } from '../types';

export const MI_RUTA_TASK_KEYS: MiRutaTaskKey[] = [
  'review_requirements',
  'gather_documents',
  'contact_agency',
  'complete_application',
  'follow_up',
];

export function createDefaultTaskRecord(): Record<MiRutaTaskKey, boolean> {
  return {
    review_requirements: false,
    gather_documents: false,
    contact_agency: false,
    complete_application: false,
    follow_up: false,
  };
}

/**
 * Stores ONLY program IDs and boolean checklist completion flags on the device.
 * Never stores personal, financial, medical, or immigration data.
 */
export function loadMiRutaProgress(): MiRutaProgressMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(RUTA55_CONFIG.miRutaTasksStorageKey);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    const clean: MiRutaProgressMap = {};
    for (const [programId, tasks] of Object.entries(parsed)) {
      if (!tasks || typeof tasks !== 'object') continue;
      const rec = createDefaultTaskRecord();
      for (const k of MI_RUTA_TASK_KEYS) {
        rec[k] = Boolean((tasks as Record<string, unknown>)[k]);
      }
      clean[programId] = rec;
    }
    return clean;
  } catch {
    return {};
  }
}

export function saveMiRutaProgress(map: MiRutaProgressMap): MiRutaProgressMap {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(
        RUTA55_CONFIG.miRutaTasksStorageKey,
        JSON.stringify(map)
      );
    } catch {
      // Ignore storage errors
    }
  }
  return map;
}
