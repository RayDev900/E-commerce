import { ChevronLeft, ChevronRight } from "lucide-react";

export function DataTable({
  columns = [],
  rows = [],
  status = "ready", // loading | ready | error
  error = "",
  total = 0,
  page = 1,
  pageSize = 10,
  onPageChange,
  onRetry,
  rowActions,
  emptyMessage = "No se encontraron registros",
  emptyActionLabel,
  emptyAction,
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  if (status === "loading") {
    return (
      <div className="overflow-hidden rounded-2xl border border-border bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-light text-xs font-semibold text-muted">
              <tr>
                {columns.map((col) => (
                  <th key={col.key} scope="col" className="px-4 py-3">
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {Array.from({ length: 8 }).map((_, i) => (
                <tr key={i} className="animate-pulse">
                  {columns.map((col) => (
                    <td key={col.key} className="px-4 py-3.5 h-10 bg-border/50" />
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="rounded-2xl border border-danger/30 bg-danger/5 p-8 text-center" role="alert">
        <p className="text-sm text-danger">{error}</p>
        <button
          onClick={onRetry}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-hover"
        >
          <span>→</span> Reintentar
        </button>
      </div>
    );
  }

  if (!rows || rows.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-surface p-10 text-center">
        <p className="text-sm text-muted">{emptyMessage}</p>
        {emptyAction && emptyActionLabel && (
          <button
            onClick={emptyAction}
            className="mt-6 inline-flex rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-white transition hover:bg-primary-hover"
          >
            {emptyActionLabel}
            <span className="ml-2">→</span>
          </button>
        )}
      </div>
    );
  }

  const prevDisabled = page === 1;
  const nextDisabled = page === totalPages;

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-surface">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Tabla de datos</caption>
          <thead className="bg-light text-xs font-semibold text-muted">
            <tr>
              {columns.map((col) => (
                <th key={col.key} scope="col" className={`px-4 py-3 ${col.align === "right" ? "text-right" : ""}`}>
                  {col.label}
                </th>
              ))}
              {rowActions && <th scope="col" className="px-4 py-3 text-right"><span className="sr-only">Acciones</span></th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((row) => (
              <tr key={row.id} className="hover:bg-light/60 transition-colors">
                {columns.map((col) => {
                  const value = col.render ? col.render(row) : row[col.key];
                  return (
                    <td key={col.key} className={`px-4 py-3.5 ${col.align === "right" ? "text-right tabular-nums" : ""}`}>
                      {typeof value === "number" ? value.toLocaleString("es-DO") : value}
                    </td>
                  );
                })}
                {rowActions && (
                  <td className="px-4 py-3 text-right">
                    {rowActions.map((act, ai) => {
                      const label = typeof act.label === "function" ? act.label(row) : act.label;
                      const icon = typeof act.icon === "function" ? act.icon(row) : act.icon;
                      const variant = typeof act.variant === "function" ? act.variant(row) : act.variant;
                      const baseClasses = "h-9 w-9 rounded-lg flex items-center justify-center text-xs transition";
                      const variantClasses = {
                        danger: "border border-danger bg-danger text-danger hover:bg-danger/10",
                        success: "border border-success bg-success text-success hover:bg-success/10",
                        primary: "border border-primary bg-primary text-white hover:bg-primary/90",
                        default: "border border-border bg-surface text-ink hover:bg-light",
                      };
                      return (
                        <button
                          key={`${ai}-${row.id}`}
                          onClick={() => act.onClick(row)}
                          className={`${baseClasses} ${variantClasses[variant] || variantClasses.default}`}
                          aria-label={`${label} ${row.name || row.id}`}
                        >
                          {icon}
                        </button>
                      );
                    })}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {totalPages > 1 && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 px-4 py-4 border-t border-border">
          <p className="text-sm text-muted">Mostrando {(page - 1) * pageSize + 1}-{Math.min(page * pageSize, total)} de {total}</p>
          <div className="flex gap-1">
            <button
              onClick={() => onPageChange(page - 1)}
              disabled={prevDisabled}
              className={`h-10 min-w-10 place-items-center rounded-lg border px-3 text-sm font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed ${prevDisabled ? "border-border text-muted bg-surface" : "border-border text-ink bg-surface hover:bg-light"}`}
            >
              <ChevronLeft size={18} />
            </button>
            {[...Array(totalPages).keys()].map((n) => {
              const p = n + 1;
              return (
                <button
                  key={p}
                  onClick={() => onPageChange(p)}
                  className={`h-10 min-w-10 place-items-center rounded-lg border px-3 text-sm font-semibold transition ${p === page ? "border-ink bg-ink text-white" : "border-border text-ink bg-surface hover:bg-light"}`}
                >
                  {p}
                </button>
              );
            })}
            <button
              onClick={() => onPageChange(page + 1)}
              disabled={nextDisabled}
              className={`h-10 min-w-10 place-items-center rounded-lg border px-3 text-sm font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed ${nextDisabled ? "border-border text-muted bg-surface" : "border-border text-ink bg-surface hover:bg-light"}`}
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
