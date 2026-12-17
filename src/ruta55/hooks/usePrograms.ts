import { useCallback, useEffect, useState } from 'react';
import { fetchRuta55Programs } from '../services/programsAdapter';
import type {
  DirectoryMode,
  ProgramRecord,
  SyncDiagnostics,
  SyncSourceStatus,
} from '../types';

export interface UseProgramsResult {
  mode: DirectoryMode;
  programs: ProgramRecord[];
  isLoading: boolean;
  lastSuccessfulSync: string | null;
  draftCount: number;
  isFallbackBackup: boolean;
  sourceStatus: SyncSourceStatus;
  errorMessage?: string;
  diagnostics?: SyncDiagnostics;
  reload: (forceRefresh?: boolean) => void;
}

export function usePrograms(
  mode: DirectoryMode,
  initialPrograms?: ProgramRecord[]
): UseProgramsResult {
  const [resolvedMode, setResolvedMode] = useState<DirectoryMode>(mode);
  const [programs, setPrograms] = useState<ProgramRecord[]>(initialPrograms ?? []);
  const [isLoading, setIsLoading] = useState<boolean>(!initialPrograms);
  const [lastSuccessfulSync, setLastSuccessfulSync] = useState<string | null>(null);
  const [draftCount, setDraftCount] = useState<number>(0);
  const [isFallbackBackup, setIsFallbackBackup] = useState<boolean>(false);
  const [sourceStatus, setSourceStatus] = useState<SyncSourceStatus>(
    initialPrograms ? 'live' : 'unconfigured'
  );
  const [errorMessage, setErrorMessage] = useState<string | undefined>(undefined);
  const [diagnostics, setDiagnostics] = useState<SyncDiagnostics | undefined>(
    undefined
  );
  const [reloadNonce, setReloadNonce] = useState(0);
  const [forceRefresh, setForceRefresh] = useState(false);

  const reload = useCallback((refresh = false) => {
    setIsLoading(true);
    setForceRefresh(refresh);
    setReloadNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    if (initialPrograms && reloadNonce === 0) {
      return;
    }

    const controller = new AbortController();

    fetchRuta55Programs({
      mode,
      refresh: forceRefresh,
      signal: controller.signal,
    }).then((res) => {
      if (controller.signal.aborted) return;
      setResolvedMode(res.mode);
      setPrograms(res.programs);
      setLastSuccessfulSync(res.lastSuccessfulSync);
      setDraftCount(res.draftCount ?? 0);
      setIsFallbackBackup(res.isFallbackBackup);
      setSourceStatus(res.sourceStatus);
      setErrorMessage(res.errorMessage);
      setDiagnostics(res.diagnostics);
      setIsLoading(false);
    });

    return () => {
      controller.abort();
    };
  }, [mode, reloadNonce, forceRefresh, initialPrograms]);

  return {
    mode: resolvedMode,
    programs,
    isLoading,
    lastSuccessfulSync,
    draftCount,
    isFallbackBackup,
    sourceStatus,
    errorMessage,
    diagnostics,
    reload,
  };
}
