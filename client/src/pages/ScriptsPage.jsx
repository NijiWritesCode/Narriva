import { useId, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  Copy,
  Edit3,
  FileText,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { ModalDialog } from '../components/ModalDialog.jsx';
import { formatRelativeDate, getTextStats } from '../utils/textStats.js';

export function ScriptsPage({
  scripts,
  loading,
  error,
  speakingRateWpm,
  onSaveScript,
  onDuplicateScript,
  onDeleteScript,
  onOpenInStudio,
  showToast,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [editingScript, setEditingScript] = useState(null);
  const [formTitle, setFormTitle] = useState('');
  const [formContent, setFormContent] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const searchId = useId();
  const modalTitleId = useId();
  const modalContentId = useId();

  const filteredScripts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return scripts;
    return scripts.filter(
      (s) =>
        s.title.toLowerCase().includes(q) || s.content.toLowerCase().includes(q)
    );
  }, [scripts, searchQuery]);

  const openCreateModal = () => {
    setEditingScript({ id: null });
    setFormTitle('');
    setFormContent('');
  };

  const openEditModal = (script) => {
    setEditingScript(script);
    setFormTitle(script.title);
    setFormContent(script.content);
  };

  const handleSubmitModal = async (e) => {
    e.preventDefault();
    if (!formContent.trim()) {
      showToast('Script content cannot be empty', 'error');
      return;
    }

    try {
      await onSaveScript({
        id: editingScript?.id || null,
        title: formTitle.trim() || 'Untitled Script',
        content: formContent,
      });
      showToast(
        editingScript?.id ? 'Script updated' : 'Script created',
        'success'
      );
      setEditingScript(null);
    } catch {
      showToast('Failed to save script', 'error');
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
            My Scripts
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Create, organize, and load narration scripts saved locally in your browser.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-emerald)] px-3.5 py-2 text-xs font-semibold text-[#0b0d0e] transition-colors hover:bg-[var(--accent-emerald-dim)]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          New Script
        </button>
      </div>

      {/* Search bar */}
      <div className="relative max-w-md">
        <label htmlFor={searchId} className="visually-hidden">
          Search saved scripts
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
          placeholder="Search scripts by title or text..."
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
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[1, 2].map((item) => (
            <div
              key={item}
              className="h-40 animate-pulse rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)]"
            />
          ))}
        </div>
      ) : filteredScripts.length === 0 ? (
        <EmptyState
          icon={FileText}
          title={searchQuery ? 'No matching scripts' : 'No saved scripts yet'}
          description={
            searchQuery
              ? `No scripts match "${searchQuery}". Try a different search term.`
              : 'Create a script here or save a draft directly from the Narration Studio.'
          }
          action={
            !searchQuery && (
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-emerald)] px-3.5 py-2 text-xs font-semibold text-[#0b0d0e] hover:bg-[var(--accent-emerald-dim)]"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Create First Script
              </button>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredScripts.map((script) => {
            const stats = getTextStats(script.content, speakingRateWpm);
            return (
              <article
                key={script.id}
                className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-5 space-y-4"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                      {script.title}
                    </h2>
                    <span className="shrink-0 text-[11px] text-[var(--text-muted)]">
                      ~{stats.estimatedFormatted} est.
                    </span>
                  </div>
                  <p className="line-clamp-3 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {script.content}
                  </p>
                </div>

                <div className="space-y-3 border-t border-[var(--border-subtle)] pt-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
                    <span className="tabular-nums">
                      {stats.wordCount.toLocaleString()} words •{' '}
                      {stats.characterCount.toLocaleString()} chars
                    </span>
                    <span>Updated {formatRelativeDate(script.updatedAt)}</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenInStudio(script)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent-emerald-surface)] border border-[var(--accent-emerald)]/35 px-2.5 py-1.5 text-xs font-medium text-[var(--accent-emerald)] hover:bg-[var(--accent-emerald)]/20"
                    >
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      Load in Studio
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(script)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await onDuplicateScript(script);
                        showToast(`Duplicated "${script.title}"`, 'success');
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
                    >
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      Duplicate
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(script)}
                      aria-label={`Delete script ${script.title}`}
                      className="ml-auto inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--status-error-surface)] hover:text-[var(--status-error)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create / Edit Script Modal */}
      <ModalDialog
        open={Boolean(editingScript)}
        title={editingScript?.id ? 'Edit Script' : 'Create New Script'}
        onClose={() => setEditingScript(null)}
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSubmitModal} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor={modalTitleId}
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              Script Title
            </label>
            <input
              id={modalTitleId}
              type="text"
              required
              value={formTitle}
              onChange={(e) => setFormTitle(e.target.value)}
              placeholder="e.g., Episode 14 - History of Deep Sea Cables"
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor={modalContentId}
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              Script Transcript
            </label>
            <textarea
              id={modalContentId}
              rows={9}
              required
              value={formContent}
              onChange={(e) => setFormContent(e.target.value)}
              placeholder="Paste or write your script content..."
              className="w-full resize-y rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-3 text-sm leading-relaxed text-[var(--text-primary)]"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setEditingScript(null)}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-hover)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[var(--accent-emerald)] px-4 py-2 text-xs font-semibold text-[#0b0d0e] hover:bg-[var(--accent-emerald-dim)]"
            >
              {editingScript?.id ? 'Save Changes' : 'Save Script'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete saved script?"
        message={
          deleteTarget
            ? `Are you sure you want to permanently delete "${deleteTarget.title}"?`
            : ''
        }
        confirmLabel="Delete Script"
        onConfirm={async () => {
          if (deleteTarget) {
            await onDeleteScript(deleteTarget.id);
            showToast(`Deleted "${deleteTarget.title}"`, 'info');
          }
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </motion.div>
  );
}
