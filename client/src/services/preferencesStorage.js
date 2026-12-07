const STORAGE_KEY = 'narriva_preferences_v1';

export const DEFAULT_PREFERENCES = {
  defaultVoice: 'Charon',
  defaultModel: 'gemini-3.8-flash-tts',
  defaultPresetId: 'preset-youtube-storytelling',
  defaultFormat: 'wav',
  speakingRateWpm: 150,
  lastUsedVoice: 'Charon',
  lastUsedModel: 'gemini-3.8-flash-tts',
  lastUsedStyle: '',
  lastUsedPresetId: '',
};

export function loadPreferences() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PREFERENCES };
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_PREFERENCES, ...parsed };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export function savePreferences(preferences) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
    return true;
  } catch {
    return false;
  }
}

export function resetPreferences() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage removal failure
  }
  return { ...DEFAULT_PREFERENCES };
}
