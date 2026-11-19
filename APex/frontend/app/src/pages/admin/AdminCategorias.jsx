import { useCallback, useEffect, useMemo, useState } from "react";
import { Search, Plus, Trash2, Pencil, Loader2, X } from "lucide-react";

import { PageHeader } from "../../components/admin/PageHeader";
import { StatusBadge } from "../../components/admin/StatusBadge";
import { DataTable } from "../../components/admin/DataTable";
import { ConfirmDialog } from "../../components/admin/ConfirmDialog";
import { useToast } from "../../components/admin/ToastProvider";
import {
  getAllCategoriesAdmin,
  createCategory,
  updateCategory,
  deleteCategory,
} from "../../services/admin.service";

const slugify = (text) =>
  String(text)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

export function AdminCategorias() {
  const { toast } = useToast();
  const [categories, setCategories] = useState([]);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState("all"); // all | active | inactive
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState("create"); // create | edit
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ name: "", slug: "", parentId: "", isActive: true });
  const [slugTouched, setSlugTouched] = useState(false);
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [categoryToDelete, setCategoryToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setStatus("loading");
    try {
      const data = await getAllCategoriesAdmin();
      const list = Array.isArray(data) ? data : data?.data ?? [];
      setCategories(list);
      setStatus("ready");
      setError("");
    } catch (err) {
      setError(err?.message || "No se pudieron cargar las categorías");
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return categories.filter((c) => {
      if (activeFilter === "active" && !c.isActive) return false;
      if (activeFilter === "inactive" && c.isActive) return false;
      if (!q) return true;
      return c.name.toLowerCase().includes(q) || c.slug.toLowerCase().includes(q);
    });
  }, [categories, query, activeFilter]);

  const handleOpenCreate = () => {
    setForm({ name: "", slug: "", parentId: "", isActive: true });
    setSlugTouched(false);
    setFormError("");
    setEditingId(null);
    setDrawerMode("create");
    setDrawerOpen(true);
  };

  const handleOpenEdit = (cat) => {
    setForm({ name: cat.name, slug: cat.slug, parentId: cat.parentId || "", isActive: cat.isActive });
    setSlugTouched(true); // en edición no regenerar el slug
    setFormError("");
    setEditingId(cat.id);
    setDrawerMode("edit");
    setDrawerOpen(true);
  };

  const handleNameChange = (e) => {
    const value = e.target.value;
    setForm((f) => ({
      ...f,
      name: value,
      ...(slugTouched ? {} : { slug: slugify(value) }),
    }));
    setFormError("");
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError("");

    const name = form.name.trim();
    const slug = form.slug.trim();
    if (name.length < 2) return setFormError("El nombre debe tener al menos 2 caracteres");
    if (!slugify(slug)) return setFormError("El slug es requerido");

    setSubmitting(true);
    try {
      const payload = {
        name,
        slug: slugify(slug),
        parentId: form.parentId || null,
        isActive: form.isActive,
      };
      if (drawerMode === "create") {
        await createCategory(payload);
        toast({ message: "Categoría creada exitosamente", tone: "success" });
      } else {
        await updateCategory(editingId, payload);
        toast({ message: "Categoría actualizada exitosamente", tone: "success" });
      }
      setDrawerOpen(false);
      await load();
    } catch (err) {
      setFormError(err?.message || "No se pudo guardar la categoría");
    } finally {
      setSubmitting(false);
    }
  };

  const requestDelete = (cat) => setCategoryToDelete(cat);

  const confirmDelete = async () => {
    const cat = categoryToDelete;
    if (!cat) return;
    setDeleting(true);
    try {
      await deleteCategory(cat.id);
      toast({ message: `Categoría “${cat.name}” eliminada`, tone: "success" });
      setCategoryToDelete(null);
      await load();
    } catch (err) {
      toast({ message: err?.message || "No se pudo eliminar la categoría", tone: "danger" });
      setCategoryToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  if (status === "loading") {
    return (
      <div className="bg-light p-6 lg:p-8">
        <PageHeader title="Categorías" description="Organiza los productos en categorías y subcategorías" />
        <div className="grid gap-5 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-2xl border border-border bg-surface" />
          ))}
        </div>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="bg-light p-6 lg:p-8">
        <PageHeader title="Categorías" />
        <div className="rounded-2xl border border-danger/30 bg-danger/5 p-8 text-center" role="alert">
          <p className="text-sm text-danger">{error}</p>
          <button onClick={load} className="mt-4 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-hover">
            Reintentar
          </button>
        </div>
      </div>
    );
  }

  const COLUMNS = [
    { key: "name", label: "Nombre", align: "left" },
    { key: "slug", label: "Slug", align: "left" },
    { key: "parent", label: "Padre", align: "left" },
    { key: "products", label: "Productos", align: "right" },
    { key: "status", label: "Estado", align: "left" },
  ];

  const rows = filtered.map((cat) => ({
    id: cat.id,
    name: cat.name,
    slug: cat.slug,
    parent: cat.parent?.name ?? "—",
    products: cat._count?.products ?? 0,
    status: <StatusBadge status={cat.isActive ? "ACTIVE" : "INACTIVE"} />,
  }));

  return (
    <div className="bg-light p-6 lg:p-8">
      <PageHeader
        title="Categorías"
        description="Organiza los productos en categorías y subcategorías"
      />

      {/* Filtros */}
      <div className="rounded-2xl border border-border bg-surface p-6 mb-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Search size={18} className="text-muted" />
            <input
              type="text"
              placeholder="Buscar por nombre o slug..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Buscar categorías"
              className="h-11 w-64 rounded-xl border border-border bg-surface px-4 text-ink placeholder:text-muted focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/20"
            />
          </div>
          <div className="flex items-center gap-2">
            <select
              value={activeFilter}
              onChange={(e) => setActiveFilter(e.target.value)}
              aria-label="Filtrar por estado"
              className="h-11 rounded-xl border border-border bg-surface px-4 text-ink focus:border-primary focus:outline-none"
            >
              <option value="all">Todas</option>
              <option value="active">Activas</option>
              <option value="inactive">Inactivas</option>
            </select>
            <button
              type="button"
              onClick={handleOpenCreate}
              className="flex h-11 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-white transition hover:bg-primary-hover"
            >
              <Plus size={16} /> Crear categoría
            </button>
          </div>
        </div>
      </div>

      {/* Resumen */}
      <div className="grid gap-4 sm:grid-cols-3 mb-8">
        <div className="rounded-2xl border border-border bg-surface p-5">
          <p className="text-sm text-muted">Total categorías</p>
          <p className="text-3xl font-extrabold tabular-nums">{categories.length}</p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-5">
          <p className="text-sm text-muted">Activas</p>
          <p className="text-3xl font-extrabold tabular-nums text-success">{categories.filter((c) => c.isActive).length}</p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-5">
          <p className="text-sm text-muted">Con productos</p>
          <p className="text-3xl font-extrabold tabular-nums text-primary">{categories.filter((c) => (c._count?.products ?? 0) > 0).length}</p>
        </div>
      </div>

      {/* Tabla */}
      <DataTable
        columns={COLUMNS}
        rows={rows}
        status="ready"
        error={error}
        total={rows.length}
        page={1}
        pageSize={Math.max(rows.length, 1)}
        onPageChange={() => {}}
        rowActions={[
          { label: "Editar", icon: <Pencil size={16} />, onClick: (r) => handleOpenEdit(categories.find((c) => c.id === r.id)) },
          { label: "Eliminar", icon: <Trash2 size={16} />, onClick: (r) => requestDelete(categories.find((c) => c.id === r.id)) },
        ]}
        emptyMessage="No se encontraron categorías"
      />

      {/* Drawer crear/editar */}
      {drawerOpen && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center" role="dialog" aria-modal="true" aria-label={drawerMode === "create" ? "Nueva categoría" : "Editar categoría"}>
          <div className="absolute inset-0 bg-black/60" onClick={() => setDrawerOpen(false)} aria-hidden="true" />
          <div className="relative z-10 flex max-h-[90vh] w-full max-w-md flex-col rounded-2xl border border-border bg-surface shadow-2xl">
            <div className="flex items-center justify-between border-b border-border px-6 py-4">
              <h3 className="text-lg font-extrabold tracking-tight text-ink">
                {drawerMode === "create" ? "Nueva categoría" : "Editar categoría"}
              </h3>
              <button type="button" onClick={() => setDrawerOpen(false)} aria-label="Cerrar" className="rounded-lg p-2 text-slate-400 transition hover:bg-light hover:text-ink">
                <X size={20} />
              </button>
            </div>
            <form id="category-form" onSubmit={handleSave} noValidate className="space-y-4 overflow-y-auto px-6 py-5">
              <div>
                <label htmlFor="cat-name" className="mb-1.5 block text-sm font-semibold text-ink">Nombre</label>
                <input id="cat-name" name="name" value={form.name} onChange={handleNameChange} placeholder="Ejemplo: Laptops" autoComplete="off" className="h-11 w-full rounded-xl border border-border bg-surface px-4 text-ink placeholder:text-muted focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/20" />
              </div>
              <div>
                <label htmlFor="cat-slug" className="mb-1.5 block text-sm font-semibold text-ink">Slug (URL amigable)</label>
                <input id="cat-slug" name="slug" value={form.slug} onChange={(e) => { setSlugTouched(true); setForm({ ...form, slug: slugify(e.target.value) }); setFormError(""); }} placeholder="ejemplo: laptops" autoComplete="off" className="h-11 w-full rounded-xl border border-border bg-surface px-4 text-ink placeholder:text-muted focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/20" />
              </div>
              <div>
                <label htmlFor="cat-parent" className="mb-1.5 block text-sm font-semibold text-ink">Categoría padre (opcional)</label>
                <select id="cat-parent" name="parentId" value={form.parentId} onChange={(e) => setForm({ ...form, parentId: e.target.value })} className="h-11 w-full rounded-xl border border-border bg-surface px-4 text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20">
                  <option value="">Ninguna (categoría raíz)</option>
                  {categories.filter((c) => c.id !== editingId).map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <label className="flex cursor-pointer items-center gap-3 text-sm text-ink">
                <input type="checkbox" name="isActive" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="h-5 w-5 rounded accent-primary" />
                Categoría activa
              </label>
              {formError && (
                <p className="rounded-lg border border-danger/30 bg-danger/5 p-3 text-sm text-danger" role="alert">{formError}</p>
              )}
            </form>
            <div className="flex justify-end gap-3 border-t border-border px-6 py-4">
              <button type="button" onClick={() => setDrawerOpen(false)} className="rounded-lg border border-border bg-surface px-5 py-2.5 text-sm font-semibold text-ink transition hover:bg-light">
                Cancelar
              </button>
              <button type="submit" form="category-form" disabled={submitting} className="rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-hover disabled:opacity-60">
                {submitting ? <span className="inline-flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> Guardando...</span> : "Guardar categoría"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmar eliminación */}
      <ConfirmDialog
        open={Boolean(categoryToDelete)}
        title="¿Eliminar categoría?"
        description={categoryToDelete ? `Se eliminará “${categoryToDelete.name}”. Esta acción no se puede deshacer.` : ""}
        confirmLabel={deleting ? "Eliminando..." : "Eliminar categoría"}
        onConfirm={confirmDelete}
        onCancel={() => setCategoryToDelete(null)}
      />
    </div>
  );
}
