import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Package,
  ShoppingCart,
  Users,
  CreditCard,
  Loader2,
  AlertCircle,
  RefreshCw,
} from "lucide-react";

import { getDashboardStats } from "../../services/admin.service";

const fmt = (n) => new Intl.NumberFormat("es-DO").format(n);
const fmtMoney = (n) => new Intl.NumberFormat("es-DO", { style: "currency", currency: "DOP" }).format(n);

const card = "rounded-2xl border border-border bg-surface p-5";

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;
    setStatus("loading");
    getDashboardStats()
      .then((data) => {
        if (!ignore) {
          setStats(data.data ?? data);
          setStatus("ready");
        }
      })
      .catch((err) => {
        if (!ignore) {
          setError(err?.message || "No se pudieron cargar las estadísticas");
          setStatus("error");
        }
      });
    return () => {
      ignore = true;
    };
  }, []);

  const statCards = [
    {
      label: "Usuarios",
      value: stats?.totalUsers ?? 0,
      icon: Users,
      color: "var(--color-primary, #2563eb)",
      to: "/admin/usuarios",
    },
    {
      label: "Productos",
      value: stats?.totalProducts ?? 0,
      icon: Package,
      color: "var(--color-accent, #f97316)",
      to: "/admin/productos",
    },
    {
      label: "Órdenes",
      value: stats?.totalOrders ?? 0,
      icon: ShoppingCart,
      color: "var(--color-gaming, #7c3aed)",
      to: "/admin/ordenes",
    },
    {
      label: "Ingresos",
      value: stats?.totalRevenue ?? 0,
      icon: CreditCard,
      color: "var(--color-success, #10b981)",
      to: "/admin/ordenes",
      money: true,
    },
  ];

  if (status === "loading") {
    return (
      <main className="min-h-[70vh] bg-light text-ink px-6 py-20">
        <div className="mx-auto max-w-md text-center">
          <Loader2 size={32} className="mx-auto animate-spin text-primary mb-4" />
          <p className="text-muted">Cargando panel de administración...</p>
        </div>
      </main>
    );
  }

  if (status === "error") {
    return (
      <main className="min-h-[70vh] bg-light text-ink px-6 py-20">
        <div className="mx-auto max-w-md rounded-2xl border border-danger/30 bg-danger/5 p-10 text-center" role="alert">
          <AlertCircle size={40} className="mx-auto text-danger mb-4" />
          <h2 className="text-lg font-bold">Error al cargar el panel</h2>
          <p className="mt-2 text-sm text-muted">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-6 inline-flex rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-white transition hover:bg-primary-hover"
          >
            <RefreshCw size={16} /> Reintentar
          </button>
        </div>
      </main>
    );
  }

  const s = (n) => (n !== 1 ? "s" : "");

  return (
    <main className="min-h-[70vh] bg-light text-ink px-6 py-10 sm:py-14" style={{ fontFamily: "'Sora', system-ui, sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800&display=swap');
      `}</style>

      <div className="mx-auto max-w-7xl">
        <nav aria-label="Ruta" className="mb-6 text-sm text-muted">
          <Link to="/" className="hover:text-primary">Inicio</Link>
          <span className="mx-2">/</span>
          <span className="font-medium text-ink">Panel de Administración</span>
        </nav>

        <h1 className="mb-8 text-3xl font-extrabold tracking-tight">Panel de Administración</h1>

        {/* Estadísticas */}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4 mb-10">
          {statCards.map((card) => (
            <a
              key={card.label}
              href={card.to}
              className={`${card} group relative overflow-hidden`}
            >
              <div className="absolute right-4 top-4 opacity-0 group-hover:opacity-100 transition-opacity">
                <card.icon size={20} className="text-white" />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted">{card.label}</p>
                  <p className="text-3xl font-extrabold tabular-nums">
                    {card.money ? fmtMoney(card.value) : fmt(card.value)}
                  </p>
                </div>
                <div className="h-10 w-10 rounded-xl bg-white/10 flex items-center justify-center backdrop-blur-sm group-hover:bg-white/20 transition-colors">
                  <card.icon size={18} className="text-white" />
                </div>
              </div>
              <div className="mt-4 h-1 w-full rounded-full bg-border/50 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-primary to-tech transition-all duration-700 group-hover:w-3/4"
                  style={{ width: "60%" }}
                />
              </div>
              <span className="mt-2 block text-xs text-muted text-right">
                Ver {card.label.toLowerCase()}{s(card.value)}
                <ArrowRight size={14} className="inline mt-0.5 ml-1 transition-transform group-hover:translate-x-1" />
              </span>
            </a>
          ))}
        </div>

        {/* Órdenes recientes */}
        <div className={`${card} mb-10`}>
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-lg font-bold">Órdenes recientes</h2>
            <Link
              to="/admin/ordenes"
              className="text-sm font-medium text-primary hover:underline"
            >
              Ver todas
              <ArrowRight size={16} className="mt-0.5 ml-1" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="pb-3 text-muted font-semibold">Número</th>
                  <th className="pb-3 text-muted font-semibold">Cliente</th>
                  <th className="pb-3 text-muted font-semibold">Estado</th>
                  <th className="pb-3 text-muted font-semibold text-right">Total</th>
                  <th className="pb-3 text-muted font-semibold">Fecha</th>
                </tr>
              </thead>
              <tbody>
                {(stats?.recentOrders ?? []).map((order) => (
                  <tr key={order.id} className="border-b border-border/50 hover:bg-light/50 transition-colors">
                    <td className="py-3 font-medium">#{order.orderNumber}</td>
                    <td className="py-3 text-ink">
                      {order.user?.name ?? "Cliente"} ({order.user?.email ?? "—"})
                    </td>
                    <td className="py-3">
                      <span
                        className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold"
                        style={{
                          background: `color-mix(in oklab, var(--color-primary, #2563eb) 14%, white)`,
                          color: `color-mix(in oklab, var(--color-primary, #2563eb) 75%, black)`,
                        }}
                      >
                        {order.status}
                      </span>
                    </td>
                    <td className="py-3 text-right font-semibold tabular-nums">${fmtMoney(order.total)}</td>
                    <td className="py-3 text-sm text-muted">
                      {order.createdAt ? new Date(order.createdAt).toLocaleDateString("es-DO") : "—"}
                    </td>
                  </tr>
                ))}
                {(stats?.recentOrders ?? []).length === 0 && (
                  <tr>
                    <td colSpan="5" className="py-8 text-center text-muted">No hay órdenes recientes</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Órdenes por estado */}
        <div className={`${card}`}>
          <h2 className="mb-5 text-lg font-bold">Órdenes por estado</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            {(stats?.ordersByStatus ?? []).map((item) => (
              <div
                key={item.status}
                className={`rounded-xl p-4 flex items-center justify-between gap-3 bg-border/30 ${
                  item.status === "DELIVERED"
                    ? "border border-success/30 bg-success/5"
                    : item.status === "CANCELLED"
                    ? "border border-danger/30 bg-danger/5"
                    : item.status === "PAID"
                    ? "border border-primary/30 bg-primary/5"
                    : ""
                }`}
              >
                <div>
                  <p className="text-sm font-semibold text-ink">{item.status}</p>
                  <p className="text-xs text-muted">{item._count.status} orden{s(item._count.status)}</p>
                </div>
                <span className="text-2xl font-bold tabular-nums">{item._count.status}</span>
              </div>
            ))}
            {(stats?.ordersByStatus ?? []).length === 0 && (
              <div className="col-span-3 py-8 text-center text-muted">Sin datos</div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
