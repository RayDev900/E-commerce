import { useCallback, useEffect, useState } from "react";
import { Search, Plus, Trash2, Loader2, X } from "lucide-react";

import { PageHeader } from "../../components/admin/PageHeader";
import { StatusBadge } from "../../components/admin/StatusBadge";
import { DataTable } from "../../components/admin/DataTable";
import { ConfirmDialog } from "../../components/admin/ConfirmDialog";
import { useToast } from "../../components/admin/ToastProvider";
import {
  getAllUsers,
  createUserAdmin,
  deleteUserAdmin,
  updateUserRole,
} from "../../services/admin.service";
import { useAuth } from "../../context/AuthContext";

const COLUMNS = [
  { key: "avatar", label: "Usuario", align: "left" },
  { key: "email", label: "Correo", align: "left" },
  { key: "role", label: "Rol", align: "left" },
  { key: "orders", label: "Pedidos", align: "right" },
  { key: "createdAt", label: "Creado", align: "left" },
];

const ROLES = [
  { value: "CUSTOMER", label: "Cliente" },
  { value: "ADMIN", label: "Administrador" },
  { value: "SUPER_ADMIN", label: "Super admin" },
];

const EMPTY_FORM = { name: "", email: "", password: "", role: "CUSTOMER" };

export function AdminUsuarios() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [searchDraft, setSearchDraft] = useState("");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");

  // Crear usuario (drawer)
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Eliminar usuario
  const [userToDelete, setUserToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const isSuperAdmin = user?.role === "SUPER_ADMIN";

  const load = useCallback(async () => {
    setStatus("loading");
    try {
      const data = await getAllUsers({ page, limit, search: search || undefined, role: roleFilter || undefined });
      const payload = data?.data ?? data;
      setUsers(payload?.users ?? []);
      setTotal(payload?.total ?? 0);
      setStatus("ready");
      setError("");
    } catch (err) {
      setError(err?.message || "No se pudieron cargar los usuarios");
      setStatus("error");
    }
  }, [page, limit, search, roleFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const canCreateRole = (role) => role !== "SUPER_ADMIN" || isSuperAdmin;

  const handleRoleChange = async (id, newRole) => {
    const target = users.find((u) => u.id === id);
    if (!target || target.role === newRole) return;
    try {
      await updateUserRole(id, newRole);
      toast({ message: `Rol de ${target.name} actualizado a ${ROLES.find((r) => r.value === newRole)?.label ?? newRole}`, tone: "success" });
      setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, role: newRole } : u)));
    } catch (err) {
      toast({ message: err?.message || "No se pudo cambiar el rol", tone: "danger" });
    }
  };

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setFormError("");
    setCreateOpen(true);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setFormError("");

    const name = form.name.trim();
    const email = form.email.trim();
    if (name.length < 3) return setFormError("El nombre debe tener al menos 3 caracteres");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return setFormError("Escribe un correo válido");
    if (form.password.length < 8) return setFormError("La contraseña debe tener al menos 8 caracteres");
    if (!canCreateRole(form.role)) return setFormError("Solo un SUPER_ADMIN puede crear un SUPER_ADMIN");

    setSubmitting(true);
    try {
      const res = await createUserAdmin({ name, email, password: form.password, role: form.role });
      toast({ message: `Usuario ${res?.data?.name ?? name} creado`, tone: "success" });
      setCreateOpen(false);
      setPage(1);
      await load();
    } catch (err) {
      setFormError(err?.message || "No se pudo crear el usuario");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!userToDelete) return;
    const target = userToDelete;
    setDeleting(true);
    try {
      await deleteUserAdmin(target.id);
      toast({ message: `Usuario ${target.name} eliminado`, tone: "success" });
      setUserToDelete(null);
      setUsers((prev) => prev.filter((u) => u.id !== target.id));
      setTotal((t) => Math.max(0, t - 1));
    } catch (err) {
      toast({ message: err?.message || "No se pudo eliminar el usuario", tone: "danger" });
    } finally {
      setDeleting(false);
    }
  };

  const initials = (name = "") =>
    name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "U";

  if (status === "loading") {
    return (
      <div className="bg-light p-6 lg:p-8">
        <PageHeader title="Usuarios" description="Gestión de cuentas de la tienda" />
        <div className="grid gap-5 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="rounded-2xl border border-border bg-surface p-6 animate-pulse">
              <div className="h-10 w-10 rounded-full bg-border/50" />
              <p className="mt-2 h-4 bg-border/50" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="bg-light p-6 lg:p-8">
        <PageHeader title="Usuarios" />
        <div className="rounded-2xl border border-danger/30 bg-danger/5 p-8 text-center" role="alert">
          <p className="text-sm text-danger">{error}</p>
          <button
            onClick={load}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-hover"
          >
            Reintentar
          </button>
        </div>
      </div>
    );
  }

  const rows = users.map((u) => {
    const isSelf = u.id === user?.id;
    return {
      id: u.id,
      name: u.name,
      avatar: (
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 font-bold text-primary">
            {initials(u.name)}
          </div>
          <div>
            <p className="font-medium text-ink">{u.name}{isSelf && <span className="ml-2 text-xs font-semibold text-muted">(tú)</span>}</p>
            <p className="text-xs text-muted">{u.email}</p>
          </div>
        </div>
      ),
      email: u.email,
      role: (
        <div className="flex items-center gap-2">
          <StatusBadge status={u.role} />
          <select
            value={u.role}
            disabled={isSelf}
            onChange={(e) => handleRoleChange(u.id, e.target.value)}
            aria-label={`Cambiar rol de ${u.name}`}
            title={isSelf ? "No puedes cambiar tu propio rol" : "Cambiar rol"}
            className="h-8 rounded-lg border border-border bg-surface px-2 text-xs font-semibold text-ink focus:border-primary focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
          >
            {ROLES.map((r) => (
              <option key={r.value} value={r.value} disabled={r.value === "SUPER_ADMIN" && !isSuperAdmin}>
                {r.label}
              </option>
            ))}
          </select>
        </div>
      ),
      orders: u._count?.orders ?? 0,
      createdAt: u.createdAt ? new Date(u.createdAt).toLocaleDateString("es-DO") : "—",
    };
  });

  return (
    <div className="bg-light p-6 lg:p-8">
      <PageHeader
        title="Usuarios"
        description="Gestiona las cuentas de clientes y administradores de la tienda"
      />

      {/* Filtros y crear */}
      <div className="rounded-2xl border border-border bg-surface p-6 mb-8">
        <div className="grid gap-4 sm:grid-cols-4">
          <div className="flex items-center gap-3 sm:col-span-2">
            <Search size={18} className="text-muted" />
            <input
              type="text"
              placeholder="Nombre o correo..."
              value={searchDraft}
              onChange={(e) => setSearchDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { setPage(1); setSearch(searchDraft.trim()); } }}
              aria-label="Buscar usuarios"
              className="h-11 w-full rounded-xl border border-border bg-surface px-4 text-ink placeholder:text-muted focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/20"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => { setPage(1); setRoleFilter(e.target.value); }}
            aria-label="Filtrar por rol"
            className="h-11 rounded-xl border border-border bg-surface px-4 text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          >
            <option value="">Todos los roles</option>
            {ROLES.map((r) => (
              <option key={r.value} value={r.value}>{r.label}</option>
            ))}
          </select>
          <div className="flex items-center gap-2">
            <button
              onClick={() => { setPage(1); setSearch(searchDraft.trim()); }}
              className="flex h-11 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-white transition hover:bg-primary-hover"
            >
              <Search size={16} /> Filtrar
            </button>
            <button
              onClick={openCreate}
              className="flex h-11 items-center gap-2 rounded-lg border border-border bg-light px-4 text-sm font-semibold text-ink transition hover:border-primary hover:text-primary"
            >
              <Plus size={16} /> Crear usuario
            </button>
          </div>
        </div>
      </div>

      {/* Tabla */}
      <DataTable
        columns={COLUMNS}
        rows={rows}
        status={status}
        error={error}
        total={total}
        page={page}
        pageSize={limit}
        onPageChange={setPage}
        rowActions={[
          {
            label: "Eliminar",
            icon: <Trash2 size={16} />,
            onClick: (r) => setUserToDelete(users.find((u) => u.id === r.id) ?? null),
          },
        ]}
        emptyMessage="No se encontraron usuarios"
      />

      {/* Paginación */}
      {Math.ceil(total / limit) > 1 && (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="rounded-lg border border-border bg-surface px-4 py-2 font-medium text-ink transition disabled:cursor-not-allowed disabled:opacity-50"
          >
            Anterior
          </button>
          <span className="px-2 text-sm text-muted">Página {page} de {Math.ceil(total / limit)}</span>
          <button
            onClick={() => setPage((p) => Math.min(Math.ceil(total / limit), p + 1))}
            disabled={page === Math.ceil(total / limit)}
            className="rounded-lg border border-border bg-surface px-4 py-2 font-medium text-ink transition disabled:cursor-not-allowed disabled:opacity-50"
          >
            Siguiente
          </button>
        </div>
      )}

      {/* Drawer: crear usuario */}
      {createOpen && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center" role="dialog" aria-modal="true" aria-label="Crear usuario">
          <div className="absolute inset-0 bg-black/60" onClick={() => setCreateOpen(false)} aria-hidden="true" />
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-border bg-surface shadow-2xl">
            <div className="flex items-center justify-between border-b border-border px-6 py-4">
              <h3 className="text-lg font-extrabold tracking-tight text-ink">Crear usuario</h3>
              <button type="button" onClick={() => setCreateOpen(false)} aria-label="Cerrar" className="rounded-lg p-2 text-slate-400 transition hover:bg-light hover:text-ink">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleCreate} noValidate className="space-y-4 px-6 py-5">
              <div>
                <label htmlFor="new-name" className="mb-1.5 block text-sm font-semibold text-ink">Nombre</label>
                <input id="new-name" name="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Nombre completo" autoComplete="off" className="h-11 w-full rounded-xl border border-border bg-surface px-4 text-ink placeholder:text-muted focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/20" />
              </div>
              <div>
                <label htmlFor="new-email" className="mb-1.5 block text-sm font-semibold text-ink">Correo</label>
                <input id="new-email" name="email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="correo@ejemplo.com" autoComplete="off" className="h-11 w-full rounded-xl border border-border bg-surface px-4 text-ink placeholder:text-muted focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/20" />
              </div>
              <div>
                <label htmlFor="new-password" className="mb-1.5 block text-sm font-semibold text-ink">Contraseña</label>
                <input id="new-password" name="password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Mínimo 8 caracteres" autoComplete="new-password" className="h-11 w-full rounded-xl border border-border bg-surface px-4 text-ink placeholder:text-muted focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/20" />
              </div>
              <div>
                <label htmlFor="new-role" className="mb-1.5 block text-sm font-semibold text-ink">Rol</label>
                <select id="new-role" name="role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="h-11 w-full rounded-xl border border-border bg-surface px-4 text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20">
                  {ROLES.map((r) => (
                    <option key={r.value} value={r.value} disabled={r.value === "SUPER_ADMIN" && !isSuperAdmin}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>

              {formError && (
                <p className="rounded-lg border border-danger/30 bg-danger/5 p-3 text-sm text-danger" role="alert">{formError}</p>
              )}

              <div className="flex justify-end gap-3 pt-1">
                <button type="button" onClick={() => setCreateOpen(false)} className="rounded-lg border border-border bg-surface px-5 py-2.5 text-sm font-semibold text-ink transition hover:bg-light">
                  Cancelar
                </button>
                <button type="submit" disabled={submitting} className="rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-hover disabled:opacity-60">
                  {submitting ? <span className="inline-flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> Creando...</span> : "Crear usuario"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmación de borrado */}
      <ConfirmDialog
        open={Boolean(userToDelete)}
        title="Eliminar usuario"
        description={userToDelete ? `Se eliminará la cuenta de ${userToDelete.name} (${userToDelete.email}). Esta acción no se puede deshacer.` : ""}
        confirmLabel={deleting ? "Eliminando..." : "Eliminar usuario"}
        onConfirm={handleDelete}
        onCancel={() => setUserToDelete(null)}
      />
    </div>
  );
}
