import { useEffect, useId, useRef } from 'react';
import { AlertTriangle } from 'lucide-react';

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = true,
  onConfirm,
  onCancel,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleClose = () => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const result = dialog.returnValue;
    dialog.returnValue = '';

    if (result === 'confirm') {
      onConfirm?.();
    } else {
      onCancel?.();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={descId}
      onClose={handleClose}
      className="shadow-xl"
    >
      <div className="p-6 space-y-5">
        <div className="flex items-start gap-3.5">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${
              destructive
                ? 'border-[var(--status-error)]/30 bg-[var(--status-error-surface)] text-[var(--status-error)]'
                : 'border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-[var(--accent-emerald)]'
            }`}
          >
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <h1 id={titleId} className="text-base font-semibold text-[var(--text-primary)]">
              {title}
            </h1>
            <p id={descId} className="text-sm leading-relaxed text-[var(--text-secondary)]">
              {message}
            </p>
          </div>
        </div>

        <form method="dialog" className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="submit"
            value="cancel"
            autoFocus
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-hover)]"
          >
            {cancelLabel}
          </button>
          <button
            type="submit"
            value="confirm"
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              destructive
                ? 'bg-[var(--status-error)] text-[#0b0d0e] hover:opacity-90'
                : 'bg-[var(--accent-emerald)] text-[#0b0d0e] hover:bg-[var(--accent-emerald-dim)]'
            }`}
          >
            {confirmLabel}
          </button>
        </form>
      </div>
    </dialog>
  );
}
