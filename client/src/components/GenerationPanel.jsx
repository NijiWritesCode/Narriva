import { CheckCircle2, Info, Loader2, Sparkles, Square, XCircle } from 'lucide-react';

export function GenerationPanel({
  status,
  statusMessage,
  errorMessage,
  isGenerating,
  canGenerate,
  onGenerate,
  onCancel,
}) {
  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">
          Speech Synthesis
        </h2>
        <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
          {isGenerating ? 'Processing' : status === 'success' ? 'Complete' : 'Ready'}
        </span>
      </div>

      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={onGenerate}
          disabled={isGenerating || !canGenerate}
          className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--accent-emerald)] px-4 py-2.5 text-sm font-semibold text-[#0b0d0e] transition-colors hover:bg-[var(--accent-emerald-dim)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isGenerating ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Generating Speech...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Generate Speech
            </>
          )}
        </button>

        {isGenerating && (
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-3.5 py-2.5 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-hover)]"
          >
            <Square className="h-3.5 w-3.5 fill-current text-[var(--status-error)]" aria-hidden="true" />
            Cancel
          </button>
        )}
      </div>

      {status === 'error' && errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-[var(--status-error)]/40 bg-[var(--status-error-surface)] p-3 text-xs text-[var(--status-error)]"
        >
          <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      )}

      {status === 'success' && statusMessage && (
        <div className="flex items-start gap-2.5 rounded-lg border border-[var(--accent-emerald)]/35 bg-[var(--accent-emerald-surface)] p-3 text-xs text-[var(--accent-emerald)]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{statusMessage}</span>
        </div>
      )}

      {status === 'info' && statusMessage && (
        <div className="flex items-start gap-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-3 text-xs text-[var(--text-secondary)]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-emerald)]" aria-hidden="true" />
          <span>{statusMessage}</span>
        </div>
      )}
    </div>
  );
}
