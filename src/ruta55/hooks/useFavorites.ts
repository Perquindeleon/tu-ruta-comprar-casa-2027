import { useCallback, useState } from 'react';
import {
  clearFavoriteIds,
  loadFavoriteIds,
  saveFavoriteIds,
} from '../services/favoritesService';

export function useFavorites() {
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => loadFavoriteIds());

  const toggleFavorite = useCallback((programId: string) => {
    setFavoriteIds((prev) => {
      const exists = prev.includes(programId);
      const next = exists
        ? prev.filter((id) => id !== programId)
        : [...prev, programId];
      return saveFavoriteIds(next);
    });
  }, []);

  const isFavorite = useCallback(
    (programId: string) => favoriteIds.includes(programId),
    [favoriteIds]
  );

  const clearAllFavorites = useCallback(() => {
    setFavoriteIds(clearFavoriteIds());
  }, []);

  return {
    favoriteIds,
    toggleFavorite,
    isFavorite,
    clearAllFavorites,
  };
}
