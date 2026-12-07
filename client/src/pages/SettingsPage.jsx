import { useCallback, useEffect, useId, useState } from 'react';
import { motion } from 'framer-motion';
import { HardDrive, RefreshCw, RotateCcw, Server, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { getStorageEstimate } from '../services/indexedDbService.js';
import { formatBytes } from '../utils/textStats.js';
import { GEMINI_TTS_MODELS, GEMINI_VOICES } from '../utils/voices.js';

export function SettingsPage({
  preferences,
  presets,
  backendHealth,
  onUpdatePreferences,
  onResetPreferences,
  onClearAllData,
  showToast,
}) {
  const [storageInfo, setStorageInfo] = useState(null);
  const [loadingStorage, setLoadingStorage] = useState(true);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  const defaultVoiceId = useId();
  const defaultModelId = useId();
  const defaultPresetId = useId();
  const defaultFormatId = useId();
  const wpmId = useId();

  const refreshStorage = useCallback(async () => {
    setLoadingStorage(true);
    try {
      const estimate = await getStorageEstimate();
      setStorageInfo(estimate);
    } catch {
      setStorageInfo(null);
    } finally {
      setLoadingStorage(false);
    }
  }, []);

  useEffect(() => {
    refreshStorage();
  }, [refreshStorage]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18 }}
      className="space-y-6 max-w-4xl"
    >
      <div className="space-y-1">
        <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
          Studio Settings
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Configure default Gemini TTS preferences, duration estimation rate, and local browser storage.
        </p>
      </div>

      {/* Default Narration Preferences */}
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Default Studio Preferences
          </h2>
          <button
            type="button"
            onClick={() => {
              onResetPreferences();
              showToast('Preferences reset to defaults', 'info');
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset Defaults
          </button>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor={defaultVoiceId}
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              Default Voice
            </label>
            <select
              id={defaultVoiceId}
              value={preferences.defaultVoice}
              onChange={(e) => {
                onUpdatePreferences({ defaultVoice: e.target.value });
                showToast(`Default voice set to ${e.target.value}`, 'success');
              }}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
            >
              {GEMINI_VOICES.map((voice) => (
                <option key={voice.id} value={voice.id}>
                  {voice.name} ({voice.characteristic})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor={defaultModelId}
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              Default Gemini TTS Model
            </label>
            <select
              id={defaultModelId}
              value={preferences.defaultModel}
              onChange={(e) => {
                onUpdatePreferences({ defaultModel: e.target.value });
                showToast('Default Gemini model updated', 'success');
              }}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
            >
              {GEMINI_TTS_MODELS.map((model) => (
                <option key={model.id} value={model.id}>
                  {model.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor={defaultPresetId}
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              Default Narration Style Preset
            </label>
            <select
              id={defaultPresetId}
              value={preferences.defaultPresetId}
              onChange={(e) => {
                onUpdatePreferences({ defaultPresetId: e.target.value });
                showToast('Default narration preset updated', 'success');
              }}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
            >
              <option value="">None (Custom)</option>
              {presets.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor={defaultFormatId}
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              Default Export Format
            </label>
            <select
              id={defaultFormatId}
              value={preferences.defaultFormat}
              onChange={(e) => {
                onUpdatePreferences({ defaultFormat: e.target.value });
                showToast(`Default audio format set to ${e.target.value.toUpperCase()}`, 'success');
              }}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
            >
              <option value="wav">WAV (24 kHz Uncompressed PCM)</option>
              <option value="mp3">MP3 (Compressed)</option>
            </select>
          </div>
        </div>

        {/* Speaking Rate Estimator */}
        <div className="space-y-2 border-t border-[var(--border-subtle)] pt-4">
          <div className="flex items-center justify-between">
            <label
              htmlFor={wpmId}
              className="text-xs font-medium text-[var(--text-secondary)]"
            >
              Duration Estimator Speaking Rate
            </label>
            <span className="tabular-nums text-xs font-semibold text-[var(--accent-emerald)]">
              {preferences.speakingRateWpm} WPM
            </span>
          </div>
          <p className="text-[11px] text-[var(--text-muted)]">
            Used only to calculate approximate script read-time in the editor (does not alter Gemini API synthesis speed).
          </p>
          <input
            id={wpmId}
            type="range"
            min={100}
            max={220}
            step={5}
            value={preferences.speakingRateWpm}
            onChange={(e) =>
              onUpdatePreferences({ speakingRateWpm: Number(e.target.value) })
            }
            className="studio-range max-w-md"
            style={{
              '--attr-min': 100,
              '--attr-max': 220,
              '--control-value': preferences.speakingRateWpm,
            }}
          />
        </div>
      </section>

      {/* Backend Connectivity */}
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Server className="h-4 w-4 text-[var(--text-secondary)]" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Backend API Status
            </h2>
          </div>
          <button
            type="button"
            onClick={backendHealth.refresh}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-hover)]"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${backendHealth.status === 'checking' ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            Check Now
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-3">
            <span className="text-[11px] text-[var(--text-muted)]">Connection</span>
            <p className="mt-1 text-sm font-medium text-[var(--text-primary)]">
              {backendHealth.status === 'connected'
                ? 'Connected'
                : backendHealth.status === 'error'
                ? 'Unavailable'
                : 'Checking...'}
            </p>
          </div>
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-3">
            <span className="text-[11px] text-[var(--text-muted)]">Environment</span>
            <p className="mt-1 text-sm font-medium text-[var(--text-primary)]">
              {backendHealth.health?.environment || '—'}
            </p>
          </div>
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-3">
            <span className="text-[11px] text-[var(--text-muted)]">Gemini API Key</span>
            <p className="mt-1 text-sm font-medium text-[var(--text-primary)]">
              {backendHealth.health?.geminiConfigured ? 'Configured' : 'Missing in server/.env'}
            </p>
          </div>
        </div>
      </section>

      {/* Local Browser Storage */}
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <HardDrive className="h-4 w-4 text-[var(--text-secondary)]" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Local Storage &amp; IndexedDB
            </h2>
          </div>
          <button
            type="button"
            onClick={refreshStorage}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loadingStorage ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            Refresh
          </button>
        </div>

        {storageInfo && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-3">
              <span className="text-[11px] text-[var(--text-muted)]">Saved Scripts</span>
              <p className="mt-1 text-sm font-semibold tabular-nums text-[var(--text-primary)]">
                {storageInfo.counts.scripts}
              </p>
            </div>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-3">
              <span className="text-[11px] text-[var(--text-muted)]">Audio Recordings</span>
              <p className="mt-1 text-sm font-semibold tabular-nums text-[var(--text-primary)]">
                {storageInfo.counts.audio}
              </p>
            </div>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-3">
              <span className="text-[11px] text-[var(--text-muted)]">Voice Presets</span>
              <p className="mt-1 text-sm font-semibold tabular-nums text-[var(--text-primary)]">
                {storageInfo.counts.presets}
              </p>
            </div>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-3">
              <span className="text-[11px] text-[var(--text-muted)]">Estimated Usage</span>
              <p className="mt-1 text-sm font-semibold tabular-nums text-[var(--text-primary)]">
                {storageInfo.usage !== null ? formatBytes(storageInfo.usage) : 'Unavailable'}
              </p>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-4">
          <div className="space-y-0.5">
            <p className="text-xs font-medium text-[var(--text-primary)]">
              Clear Local Application Data
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              Deletes all saved scripts and generated audio from IndexedDB and resets preferences.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setClearConfirmOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--status-error)]/40 bg-[var(--status-error-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--status-error)] transition-opacity hover:opacity-90"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Clear All Data
          </button>
        </div>
      </section>

      <ConfirmDialog
        open={clearConfirmOpen}
        title="Clear all local application data?"
        message="This will permanently delete all saved scripts and audio files stored in your browser and reset preferences to defaults."
        confirmLabel="Clear Everything"
        onConfirm={async () => {
          await onClearAllData();
          await refreshStorage();
          setClearConfirmOpen(false);
          showToast('All local scripts, audio, and preferences cleared', 'info');
        }}
        onCancel={() => setClearConfirmOpen(false)}
      />
    </motion.div>
  );
}
