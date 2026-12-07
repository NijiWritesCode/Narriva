import { useCallback, useEffect, useState } from 'react';
import { fetchBackendHealth } from '../services/healthService.js';

export function useBackendHealth() {
  const [health, setHealth] = useState(null);
  const [status, setStatus] = useState('checking');
  const [error, setError] = useState(null);

  const checkHealth = useCallback(async (signal) => {
    setStatus('checking');
    setError(null);

    try {
      const data = await fetchBackendHealth(signal);
      setHealth(data);
      setStatus('connected');
    } catch (err) {
      if (err?.code === 'REQUEST_CANCELLED') {
        return;
      }
      setHealth(null);
      setStatus('error');
      setError(err?.message || 'Health check failed');
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    checkHealth(controller.signal);
    return () => controller.abort();
  }, [checkHealth]);

  return {
    health,
    status,
    error,
    refresh: () => checkHealth(),
  };
}
