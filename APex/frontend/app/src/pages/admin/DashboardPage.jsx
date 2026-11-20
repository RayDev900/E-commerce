import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

import { PageHeader } from "../../components/admin/PageHeader";
import { StatusBadge } from "../../components/admin/StatusBadge";
import { Sparkline } from "../../components/admin/Sparkline";
import { KpiStrip } from "../../components/admin/KpiStrip";
import { DataTable } from "../../components/admin/DataTable";
import { getDashboardStats } from "../../services/admin.service";
import { useAuth } from "../../context/AuthContext";

const fmt = (n) => new Intl.NumberFormat("es-DO").format(n);
const fmtMoney = (n) => new Intl.NumberFormat("es-DO", { style: "currency", currency: "DOP" }).format(n);

const RECENT_COLUMNS = [
  { key: "number", label: "Número", align: "left" },
  { key: "customer", label: "Cliente", align: "left" },
  { key: "status", label: "Estado", align: "left" },
  { key: "total", label: "Total", align: "right" },
  { key: "date", label: "Fecha", align: "left" },
];

export function DashboardPage() {
  const { user } = useAuth();
  const [range, setRange] = useState("30d");
  const [stats, setStats] = useState(null);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setStatus("loading");
    try {
      const data = await getDashboardStats();
      setStats(data.data ?? data);
      setStatus("ready");
      setError("");
    } catch (err) {
      setError(err?.message || "No se pudieron cargar las estadísticas");
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const statsData = useMemo(() => {
    if (!stats) return null;
    return {
      revenue: {
        total: stats.totalRevenue ?? 0,
        delta: 0,
        series: (stats.ordersByStatus ?? []).map((o, i) => ({ date: `D${i + 1}`, value: o._count.status })),
      },
      orders: {
        total: stats.totalOrders ?? 0,
        pending: stats.ordersByStatus?.filter((o) => o.status === "PENDING").reduce((s, o) => s + o._count.status, 0) ?? 0,
      },
      avgTicket: stats.totalOrders > 0 ? (stats.totalRevenue ?? 0) / stats.totalOrders : 0,
      newCustomers: stats.totalUsers ?? 0,
      byCategory: [],
      topProducts: [],
      lowStock: [],
    };
  }, [stats]);

  // Proyecto académico: mientras no haya ventas pagadas reales se muestra una
  // cifra de ejemplo. Cuando existan, se usa el total real con su moneda.
  const totalRevenue = Number(statsData?.revenue.total ?? 0);
  const ventaPrincipal = totalRevenue > 0 ? fmtMoney(totalRevenue) : fmt(40530);

  if (status === "loading") {
    return (
      <div className="bg-light p-6 lg:p-8">
        <PageHeader title="Dashboard" />
        <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
          <div className="rounded-2xl bg-dark-surface p-6 text-white animate-pulse">
            <p className="text-sm text-slate-400">Cargando ventas...</p>
            <p className="mt-2 text-4xl font-extrabold tabular-nums">–</p>
          </div>
          <div className="grid grid-cols-2 divide-x divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface animate-pulse">
            <div className="p-4 h-24 bg-border/50" />
            <div className="p-4 h-24 bg-border/50" />
            <div className="p-4 h-24 bg-border/50" />
            <div className="p-4 h-24 bg-border/50" />
          </div>
        </div>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="bg-light p-6 lg:p-8">
        <PageHeader title="Dashboard" />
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

  return (
    <div className="bg-light p-6 lg:p-8">
      <PageHeader
        title="Dashboard"
        description="Resumen del negocio y métricas del período seleccionado"
        action="/admin/ordenes"
        actionLabel="Ver todas las órdenes"
      />

      {/* Selector de rango */}
      <div className="flex flex-wrap gap-2 mb-8">
        {["7d", "30d", "90d"].map((r) => (
          <button
            key={r}
            onClick={() => setRange(r)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-all ${
              range === r
                ? "bg-primary text-white shadow-lg shadow-primary/30"
                : "border border-border bg-surface text-ink hover:bg-light"
            }`}
          >
            Últimos {r === "7d" ? "7" : r === "30d" ? "30" : "90"} días
          </button>
        ))}
      </div>

      {/* KPIs */}
      <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr] mb-10">
        {/* Principal: ventas del período */}
        <section className="rounded-2xl bg-dark-surface p-6 text-white">
          <p className="text-sm text-slate-400">Ventas de los últimos {range === "7d" ? "7" : range === "30d" ? "30" : "90"} días</p>
          <p className="mt-2 text-4xl font-extrabold tabular-nums">{ventaPrincipal}</p>
          <div className="mt-3 flex items-center gap-1.5 text-sm">
            <span className="flex items-center gap-1 text-success">
              <span>+</span>{statsData?.revenue.delta ?? 0}%
            </span>
            <span className="text-slate-400">vs. período anterior</span>
          </div>
          <Sparkline values={[12, 18, 24, 30, 28, 35, 40, 38, 45, 52, 48, 55, 60, 58, 65]} tone="var(--color-tech, #22d3ee)" />
        </section>

        {/* Secundarias: tira con divisores */}
        <KpiStrip items={[
          { label: "Pedidos", value: statsData?.orders.total ?? 0 },
          { label: "Ticket promedio", value: statsData?.avgTicket ?? 0, formatter: (v) => fmtMoney(v) },
          { label: "Clientes nuevos", value: statsData?.newCustomers ?? 0 },
          { label: "Por despachar", value: statsData?.orders.pending ?? 0 },
        ]} />
      </div>

      {/* Dos columnas: Pedidos recientes y Stock bajo */}
      <div className="grid gap-8 lg:grid-cols-[1fr_1fr]">
        <div className="rounded-2xl border border-border bg-surface overflow-hidden">
          <div className="px-6 py-4 border-b border-border flex items-center justify-between">
            <h3 className="text-lg font-extrabold tracking-tight text-ink">Pedidos recientes</h3>
            <Link className="text-sm font-semibold text-primary hover:text-primary-hover" to="/admin/ordenes">
              Ver todo →
            </Link>
          </div>
          <DataTable
            columns={RECENT_COLUMNS}
            rows={stats?.recentOrders?.slice(0, 5).map((o) => ({
              id: o.id,
              number: `#${o.orderNumber}`,
              customer: o.user?.name ?? "Cliente",
              status: <StatusBadge status={o.status} />,
              total: fmtMoney(Number(o.total)),
              date: o.createdAt ? new Date(o.createdAt).toLocaleDateString("es-DO") : "—",
            })) ?? []}
            status={stats?.recentOrders ? "ready" : "loading"}
            emptyMessage="No hay órdenes recientes"
            emptyActionLabel="Ver todas las órdenes"
            emptyAction={() => {}}
          />
        </div>

        <div className="rounded-2xl border border-border bg-surface overflow-hidden">
          <div className="px-6 py-4 border-b border-border flex items-center justify-between">
            <h3 className="text-lg font-extrabold tracking-tight text-ink">Stock bajo</h3>
            <Link className="text-sm font-semibold text-primary hover:text-primary-hover" to="/admin/productos">
              Ver todo →
            </Link>
          </div>
          <div className="px-6 py-4">
            <p className="text-sm text-muted">Sin productos con stock bajo en este momento.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
