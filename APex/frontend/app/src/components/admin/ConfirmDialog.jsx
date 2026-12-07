export function ConfirmDialog({ open, title, description, confirmLabel, onConfirm, onCancel }) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-desc"
    >
      <div
        onClick={onCancel}
        className="fixed inset-0 z-0 bg-black/60 transition-opacity duration-200"
        aria-hidden="true"
      />
      <div
        className="relative z-10 rounded-2xl bg-surface p-6 max-w-md w-full shadow-xl shadow-ink/10"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 id="confirm-dialog-title" className="text-lg font-extrabold tracking-tight text-ink mb-2">
          {title}
        </h3>
        <p id="confirm-dialog-desc" className="text-sm text-muted mb-6">
          {description}
        </p>
        <div className="flex flex-wrap-reverse justify-end gap-3">
          <button
            onClick={onConfirm}
            className="rounded-lg bg-danger px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-danger-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger"
          >
            {confirmLabel ?? "Eliminar"}
          </button>
          <button
            onClick={onCancel}
            className="rounded-lg border border-border bg-surface px-6 py-2.5 text-sm font-semibold text-ink transition hover:bg-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
}
