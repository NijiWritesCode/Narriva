import { useCallback, useEffect, useState } from 'react';
import {
  STORES,
  deleteRecord,
  getAllRecords,
  putRecord,
} from '../services/indexedDbService.js';
import { getTextStats } from '../utils/textStats.js';

function createId() {
  return typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `script-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function useScripts() {
  const [scripts, setScripts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const items = await getAllRecords(STORES.SCRIPTS);
      items.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
      setScripts(items);
    } catch (err) {
      setError(err?.message || 'Unable to load scripts from local storage');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const saveScript = useCallback(async ({ id, title, content }) => {
    const now = new Date().toISOString();
    const stats = getTextStats(content);
    const existing = id ? scripts.find((s) => s.id === id) : null;

    const record = {
      id: id || createId(),
      title: (title || 'Untitled Script').trim() || 'Untitled Script',
      content: content || '',
      wordCount: stats.wordCount,
      characterCount: stats.characterCount,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };

    await putRecord(STORES.SCRIPTS, record);
    setScripts((prev) => {
      const filtered = prev.filter((item) => item.id !== record.id);
      return [record, ...filtered];
    });
    return record;
  }, [scripts]);

  const duplicateScript = useCallback(async (script) => {
    const now = new Date().toISOString();
    const record = {
      ...script,
      id: createId(),
      title: `${script.title} (Copy)`,
      createdAt: now,
      updatedAt: now,
    };
    await putRecord(STORES.SCRIPTS, record);
    setScripts((prev) => [record, ...prev]);
    return record;
  }, []);

  const removeScript = useCallback(async (id) => {
    await deleteRecord(STORES.SCRIPTS, id);
    setScripts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  return {
    scripts,
    loading,
    error,
    refresh,
    saveScript,
    duplicateScript,
    removeScript,
  };
}
