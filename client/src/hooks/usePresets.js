import { useCallback, useEffect, useState } from 'react';
import {
  STORES,
  deleteRecord,
  ensureDefaultPresets,
  putRecord,
  resetDefaultPresets,
} from '../services/indexedDbService.js';

function createId() {
  return typeof crypto !== 'undefined' && crypto.randomUUID
    ? `preset-${crypto.randomUUID()}`
    : `preset-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function usePresets() {
  const [presets, setPresets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const items = await ensureDefaultPresets();
      setPresets(items);
    } catch (err) {
      setError(err?.message || 'Unable to load voice presets');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const savePreset = useCallback(async (presetData) => {
    const now = new Date().toISOString();
    const existing = presetData.id ? presets.find((p) => p.id === presetData.id) : null;
    const record = {
      id: presetData.id || createId(),
      name: (presetData.name || 'Custom Preset').trim(),
      description: (presetData.description || '').trim(),
      voice: presetData.voice || 'Charon',
      model: presetData.model || 'gemini-3.8-flash-tts',
      style: (presetData.style || '').trim(),
      isBuiltIn: existing?.isBuiltIn ?? false,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };

    await putRecord(STORES.PRESETS, record);
    setPresets((prev) => {
      const idx = prev.findIndex((p) => p.id === record.id);
      if (idx === -1) return [...prev, record];
      const next = [...prev];
      next[idx] = record;
      return next;
    });
    return record;
  }, [presets]);

  const removePreset = useCallback(async (id) => {
    await deleteRecord(STORES.PRESETS, id);
    setPresets((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const restoreDefaults = useCallback(async () => {
    const defaults = await resetDefaultPresets();
    setPresets(defaults);
    return defaults;
  }, []);

  return {
    presets,
    loading,
    error,
    refresh,
    savePreset,
    removePreset,
    restoreDefaults,
  };
}
