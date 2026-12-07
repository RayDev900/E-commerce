import { useCallback, useEffect, useState } from "react";
import { Search, Star, Trash2, CheckCircle2, EyeOff } from "lucide-react";

import { PageHeader } from "../../components/admin/PageHeader";
import { StatusBadge } from "../../components/admin/StatusBadge";
import { ConfirmDialog } from "../../components/admin/ConfirmDialog";
import { useToast } from "../../components/admin/ToastProvider";
import { getAllReviewsAdmin, approveReview, deleteReviewAdmin } from "../../services/admin.service";

export function AdminResenas() {
  const { toast } = useToast();
  const [reviews, setReviews] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [searchDraft, setSearchDraft] = useState("");
  const [search, setSearch] = useState("");
  const [isApproved, setIsApproved] = useState("");
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");
  const [reviewToDelete, setReviewToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setStatus("loading");
    try {
      const data = await getAllReviewsAdmin({
        page,
        limit,
        isApproved: isApproved === "" ? undefined : isApproved,
        search: search || undefined,
      });
      const payload = data?.data ?? data;
      setReviews(payload?.reviews ?? []);
      setTotal(payload?.total ?? 0);
      setStatus("ready");
      setError("");
    } catch (err) {
      setError(err?.message || "No se pudieron cargar las reseñas");
      setStatus("error");
    }
  }, [page, limit, isApproved, search]);

  useEffect(() => {
    load();
  }, [load]);

  const handleToggle = async (review) => {
    try {
      await approveReview(review.id, !review.isApproved);
      toast({ message: review.isApproved ? "Reseña ocultada" : "Reseña aprobada", tone: "success" });
      setReviews((prev) => prev.map((r) => (r.id === review.id ? { ...r, isApproved: !r.isApproved } : r)));
    } catch (err) {
      toast({ message: err?.message || "No se pudo actualizar la reseña", tone: "danger" });
    }
  };

  const handleDelete = async () => {
    if (!reviewToDelete) return;
    setDeleting(true);
    try {
      await deleteReviewAdmin(reviewToDelete.id);
      toast({ message: "Reseña eliminada exitosamente", tone: "success" });
      setReviewToDelete(null);
      setReviews((prev) => prev.filter((r) => r.id !== reviewToDelete.id));
      setTotal((t) => Math.max(0, t - 1));
    } catch (err) {
      toast({ message: err?.message || "No se pudo eliminar la reseña", tone: "danger" });
    } finally {
      setDeleting(false);
    }
  };

  const renderStars = (rating) =>
    Array.from({ length: 5 }, (_, i) => (
      <Star
        key={i}
        size={14}
        className={i < rating ? "fill-warning text-warning" : "text-border"}
        strokeWidth={1.5}
      />
    ));

  if (status === "loading") {
    return (
      <div className="bg-light p-6 lg:p-8">
        <PageHeader title="Reseñas" description="Moderar y aprobar las reseñas de los clientes" />
        <div className="rounded-2xl border border-border bg-surface p-6 animate-pulse">
          <p className="text-sm text-muted">Cargando reseñas...</p>
          <div className="mt-2 h-8 bg-border/50" />
        </div>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="bg-light p-6 lg:p-8">
        <PageHeader title="Reseñas" />
        <div className="rounded-2xl border border-danger/30 bg-danger/5 p-8 text-center" role="alert">
          <p className="text-sm text-danger">{error}</p>
          <button onClick={load} className="mt-4 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-hover">
            Reintentar
          </button>
        </div>
      </div>
    );
  }

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="bg-light p-6 lg:p-8">
      <PageHeader
        title="Reseñas"
        description="Moderar y aprobar las reseñas de los clientes"
      />

      {/* Filtros */}
      <div className="rounded-2xl border border-border bg-surface p-6 mb-8">
        <div className="grid gap-4 sm:grid-cols-4">
          <div className="flex items-center gap-3 sm:col-span-2">
            <Search size={18} className="text-muted" />
            <input
              type="text"
              placeholder="Buscar por título, producto, cliente o comentario..."
              value={searchDraft}
              onChange={(e) => setSearchDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { setPage(1); setSearch(searchDraft.trim()); } }}
              aria-label="Buscar reseñas"
              className="h-11 w-full rounded-xl border border-border bg-surface px-4 text-ink placeholder:text-muted focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/20"
            />
          </div>
          <select
            value={isApproved}
            onChange={(e) => { setPage(1); setIsApproved(e.target.value); }}
            aria-label="Filtrar por estado"
            className="h-11 rounded-xl border border-border bg-surface px-4 text-ink focus:border-primary focus:outline-none"
          >
            <option value="">Todas</option>
            <option value="true">Aprobadas</option>
            <option value="false">Ocultas / Pendientes</option>
          </select>
          <button
            onClick={() => { setPage(1); setSearch(searchDraft.trim()); }}
            className="flex h-11 items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-white transition hover:bg-primary-hover"
          >
            <Search size={16} /> Filtrar
          </button>
        </div>
      </div>

      {/* Resumen */}
      <div className="grid gap-4 sm:grid-cols-3 mb-8">
        <div className="rounded-2xl border border-border bg-surface p-5">
          <p className="text-sm text-muted">Total reseñas</p>
          <p className="text-3xl font-extrabold tabular-nums">{total}</p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-5">
          <p className="text-sm text-muted">Aprobadas</p>
          <p className="text-3xl font-extrabold tabular-nums text-success">{reviews.filter((r) => r.isApproved).length}</p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-5">
          <p className="text-sm text-muted">Ocultas</p>
          <p className="text-3xl font-extrabold tabular-nums text-warning">{reviews.filter((r) => !r.isApproved).length}</p>
        </div>
      </div>

      {/* Tabla */}
      <div className="overflow-hidden rounded-2xl border border-border bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Reseñas de clientes</caption>
            <thead className="bg-light text-xs font-semibold text-muted">
              <tr>
                <th className="px-4 py-3">Cliente</th>
                <th className="px-4 py-3">Producto</th>
                <th className="px-4 py-3 text-center">Calificación</th>
                <th className="px-4 py-3">Título / Comentario</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {reviews.map((r) => (
                <tr key={r.id} className="hover:bg-light/60 transition-colors">
                  <td className="py-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 font-bold text-primary">
                        {(r.user?.name ?? "?").trim().charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium text-ink">{r.user?.name ?? "Cliente"}</p>
                        <p className="text-xs text-muted">{r.user?.email ?? "—"}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 text-muted">{r.product?.name ?? "—"}</td>
                  <td className="py-4">
                    <div className="flex items-center justify-center gap-0.5" aria-label={`Calificación ${r.rating} de 5`}>
                      {renderStars(r.rating)}
                    </div>
                  </td>
                  <td className="max-w-xs py-4">
                    <p className="font-medium text-ink">{r.title || "Sin título"}</p>
                    <p className="mt-0.5 line-clamp-2 text-xs text-muted" title={r.comment ?? undefined}>{r.comment ?? "Sin comentario"}</p>
                    {r.isVerifiedBuyer && <p className="mt-1 text-[10px] font-bold uppercase tracking-wide text-success">Compra verificada</p>}
                  </td>
                  <td className="py-4">
                    <StatusBadge status={r.isApproved ? "ACTIVE" : "PENDING"} />
                  </td>
                  <td className="py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => handleToggle(r)}
                        className={`flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition ${
                          r.isApproved
                            ? "border-warning/50 text-warning hover:bg-warning/10"
                            : "border-success/50 text-success hover:bg-success/10"
                        }`}
                        title={r.isApproved ? "Ocultar reseña" : "Aprobar reseña"}
                      >
                        {r.isApproved ? <><EyeOff size={14} /> Ocultar</> : <><CheckCircle2 size={14} /> Aprobar</>}
                      </button>
                      <button
                        onClick={() => setReviewToDelete(r)}
                        className="h-9 w-9 rounded-lg border border-border bg-surface text-ink transition hover:border-danger/50 hover:text-danger"
                        aria-label="Eliminar reseña"
                        title="Eliminar reseña"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {reviews.length === 0 && (
                <tr>
                  <td colSpan="6" className="py-12 text-center text-muted">No se encontraron reseñas</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Paginación */}
      {totalPages > 1 && (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="rounded-lg border border-border bg-surface px-4 py-2 font-medium text-ink transition disabled:cursor-not-allowed disabled:opacity-50">
            Anterior
          </button>
          <span className="px-2 text-sm text-muted">Página {page} de {totalPages}</span>
          <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="rounded-lg border border-border bg-surface px-4 py-2 font-medium text-ink transition disabled:cursor-not-allowed disabled:opacity-50">
            Siguiente
          </button>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(reviewToDelete)}
        title="Eliminar reseña"
        description={reviewToDelete?.comment ? `Se eliminará la reseña: “${String(reviewToDelete.comment).slice(0, 90)}${String(reviewToDelete.comment).length > 90 ? "…" : ""}”` : "Se eliminará esta reseña. Esta acción no se puede deshacer."}
        confirmLabel={deleting ? "Eliminando..." : "Eliminar reseña"}
        onConfirm={handleDelete}
        onCancel={() => setReviewToDelete(null)}
      />
    </div>
  );
}
