import { RUTA55_CONFIG } from '../data/config';

/**
 * Stores ONLY program IDs locally on the device.
 * Never stores personal, financial, health, or immigration information.
 */
export function loadFavoriteIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RUTA55_CONFIG.favoritesStorageKey);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return Array.from(
      new Set(
        parsed
          .filter((item): item is string => typeof item === 'string')
          .map((id) => id.trim())
          .filter((id) => id.length > 0 && id.length <= 80)
      )
    );
  } catch {
    return [];
  }
}

export function saveFavoriteIds(ids: string[]): string[] {
  const sanitized = Array.from(
    new Set(
      ids
        .map((id) => id.trim())
        .filter((id) => id.length > 0 && id.length <= 80)
    )
  );
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(
        RUTA55_CONFIG.favoritesStorageKey,
        JSON.stringify(sanitized)
      );
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }
  return sanitized;
}

export function clearFavoriteIds(): string[] {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(RUTA55_CONFIG.favoritesStorageKey);
    } catch {
      // Ignore storage errors
    }
  }
  return [];
}
