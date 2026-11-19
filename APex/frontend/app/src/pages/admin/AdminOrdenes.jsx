import { useCallback, useEffect, useState } from "react";
import { Search, ArrowRight, Truck, Package } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

import { PageHeader } from "../../components/admin/PageHeader";
import { StatusBadge } from "../../components/admin/StatusBadge";
import { DataTable } from "../../components/admin/DataTable";
import { getAllOrdersAdmin } from "../../services/admin.service";

const fmtMoney = (n) => new Intl.NumberFormat("es-DO", { style: "currency", currency: "DOP" }).format(n);

const COLUMNS = [
  { key: "number", label: "Número", align: "left" },
  { key: "customer", label: "Cliente", align: "left" },
  { key: "status", label: "Estado", align: "left" },
  { key: "deliveryType", label: "Entrega", align: "left" },
  { key: "total", label: "Total", align: "right" },
  { key: "date", label: "Fecha", align: "left" },
];

export function AdminOrdenes() {
  const [orders, setOrders] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [statusFilter, setStatusFilter] = useState("");
  const [searchDraft, setSearchDraft] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const load = useCallback(async () => {
    setStatus("loading");
    try {
      const data = await getAllOrdersAdmin({
        page,
        limit,
        status: statusFilter || undefined,
        search: search || undefined,
      });
      const payload = data?.data ?? data;
      setOrders(payload?.orders ?? []);
      setTotal(payload?.total ?? 0);
      setStatus("ready");
      setError("");
    } catch (err) {
      setError(err?.message || "No se pudieron cargar las órdenes");
      setStatus("error");
    }
  }, [page, limit, statusFilter, search]);

  useEffect(() => {
    load();
  }, [load]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  if (status === "loading") {
    return (
      <div className="bg-light p-6 lg:p-8">
        <PageHeader title="Órdenes" description="Gestión de pedidos de la tienda" />
        <div className="grid gap-5 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="rounded-2xl border border-border bg-surface p-6 animate-pulse">
              <p className="text-sm text-muted">Cargando orden...</p>
              <div className="mt-2 h-8 bg-border/50" />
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
        <PageHeader title="Órdenes" />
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

  const rows = orders.map((o) => ({
    id: o.id,
    number: (
      <Link to={`/admin/ordenes/${o.id}`} className="font-semibold text-primary hover:underline">
        #{o.orderNumber}
      </Link>
    ),
    customer: o.user?.name ?? "Cliente",
    status: <StatusBadge status={o.status} />,
    deliveryType: o.deliveryType === "DELIVERY" ? (
      <span className="flex items-center gap-2 text-xs text-muted">
        <Truck size={14} className="text-accent" /> Domicilio
      </span>
    ) : (
      <span className="flex items-center gap-2 text-xs text-muted">
        <Package size={14} className="text-tech" /> Tienda
      </span>
    ),
    total: Number(o.total),
    date: o.createdAt ? new Date(o.createdAt).toLocaleDateString("es-DO") : "—",
  }));

  return (
    <div className="bg-light p-6 lg:p-8">
      <PageHeader
        title="Órdenes"
        description="Gestiona los pedidos de los clientes y su estado de entrega"
        action="/admin/ordenes/nueva"
        actionLabel="Nueva orden"
      />

      {/* Filtros */}
      <div className="rounded-2xl border border-border bg-surface p-6 mb-8">
        <div className="grid gap-4 sm:grid-cols-4">
          <div className="flex items-center gap-3">
            <Search size={18} className="text-muted" />
            <input
              type="text"
              placeholder="N.º de orden, nombre o email del cliente..."
              value={searchDraft}
              onChange={(e) => setSearchDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { setPage(1); setSearch(searchDraft.trim()); } }}
              aria-label="Buscar órdenes"
              className="h-11 w-full rounded-xl border border-border bg-surface px-4 text-ink placeholder:text-muted focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/20 disabled:cursor-not-allowed disabled:bg-light"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-11 w-full rounded-xl border border-border bg-surface px-4 text-ink placeholder:text-muted focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/20 disabled:cursor-not-allowed disabled:bg-light"
          >
            <option value="">Todos los estados</option>
            <option value="PENDING">Pendiente</option>
            <option value="PAID">Pagado</option>
            <option value="PREPARING">En preparación</option>
            <option value="READY_OR_SHIPPED">Listo / Enviado</option>
            <option value="DELIVERED">Entregado</option>
            <option value="CANCELLED">Cancelado</option>
          </select>
          <div className="col-span-3 sm:col-span-2 md:col-span-1">
            <button
              onClick={() => { setPage(1); setSearch(searchDraft.trim()); }}
              className="flex items-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary-hover"
            >
              <Search size={16} /> Filtrar
            </button>
          </div>
        </div>
      </div>

      {/* Tarjetas resumen */}
      <div className="grid gap-4 sm:grid-cols-4 mb-8">
        <div className="rounded-2xl border border-border bg-surface p-5">
          <p className="text-sm text-muted">Total órdenes</p>
          <p className="text-3xl font-extrabold tabular-nums">{total}</p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-5">
          <p className="text-sm text-muted">Pendientes</p>
          <p className="text-3xl font-extrabold tabular-nums text-warning">
            {orders.filter((o) => o.status === "PENDING").length}
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-5">
          <p className="text-sm text-muted">Entregadas</p>
          <p className="text-3xl font-extrabold tabular-nums text-success">
            {orders.filter((o) => o.status === "DELIVERED").length}
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-5">
          <p className="text-sm text-muted">Ingresos</p>
          <p className="text-3xl font-extrabold tabular-nums text-success">
            {fmtMoney(orders.reduce((s, o) => s + Number(o.total || 0), 0))}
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
            label: "Ver detalle",
            icon: <ArrowRight size={14} />,
            onClick: (r) => navigate(`/admin/ordenes/${r.id}`),
          },
        ]}
        emptyMessage="No se encontraron órdenes"
        emptyActionLabel="Crear una orden"
        emptyAction={() => navigate("/admin/ordenes/nueva")}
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
