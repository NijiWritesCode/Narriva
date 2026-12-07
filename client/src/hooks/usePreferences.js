import { useCallback, useState } from 'react';
import {
  loadPreferences,
  resetPreferences,
  savePreferences,
} from '../services/preferencesStorage.js';

export function usePreferences() {
  const [preferences, setPreferences] = useState(() => loadPreferences());

  const updatePreferences = useCallback((patch) => {
    setPreferences((prev) => {
      const next = typeof patch === 'function' ? patch(prev) : { ...prev, ...patch };
      savePreferences(next);
      return next;
    });
  }, []);

  const resetAllPreferences = useCallback(() => {
    const defaults = resetPreferences();
    setPreferences(defaults);
    return defaults;
  }, []);

  return {
    preferences,
    updatePreferences,
    resetAllPreferences,
  };
}
