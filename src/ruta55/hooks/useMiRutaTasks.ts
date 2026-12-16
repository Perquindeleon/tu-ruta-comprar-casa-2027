import { useCallback, useState } from 'react';
import {
  createDefaultTaskRecord,
  loadMiRutaProgress,
  MI_RUTA_TASK_KEYS,
  saveMiRutaProgress,
} from '../services/miRutaService';
import type { MiRutaProgressMap, MiRutaTaskKey } from '../types';

export function useMiRutaTasks() {
  const [progressMap, setProgressMap] = useState<MiRutaProgressMap>(() =>
    loadMiRutaProgress()
  );

  const toggleTask = useCallback((programId: string, task: MiRutaTaskKey) => {
    setProgressMap((prev) => {
      const current = prev[programId] ?? createDefaultTaskRecord();
      const next: MiRutaProgressMap = {
        ...prev,
        [programId]: {
          ...current,
          [task]: !current[task],
        },
      };
      return saveMiRutaProgress(next);
    });
  }, []);

  const getTasksForProgram = useCallback(
    (programId: string): Record<MiRutaTaskKey, boolean> => {
      return progressMap[programId] ?? createDefaultTaskRecord();
    },
    [progressMap]
  );

  const countCompletedForPrograms = useCallback(
    (programIds: string[]): { completed: number; total: number } => {
      let completed = 0;
      const total = programIds.length * MI_RUTA_TASK_KEYS.length;
      for (const id of programIds) {
        const tasks = progressMap[id];
        if (!tasks) continue;
        for (const k of MI_RUTA_TASK_KEYS) {
          if (tasks[k]) completed += 1;
        }
      }
      return { completed, total };
    },
    [progressMap]
  );

  return {
    progressMap,
    toggleTask,
    getTasksForProgram,
    countCompletedForPrograms,
  };
}
