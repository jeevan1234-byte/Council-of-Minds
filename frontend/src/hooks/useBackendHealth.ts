import { useCallback, useEffect, useState } from 'react';
import { checkHealth } from '../services/councilApi';

export type HealthStatus = 'checking' | 'online' | 'offline';

/**
 * Real connectivity probe against GET /api/health. It only reflects what the
 * backend actually answered — it never assumes the API is reachable.
 */
export function useBackendHealth(enabled: boolean): {
  status: HealthStatus;
  recheck: () => void;
} {
  const [status, setStatus] = useState<HealthStatus>('checking');
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    setStatus('checking');
    void checkHealth().then((ok) => {
      if (!cancelled) setStatus(ok ? 'online' : 'offline');
    });
    return () => {
      cancelled = true;
    };
  }, [enabled, nonce]);

  const recheck = useCallback(() => setNonce((value) => value + 1), []);

  return { status: enabled ? status : 'checking', recheck };
}
