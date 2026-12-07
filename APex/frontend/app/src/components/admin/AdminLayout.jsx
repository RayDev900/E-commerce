import { useState, useEffect } from "react";
import { NavLink, Outlet, useLocation, Link } from "react-router-dom";
import {
  Menu,
  X,
  LayoutDashboard,
  Users,
  Package,
  ShoppingCart,
  Folder,
  MessageCircle,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Store,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { ToastProvider } from "./ToastProvider";

const adminLinks = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, color: "#2563eb" },
  { to: "/admin/usuarios", label: "Usuarios", icon: Users, color: "#22c55e" },
  { to: "/admin/productos", label: "Productos", icon: Package, color: "#22d3ee" },
  { to: "/admin/ordenes", label: "Órdenes", icon: ShoppingCart, color: "#f97316" },
  { to: "/admin/categorias", label: "Categorías", icon: Folder, color: "#a855f7" },
  { to: "/admin/resenas", label: "Reseñas", icon: MessageCircle, color: "#eab308" },
];

export function AdminLayout() {
  const { user, signOut } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  // Estilo compartido por TODOS los enlaces del sidebar para que iconos y
  // textos queden en la misma columna (colapsado: sólo iconos centrados).
  const itemBase =
    "flex items-center gap-3 rounded-lg py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tech";
  const itemPadding = collapsed ? "justify-center px-0" : "px-3";
  const iconWrap = "flex w-6 shrink-0 items-center justify-center";

  const isAdmin = user && (user.role === "ADMIN" || user.role === "SUPER_ADMIN");
  if (!isAdmin) return null;

  const handleSignOut = async () => {
    try {
      await signOut();
      window.location.href = "/login";
    } catch {
      /* la sesión no se pudo cerrar en el servidor; limpiar igualmente en cliente */
    }
  };

  return (
    <div className="flex h-screen bg-light text-ink overflow-hidden" style={{ fontFamily: "'Sora', system-ui, sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800&display=swap');
      `}</style>

      {/* Sidebar */}
      <aside className={"fixed inset-y-0 left-0 z-50 bg-dark text-slate-300 transition-all duration-300 overflow-y-auto print:hidden " + (collapsed ? "w-16" : "w-60") + (mobileOpen ? " translate-x-0" : " -translate-x-full lg:translate-x-0")}>
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-3">
          {!collapsed && (
            <div className="flex items-center gap-2">
              <span className="text-xl font-extrabold tracking-tight text-white">
                AP<span className="text-tech">ex</span>
              </span>
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Admin
              </span>
            </div>
          )}
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? "Expandir sidebar" : "Colapsar sidebar"}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-white/10 hover:text-white"
          >
            {collapsed ? <ChevronRight size={18} className="text-white" /> : <ChevronLeft size={18} className="text-white" />}
          </button>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Cerrar sidebar"
              className="rounded-lg p-2 text-slate-400 transition hover:bg-white/10 hover:text-white lg:hidden"
            >
              <X size={18} className="text-white" />
            </button>
        </div>

        <nav aria-label="Administración" className="flex-1 overflow-y-auto p-2 space-y-1">
          {!collapsed && (
            <div className="px-4 mb-6">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Gestión</p>
            </div>
          )}
          <ul className="space-y-0.5">
            {adminLinks.map(({ to, label, icon: Icon }) => {
              const isActive = pathname === to || pathname.startsWith(to + "/");
              return (
                <li key={to}>
                  <NavLink
                    key={to}
                    to={to}
                    end={to === "/admin"}
                    className={({ isActive: navActive }) =>
                      `${itemBase} ${itemPadding} ${
                        navActive
                          ? "bg-white/10 text-white shadow-[inset_3px_0_0_0_#3b82f6]"
                          : "text-slate-400 hover:bg-white/5 hover:text-white"
                      }`
                    }
                  >
                    <div className={iconWrap}>
                      <Icon size={18} className={isActive ? "text-white" : "text-slate-400"} />
                    </div>
                    {!collapsed && <span>{label}</span>}
                  </NavLink>
                </li>
              );
            })}
          </ul>

          <Link
            to="/"
            title={collapsed ? "Ir a la landing" : undefined}
            className={`mt-2 ${itemBase} ${itemPadding} text-slate-400 hover:bg-white/5 hover:text-white`}
          >
            <div className={iconWrap}>
              <Store size={18} />
            </div>
            {!collapsed && <span>Ir a la landing</span>}
          </Link>

          <div className="mt-2 border-t border-white/10 pt-4">
            <button
              type="button"
              onClick={handleSignOut}
              className={`${itemBase} ${itemPadding} w-full text-rose-400 hover:bg-rose-500/10 hover:text-rose-300`}
            >
              <div className={iconWrap}>
                <LogOut size={18} className="text-white" />
              </div>
              {!collapsed && <span>Cerrar sesión</span>}
            </button>
          </div>
        </nav>
      </aside>

      {/* Fondo oscuro en móvil cuando el sidebar está abierto */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          aria-hidden
          className="fixed inset-0 z-40 bg-black/60 lg:hidden print:hidden"
        />
      )}

      {/* Contenido principal */}
      <div className={"flex-1 overflow-y-auto print:pl-0 " + (collapsed ? "lg:pl-16" : "lg:pl-60")}>
        {/* Topbar */}
        <header className="sticky top-0 z-30 h-16 bg-surface border-b border-border flex items-center justify-between px-4 lg:px-6 print:hidden">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Abrir menú de administración"
              className="rounded-lg p-2 text-ink hover:bg-black/5 lg:hidden"
            >
              <Menu size={20} />
            </button>
            <h1 className="text-lg font-extrabold tracking-tight text-ink">
              Panel de administración
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2">
              <span className="text-xs text-muted">Usuario:</span>
              <span className="text-sm font-medium text-ink">{user?.name ?? "—"}</span>
            </div>
            <span className="rounded bg-primary/10 px-2 py-1 text-xs font-bold text-primary">
              {user?.role}
            </span>
          </div>
        </header>

        {/* Contenido */}
        <main className="flex-1 bg-light p-4 py-6 lg:px-6 lg:py-8" role="main">
          <div className="max-w-7xl mx-auto">
            <ToastProvider>
              <Outlet />
            </ToastProvider>
          </div>
        </main>
      </div>
    </div>
  );
}
