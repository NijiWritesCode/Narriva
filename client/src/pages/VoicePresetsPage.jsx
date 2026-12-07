import { useId, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  Edit3,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { ModalDialog } from '../components/ModalDialog.jsx';
import { GEMINI_TTS_MODELS, GEMINI_VOICES } from '../utils/voices.js';

export function VoicePresetsPage({
  presets,
  loading,
  error,
  onSavePreset,
  onDeletePreset,
  onRestoreDefaults,
  onApplyPresetInStudio,
  showToast,
}) {
  const [editingPreset, setEditingPreset] = useState(null);
  const [formState, setFormState] = useState({
    name: '',
    description: '',
    voice: 'Charon',
    model: 'gemini-3.8-flash-tts',
    style: '',
  });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [restoreConfirmOpen, setRestoreConfirmOpen] = useState(false);

  const nameId = useId();
  const descId = useId();
  const voiceId = useId();
  const modelId = useId();
  const styleId = useId();

  const openCreateModal = () => {
    setEditingPreset({ id: null });
    setFormState({
      name: '',
      description: '',
      voice: 'Charon',
      model: 'gemini-3.8-flash-tts',
      style: '',
    });
  };

  const openEditModal = (preset) => {
    setEditingPreset(preset);
    setFormState({
      name: preset.name,
      description: preset.description,
      voice: preset.voice,
      model: preset.model,
      style: preset.style,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formState.name.trim()) {
      showToast('Preset name is required', 'error');
      return;
    }

    try {
      await onSavePreset({
        id: editingPreset?.id || null,
        ...formState,
      });
      showToast(
        editingPreset?.id ? 'Voice preset updated' : 'Voice preset created',
        'success'
      );
      setEditingPreset(null);
    } catch {
      showToast('Failed to save voice preset', 'error');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18 }}
      className="space-y-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
            Voice Presets
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Reusable Gemini voice, model, and natural-language narration style profiles.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setRestoreConfirmOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-panel)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Restore Defaults
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-emerald)] px-3.5 py-2 text-xs font-semibold text-[#0b0d0e] transition-colors hover:bg-[var(--accent-emerald-dim)]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create Preset
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[var(--status-error)]/40 bg-[var(--status-error-surface)] p-4 text-sm text-[var(--status-error)]"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-48 animate-pulse rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)]"
            />
          ))}
        </div>
      ) : presets.length === 0 ? (
        <EmptyState
          icon={SlidersHorizontal}
          title="No voice presets found"
          description="Create a custom narration preset or restore the seven built-in studio presets."
          action={
            <button
              type="button"
              onClick={openCreateModal}
              className="rounded-lg bg-[var(--accent-emerald)] px-4 py-2 text-xs font-semibold text-[#0b0d0e]"
            >
              Create Preset
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {presets.map((preset) => (
            <article
              key={preset.id}
              className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-5 space-y-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                    {preset.name}
                  </h2>
                  <span className="shrink-0 rounded border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent-emerald)]">
                    {preset.voice}
                  </span>
                </div>
                {preset.description && (
                  <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                    {preset.description}
                  </p>
                )}
                <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-2.5 text-[11px] text-[var(--text-secondary)]">
                  <span className="block text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    Style Instruction
                  </span>
                  <span className="mt-0.5 block">
                    {preset.style || 'Default natural delivery'}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-3">
                <button
                  type="button"
                  onClick={() => onApplyPresetInStudio(preset)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--accent-emerald)]/35 bg-[var(--accent-emerald-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--accent-emerald)] hover:bg-[var(--accent-emerald)]/20"
                >
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  Use in Studio
                </button>
                <button
                  type="button"
                  onClick={() => openEditModal(preset)}
                  aria-label={`Edit preset ${preset.name}`}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
                >
                  <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(preset)}
                  aria-label={`Delete preset ${preset.name}`}
                  className="ml-auto inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--status-error-surface)] hover:text-[var(--status-error)]"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Create / Edit Preset Modal */}
      <ModalDialog
        open={Boolean(editingPreset)}
        title={editingPreset?.id ? 'Edit Voice Preset' : 'Create Voice Preset'}
        onClose={() => setEditingPreset(null)}
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor={nameId}
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              Preset Name
            </label>
            <input
              id={nameId}
              type="text"
              required
              value={formState.name}
              onChange={(e) => setFormState({ ...formState, name: e.target.value })}
              placeholder="e.g., Tech Deep-Dive Narration"
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor={descId}
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              Description
            </label>
            <input
              id={descId}
              type="text"
              value={formState.description}
              onChange={(e) => setFormState({ ...formState, description: e.target.value })}
              placeholder="When to use this narration profile..."
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor={voiceId}
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Preferred Gemini Voice
              </label>
              <select
                id={voiceId}
                value={formState.voice}
                onChange={(e) => setFormState({ ...formState, voice: e.target.value })}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
              >
                {GEMINI_VOICES.map((voice) => (
                  <option key={voice.id} value={voice.id}>
                    {voice.name} — {voice.characteristic}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor={modelId}
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Gemini TTS Model
              </label>
              <select
                id={modelId}
                value={formState.model}
                onChange={(e) => setFormState({ ...formState, model: e.target.value })}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
              >
                {GEMINI_TTS_MODELS.map((model) => (
                  <option key={model.id} value={model.id}>
                    {model.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor={styleId}
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              Narration Style Instructions (<code>speech_metadata.style</code>)
            </label>
            <textarea
              id={styleId}
              rows={3}
              value={formState.style}
              onChange={(e) => setFormState({ ...formState, style: e.target.value })}
              placeholder="e.g., calm, articulate, knowledgeable explainer at a moderate pace"
              className="w-full resize-y rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-3 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setEditingPreset(null)}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-4 py-2 text-xs font-medium text-[var(--text-primary)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[var(--accent-emerald)] px-4 py-2 text-xs font-semibold text-[#0b0d0e]"
            >
              {editingPreset?.id ? 'Save Preset' : 'Create Preset'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete voice preset?"
        message={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.name}"?`
            : ''
        }
        confirmLabel="Delete Preset"
        onConfirm={async () => {
          if (deleteTarget) {
            await onDeletePreset(deleteTarget.id);
            showToast(`Deleted "${deleteTarget.name}"`, 'info');
          }
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmDialog
        open={restoreConfirmOpen}
        title="Restore default presets?"
        message="This will replace the current preset list with the seven default studio presets."
        confirmLabel="Restore Defaults"
        destructive={false}
        onConfirm={async () => {
          await onRestoreDefaults();
          setRestoreConfirmOpen(false);
          showToast('Restored default narration presets', 'success');
        }}
        onCancel={() => setRestoreConfirmOpen(false)}
      />
    </motion.div>
  );
}
