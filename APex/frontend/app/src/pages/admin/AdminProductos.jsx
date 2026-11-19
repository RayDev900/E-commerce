import { useCallback, useEffect, useState } from "react";
import { Link, Search, ArrowRight, Package, Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { PageHeader } from "../../components/admin/PageHeader";
import { StatusBadge } from "../../components/admin/StatusBadge";
import { DataTable } from "../../components/admin/DataTable";
import { useToast } from "../../components/admin/ToastProvider";
import {
  getAllProductsAdmin,
  toggleProductStatus,
  deleteProduct,
} from "../../services/admin.service";
import { resolveImageUrl } from "../../utils/products";
import { ConfirmDialog } from "../../components/admin/ConfirmDialog";

const COLUMNS = [
  { key: "image", label: "Imagen", align: "left" },
  { key: "name", label: "Producto", align: "left" },
  { key: "sku", label: "SKU", align: "left" },
  { key: "price", label: "Precio", align: "right" },
  { key: "category", label: "Categoría", align: "left" },
  { key: "status", label: "Estado", align: "left" },
];

export function AdminProductos() {
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(12);
  const [search, setSearch] = useState("");
  const [isActive, setIsActive] = useState("");
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");
  const { toast } = useToast();
  const navigate = useNavigate();
  const [productToDelete, setProductToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setStatus("loading");
    try {
      const data = await getAllProductsAdmin({
        page,
        limit,
        search: search || undefined,
        isActive: isActive === "" ? undefined : isActive,
      });
      setProducts(data.products ?? data.data?.products ?? []);
      setTotal(data.total ?? data.data?.total ?? 0);
      setStatus("ready");
      setError("");
    } catch (err) {
      setError(err?.message || "No se pudieron cargar los productos");
      setStatus("error");
    }
  }, [page, limit, search, isActive]);

  useEffect(() => {
    load();
  }, [load]);

  const handleToggle = async (id, currentActive) => {
    try {
      await toggleProductStatus(id);
      await load();
      toast({
        message: `Producto ${currentActive ? "desactivado" : "activado"}`,
        tone: "success",
      });
    } catch (err) {
      toast({ message: err?.message || "No se pudo cambiar el estado", tone: "danger" });
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / limit));

  const handleDelete = async () => {
    if (!productToDelete) return;
    const target = productToDelete;
    setDeleting(true);
    try {
      await deleteProduct(target.id);
      toast({ message: `“${target.name}” eliminado exitosamente`, tone: "success" });
      setProductToDelete(null);
      await load();
    } catch (err) {
      toast({ message: err?.message || "No se pudo eliminar el producto (puede tener órdenes asociadas)", tone: "danger" });
      setProductToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  if (status === "loading") {
    return (
      <div className="bg-light p-6 lg:p-8">
        <PageHeader title="Productos" description="Gestión del catálogo de productos" />
        <div className="grid gap-5 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="rounded-2xl border border-border bg-surface p-6 animate-pulse">
              <div className="h-12 w-12 rounded-lg bg-border/50" />
              <p className="mt-2 h-4 bg-border/50" />
              <p className="mt-2 h-8 bg-border/50" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="bg-light p-6 lg:p-8">
        <PageHeader title="Productos" />
        <div className="rounded-2xl border border-danger/30 bg-danger/5 p-8 text-center" role="alert">
          <p className="text-sm text-danger">{error}</p>
          <button
            onClick={load}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-hover"
          >
            <span>→</span> Reintentar
          </button>
        </div>
      </div>
    );
  }

  const rows = products.map((p) => ({
    id: p.id,
    image: (
      <div className="flex items-center gap-3">
        {resolveImageUrl(p.images?.[0]?.url) ? (
          <img src={resolveImageUrl(p.images[0].url)} alt={p.name} className="h-10 w-10 rounded-lg object-cover bg-light" />
        ) : (
          <div className="h-10 w-10 rounded-lg bg-light flex items-center justify-center text-slate-400">
            <Package size={14} />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <Link to={`/admin/productos/${p.id}`} className="font-medium text-ink truncate hover:text-primary">
            {p.name}
          </Link>
          <p className="text-xs text-muted truncate">{p.slug}</p>
        </div>
      </div>
    ),
    name: p.name,
    sku: p.sku,
    price: Number(p.price),
    category: p.category?.name ?? "—",
    status: <StatusBadge status={p.isActive ? "ACTIVE" : "INACTIVE"} />,
  }));

  return (
    <div className="bg-light p-6 lg:p-8">
      <PageHeader
        title="Productos"
        description="Gestión del catálogo de productos, precios y disponibilidad"
        action="/admin/productos/nuevo"
        actionLabel="Crear producto"
      />

      {/* Filtros */}
      <div className="rounded-2xl border border-border bg-surface p-6 mb-8">
        <div className="grid gap-4 sm:grid-cols-4">
          <div className="flex items-center gap-3">
            <Search size={18} className="text-muted" />
            <input
              type="text"
              placeholder="Buscar por nombre o SKU..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-11 w-full rounded-xl border border-border bg-surface px-4 text-ink placeholder:text-muted focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/20 disabled:cursor-not-allowed disabled:bg-light"
            />
          </div>
          <select
            value={isActive}
            onChange={(e) => setIsActive(e.target.value)}
            className="h-11 w-full rounded-xl border border-border bg-surface px-4 text-ink placeholder:text-muted focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/20 disabled:cursor-not-allowed disabled:bg-light"
          >
            <option value="">Todos</option>
            <option value="true">Activos</option>
            <option value="false">Inactivos</option>
          </select>
          <div className="col-span-3 sm:col-span-2 md:col-span-1">
            <button
              onClick={load}
              className="flex items-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary-hover"
            >
              <Search size={16} /> Filtrar
            </button>
          </div>
        </div>
      </div>

      {/* Tarjetas resumen */}
      <div className="grid gap-4 sm:grid-cols-3 mb-8">
        <div className="rounded-2xl border border-border bg-surface p-5">
          <p className="text-sm text-muted">Total productos</p>
          <p className="text-3xl font-extrabold tabular-nums">{total}</p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-5">
          <p className="text-sm text-muted">Activos</p>
          <p className="text-3xl font-extrabold tabular-nums text-success">
            {products.filter((p) => p.isActive).length}
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-5">
          <p className="text-sm text-muted">Inactivos</p>
          <p className="text-3xl font-extrabold tabular-nums text-danger">
            {products.filter((p) => !p.isActive).length}
          </p>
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
            label: "Editar",
            icon: <ArrowRight size={14} />,
            onClick: (r) => navigate(`/admin/productos/${r.id}`),
          },
          {
            label: "Eliminar",
            icon: <Trash2 size={16} />,
            onClick: (r) => setProductToDelete(products.find((p) => p.id === r.id) ?? null),
          },
        ]}
        emptyMessage="No se encontraron productos"
        emptyActionLabel="Crear el primer producto"
        emptyAction={() => navigate("/admin/productos/nuevo")}
      />

      {/* Confirmar eliminación */}
      <ConfirmDialog
        open={Boolean(productToDelete)}
        title="Eliminar producto"
        description={productToDelete ? `Se eliminará “${productToDelete.name}” y sus imágenes. Esta acción no se puede deshacer.` : ""}
        confirmLabel={deleting ? "Eliminando..." : "Eliminar producto"}
        onConfirm={handleDelete}
        onCancel={() => setProductToDelete(null)}
      />

      {/* Paginación */}
      {totalPages > 1 && (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="rounded-lg px-4 py-2 border border-border bg-surface text-ink font-medium transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Anterior
          </button>
          <span className="px-2 text-sm text-muted">Página {page} de {totalPages}</span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="rounded-lg px-4 py-2 border border-border bg-surface text-ink font-medium transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Siguiente
          </button>
        </div>
      )}
    </div>
  );
}
