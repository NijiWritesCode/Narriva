import { useCallback, useEffect, useState } from 'react';
import {
  STORES,
  clearStore,
  deleteRecord,
  getAllRecords,
  putRecord,
} from '../services/indexedDbService.js';

function createId() {
  return typeof crypto !== 'undefined' && crypto.randomUUID
    ? `audio-${crypto.randomUUID()}`
    : `audio-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function useAudioLibrary() {
  const [audioItems, setAudioItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const items = await getAllRecords(STORES.AUDIO_LIBRARY);
      items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setAudioItems(items);
    } catch (err) {
      setError(err?.message || 'Unable to load audio library');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const addAudioItem = useCallback(async (item) => {
    const now = new Date().toISOString();
    const record = {
      id: item.id || createId(),
      title: (item.title || 'Untitled Narration').trim(),
      scriptText: item.scriptText || '',
      voice: item.voice || 'Charon',
      model: item.model || 'gemini-3.8-flash-tts',
      style: item.style || '',
      format: item.format || 'wav',
      durationSeconds: item.durationSeconds || 0,
      sampleRate: item.sampleRate || 24000,
      audioBlob: item.audioBlob,
      createdAt: now,
    };

    await putRecord(STORES.AUDIO_LIBRARY, record);
    setAudioItems((prev) => [record, ...prev]);
    return record;
  }, []);

  const renameAudioItem = useCallback(async (id, newTitle) => {
    const target = audioItems.find((a) => a.id === id);
    if (!target) return null;
    const updated = {
      ...target,
      title: newTitle.trim() || target.title,
    };
    await putRecord(STORES.AUDIO_LIBRARY, updated);
    setAudioItems((prev) => prev.map((a) => (a.id === id ? updated : a)));
    return updated;
  }, [audioItems]);

  const removeAudioItem = useCallback(async (id) => {
    await deleteRecord(STORES.AUDIO_LIBRARY, id);
    setAudioItems((prev) => prev.filter((a) => a.id !== id));
  }, []);

  const clearAudioLibrary = useCallback(async () => {
    await clearStore(STORES.AUDIO_LIBRARY);
    setAudioItems([]);
  }, []);

  return {
    audioItems,
    loading,
    error,
    refresh,
    addAudioItem,
    renameAudioItem,
    removeAudioItem,
    clearAudioLibrary,
  };
}
