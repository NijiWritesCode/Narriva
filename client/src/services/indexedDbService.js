import { DEFAULT_PRESETS } from '../utils/defaultPresets.js';

const DB_NAME = 'narriva_studio_db';
const DB_VERSION = 1;

export const STORES = {
  SCRIPTS: 'scripts',
  PRESETS: 'presets',
  AUDIO_LIBRARY: 'audioLibrary',
};

let dbPromise = null;

function openDatabase() {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not supported in this browser environment'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;

      if (!db.objectStoreNames.contains(STORES.SCRIPTS)) {
        const scriptsStore = db.createObjectStore(STORES.SCRIPTS, { keyPath: 'id' });
        scriptsStore.createIndex('updatedAt', 'updatedAt', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORES.PRESETS)) {
        const presetsStore = db.createObjectStore(STORES.PRESETS, { keyPath: 'id' });
        presetsStore.createIndex('name', 'name', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORES.AUDIO_LIBRARY)) {
        const audioStore = db.createObjectStore(STORES.AUDIO_LIBRARY, { keyPath: 'id' });
        audioStore.createIndex('createdAt', 'createdAt', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      dbPromise = null;
      reject(request.error || new Error('Failed to open IndexedDB'));
    };
  });

  return dbPromise;
}

function runTransaction(storeName, mode, operation) {
  return openDatabase().then(
    (db) =>
      new Promise((resolve, reject) => {
        const transaction = db.transaction(storeName, mode);
        const store = transaction.objectStore(storeName);

        let requestResult;
        try {
          requestResult = operation(store);
        } catch (err) {
          reject(err);
          return;
        }

        transaction.oncomplete = () => {
          resolve(requestResult?.result ?? requestResult);
        };
        transaction.onerror = () => {
          reject(transaction.error || new Error(`IndexedDB error on ${storeName}`));
        };
        transaction.onabort = () => {
          reject(transaction.error || new Error(`IndexedDB transaction aborted on ${storeName}`));
        };
      })
  );
}

export async function getAllRecords(storeName) {
  return openDatabase().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, 'readonly');
        const store = tx.objectStore(storeName);
        const req = store.getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => reject(req.error || new Error(`Failed reading ${storeName}`));
      })
  );
}

export async function putRecord(storeName, record) {
  await runTransaction(storeName, 'readwrite', (store) => store.put(record));
  return record;
}

export async function deleteRecord(storeName, id) {
  await runTransaction(storeName, 'readwrite', (store) => store.delete(id));
}

export async function clearStore(storeName) {
  await runTransaction(storeName, 'readwrite', (store) => store.clear());
}

export async function ensureDefaultPresets() {
  const existing = await getAllRecords(STORES.PRESETS);
  if (existing.length > 0) {
    return existing;
  }

  const now = new Date().toISOString();
  const seeded = DEFAULT_PRESETS.map((preset) => ({
    ...preset,
    createdAt: now,
    updatedAt: now,
  }));

  await runTransaction(STORES.PRESETS, 'readwrite', (store) => {
    for (const item of seeded) {
      store.put(item);
    }
  });

  return seeded;
}

export async function resetDefaultPresets() {
  await clearStore(STORES.PRESETS);
  return ensureDefaultPresets();
}

export async function clearAllStores() {
  await clearStore(STORES.SCRIPTS);
  await clearStore(STORES.AUDIO_LIBRARY);
  await resetDefaultPresets();
}

export async function getStorageEstimate() {
  const [scripts, presets, audio] = await Promise.all([
    getAllRecords(STORES.SCRIPTS),
    getAllRecords(STORES.PRESETS),
    getAllRecords(STORES.AUDIO_LIBRARY),
  ]);

  let quota = null;
  let usage = null;
  if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
    try {
      const estimate = await navigator.storage.estimate();
      quota = estimate.quota ?? null;
      usage = estimate.usage ?? null;
    } catch {
      // Storage estimate unavailable
    }
  }

  return {
    counts: {
      scripts: scripts.length,
      presets: presets.length,
      audio: audio.length,
    },
    quota,
    usage,
  };
}
