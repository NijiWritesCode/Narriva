import { useId, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Download,
  Edit3,
  Eye,
  Library,
  Play,
  RotateCw,
  Search,
  Trash2,
} from 'lucide-react';
import { AudioPlayer } from '../components/AudioPlayer.jsx';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { ModalDialog } from '../components/ModalDialog.jsx';
import { formatDuration, formatRelativeDate } from '../utils/textStats.js';

export function AudioLibraryPage({
  audioItems,
  loading,
  error,
  onRenameAudio,
  onDeleteAudio,
  onRegenerateInStudio,
  onNavigate,
  showToast,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTrack, setSelectedTrack] = useState(null);
  const [renameTarget, setRenameTarget] = useState(null);
  const [renameTitle, setRenameTitle] = useState('');
  const [scriptPreviewTarget, setScriptPreviewTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const searchId = useId();
  const renameInputId = useId();

  const filteredAudio = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return audioItems;
    return audioItems.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.voice.toLowerCase().includes(q) ||
        item.scriptText.toLowerCase().includes(q)
    );
  }, [audioItems, searchQuery]);

  const handlePlayItem = (item) => {
    setSelectedTrack({
      id: item.id,
      title: item.title,
      voice: item.voice,
      model: item.model,
      format: item.format || 'wav',
      durationSeconds: item.durationSeconds || 0,
      blob: item.audioBlob,
    });
  };

  const handleDownloadItem = (item) => {
    if (!(item.audioBlob instanceof Blob)) {
      showToast('Audio binary data is unavailable for this item', 'error');
      return;
    }
    const url = URL.createObjectURL(item.audioBlob);
    const link = document.createElement('a');
    link.href = url;
    const safeName = (item.title || 'narriva-audio')
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-')
      .replace(/^-|-$/g, '');
    link.download = `${safeName || 'narriva-audio'}.${item.format || 'wav'}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleRenameSubmit = async (e) => {
    e.preventDefault();
    if (!renameTarget) return;
    await onRenameAudio(renameTarget.id, renameTitle);
    if (selectedTrack?.id === renameTarget.id) {
      setSelectedTrack((prev) => (prev ? { ...prev, title: renameTitle.trim() || prev.title } : null));
    }
    showToast('Audio title updated', 'success');
    setRenameTarget(null);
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
            Audio Library
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Listen to, download, inspect, or regenerate saved Gemini TTS audio stored locally in IndexedDB.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('studio')}
          className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-panel)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-hover)]"
        >
          Back to Studio
        </button>
      </div>

      {selectedTrack && <AudioPlayer track={selectedTrack} />}

      <div className="relative max-w-md">
        <label htmlFor={searchId} className="visually-hidden">
          Search saved audio
        </label>
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
          aria-hidden="true"
        />
        <input
          id={searchId}
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search audio by title, voice, or script..."
          className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-panel)] py-2 pl-9 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
        />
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
        <div className="space-y-3">
          {[1, 2].map((item) => (
            <div
              key={item}
              className="h-24 animate-pulse rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)]"
            />
          ))}
        </div>
      ) : filteredAudio.length === 0 ? (
        <EmptyState
          icon={Library}
          title={searchQuery ? 'No matching audio recordings' : 'Your Audio Library is empty'}
          description={
            searchQuery
              ? `No recordings match "${searchQuery}".`
              : 'Generate speech in the Narration Studio to build your local Audio Library.'
          }
          action={
            !searchQuery && (
              <button
                type="button"
                onClick={() => onNavigate('studio')}
                className="rounded-lg bg-[var(--accent-emerald)] px-4 py-2 text-xs font-semibold text-[#0b0d0e] hover:bg-[var(--accent-emerald-dim)]"
              >
                Open Narration Studio
              </button>
            )
          }
        />
      ) : (
        <div className="space-y-3">
          {filteredAudio.map((item) => (
            <article
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-4"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-sm font-semibold text-[var(--text-primary)]">
                    {item.title}
                  </h2>
                  <span className="rounded border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2 py-0.5 text-[11px] font-medium uppercase text-[var(--accent-emerald)]">
                    {(item.format || 'wav').toUpperCase()}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--text-secondary)]">
                  <span>Voice: {item.voice}</span>
                  <span>•</span>
                  <span>{item.model}</span>
                  <span>•</span>
                  <span className="tabular-nums">{formatDuration(item.durationSeconds)}</span>
                  <span>•</span>
                  <span>{formatRelativeDate(item.createdAt)}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handlePlayItem(item)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-emerald)] px-3 py-1.5 text-xs font-semibold text-[#0b0d0e] hover:bg-[var(--accent-emerald-dim)]"
                >
                  <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  Play
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadItem(item)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-hover)]"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Download
                </button>
                <button
                  type="button"
                  onClick={() => setScriptPreviewTarget(item)}
                  aria-label={`View script for ${item.title}`}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  Script
                </button>
                <button
                  type="button"
                  onClick={() => onRegenerateInStudio(item)}
                  aria-label={`Load ${item.title} in Studio`}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
                >
                  <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Reuse
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRenameTarget(item);
                    setRenameTitle(item.title);
                  }}
                  aria-label={`Rename ${item.title}`}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
                >
                  <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(item)}
                  aria-label={`Delete ${item.title}`}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--status-error-surface)] hover:text-[var(--status-error)]"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Rename Modal */}
      <ModalDialog
        open={Boolean(renameTarget)}
        title="Rename Audio Recording"
        onClose={() => setRenameTarget(null)}
      >
        <form onSubmit={handleRenameSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor={renameInputId}
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              Recording Title
            </label>
            <input
              id={renameInputId}
              type="text"
              required
              value={renameTitle}
              onChange={(e) => setRenameTitle(e.target.value)}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRenameTarget(null)}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-4 py-2 text-xs font-medium text-[var(--text-primary)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[var(--accent-emerald)] px-4 py-2 text-xs font-semibold text-[#0b0d0e]"
            >
              Save Title
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Associated Script Modal */}
      <ModalDialog
        open={Boolean(scriptPreviewTarget)}
        title={scriptPreviewTarget ? `Script — ${scriptPreviewTarget.title}` : 'Script'}
        onClose={() => setScriptPreviewTarget(null)}
        maxWidthClass="max-w-2xl"
      >
        <div className="space-y-4">
          {scriptPreviewTarget?.style && (
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-3 text-xs text-[var(--text-secondary)]">
              <strong className="text-[var(--text-primary)]">Narration style:</strong>{' '}
              {scriptPreviewTarget.style}
            </div>
          )}
          <div className="max-h-80 overflow-y-auto whitespace-pre-wrap rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-4 text-sm leading-relaxed text-[var(--text-primary)]">
            {scriptPreviewTarget?.scriptText || 'No transcript recorded.'}
          </div>
        </div>
      </ModalDialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete audio recording?"
        message={
          deleteTarget
            ? `Permanently remove "${deleteTarget.title}" from your local Audio Library?`
            : ''
        }
        confirmLabel="Delete Audio"
        onConfirm={async () => {
          if (deleteTarget) {
            await onDeleteAudio(deleteTarget.id);
            if (selectedTrack?.id === deleteTarget.id) {
              setSelectedTrack(null);
            }
            showToast(`Deleted "${deleteTarget.title}"`, 'info');
          }
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </motion.div>
  );
}
