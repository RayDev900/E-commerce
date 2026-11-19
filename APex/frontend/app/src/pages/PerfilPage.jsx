import { useEffect, useId, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Heart,
  LayoutGrid,
  Loader2,
  LogOut,
  MapPin,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Settings,
  Star,
  Trash2,
  User,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { useFavorites } from "../context/FavoritesContext";
import { ProductCard, featured, fmt } from "./landing/ProductSection";
import {
  createAddress,
  deleteAddress,
  getAddresses,
  getOrderById,
  getOrders,
  normalizeAddress,
  normalizeOrder,
  setDefaultAddress,
  toArray,
  updateAddress,
  updateProfile as apiUpdateProfile,
  changePassword as apiChangePassword,
} from "../services/profile";

/* ------------------------------------------------------------------ */
/*  Constantes                                                         */
/* ------------------------------------------------------------------ */

const TABS = [
  { id: "resumen", label: "Resumen", icon: LayoutGrid, c: "var(--color-primary, #2563eb)" },
  { id: "pedidos", label: "Mis pedidos", icon: Package, c: "var(--color-accent, #f97316)" },
  { id: "favoritos", label: "Favoritos", icon: Heart, c: "var(--color-sale, #e11d48)" },
  { id: "direcciones", label: "Direcciones", icon: MapPin, c: "var(--color-gaming, #7c3aed)" },
  { id: "cuenta", label: "Cuenta y seguridad", icon: Settings, c: "var(--color-eco, #10b981)" },
];

const STATUS = {
  pending: { label: "Pendiente", c: "var(--color-warning, #eab308)" },
  processing: { label: "En preparación", c: "var(--color-primary, #2563eb)" },
  shipped: { label: "En camino", c: "var(--color-accent, #f97316)" },
  delivered: { label: "Entregado", c: "var(--color-success, #16a34a)" },
  cancelled: { label: "Cancelado", c: "var(--color-danger, #dc2626)" },
};

const EMPTY_ADDRESS = {
  label: "Casa",
  recipient: "",
  phone: "",
  street: "",
  sector: "",
  city: "",
  province: "",
  reference: "",
  isDefault: false,
};
const dateFmt = new Intl.DateTimeFormat("es-DO", { day: "numeric", month: "long", year: "numeric" });

/* ------------------------------------------------------------------ */
/*  Utilidades                                                         */
/* ------------------------------------------------------------------ */

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function useCountUp(target, duration = 1100) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (prefersReducedMotion() || target === 0) {
      setValue(target);
      return;
    }
    let raf;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min((now - start) / duration, 1);
      setValue(Math.round(target * (1 - Math.pow(1 - t, 3))));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return value;
}

// Carga un recurso de la API: { data, status: loading|ready|error, error, reload }
function useResource(load) {
  const [state, setState] = useState({ status: "loading", data: [], error: "" });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let ignore = false;
    setState((s) => ({ ...s, status: "loading" }));
    load()
      .then((data) => !ignore && setState({ status: "ready", data, error: "" }))
      .catch((err) => !ignore && setState({ status: "error", data: [], error: err?.message || "Error en la petición" }));
    return () => {
      ignore = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick]);

  return { ...state, reload: () => setTick((t) => t + 1) };
}

const initialsOf = (name = "") =>
  name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "U";

/* ------------------------------------------------------------------ */
/*  Piezas pequeñas                                                    */
/* ------------------------------------------------------------------ */

function Avatar({ user, size = 96 }) {
  return (
    <div className="pf-ring relative shrink-0 rounded-full p-[3px]" style={{ width: size, height: size }}>
      <div className="grid h-full w-full place-items-center overflow-hidden rounded-full bg-dark-surface">
        {user.avatar ? (
          <img src={user.avatar} alt="" className="h-full w-full object-cover" />
        ) : (
          <span
            className="grid h-full w-full place-items-center font-extrabold text-white"
            style={{
              fontSize: size * 0.34,
              background: "linear-gradient(135deg, var(--color-primary, #2563eb), var(--color-gaming, #7c3aed))",
            }}
          >
            {initialsOf(user.name)}
          </span>
        )}
      </div>
    </div>
  );
}

const card = "rounded-2xl border border-border bg-surface";
const inputBase =
  "h-12 w-full rounded-xl border bg-surface px-4 text-ink placeholder:text-muted transition focus:outline-none focus:ring-4 disabled:cursor-not-allowed disabled:bg-light disabled:text-muted";
const inputState = (error) =>
  error ? "border-danger/60 focus:border-danger focus:ring-danger/15" : "border-border focus:border-primary focus:ring-primary/15";

function TextField({ label, error, type = "text", hint, ...props }) {
  const id = useId();
  const [show, setShow] = useState(false);
  const isPassword = type === "password";
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-ink">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={isPassword && show ? "text" : type}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`${inputBase} ${isPassword ? "pr-12" : ""} ${inputState(error)}`}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? "Ocultar contraseña" : "Mostrar contraseña"}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-2 text-muted transition hover:text-ink"
          >
            {show ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-xs text-danger">
          {error}
        </p>
      ) : (
        hint && <p className="mt-1.5 text-xs text-muted">{hint}</p>
      )}
    </div>
  );
}

function Notice({ tone = "success", children }) {
  const ok = tone === "success";
  return (
    <div
      role={ok ? "status" : "alert"}
      className={`pf-pop flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm ${
        ok ? "border-success/30 bg-success/8 text-success" : "border-danger/30 bg-danger/5 text-danger"
      }`}
    >
      {ok ? <Check size={18} className="mt-0.5 shrink-0" /> : <AlertCircle size={18} className="mt-0.5 shrink-0" />}
      <span>{children}</span>
    </div>
  );
}

function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <div className="rounded-2xl border border-dashed border-border bg-surface px-6 py-14 text-center">
      <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-light text-muted">
        <Icon size={26} strokeWidth={1.5} />
      </span>
      <p className="mt-4 font-bold">{title}</p>
      <p className="mx-auto mt-1 max-w-sm text-sm text-muted">{text}</p>
      {action}
    </div>
  );
}

function PanelTitle({ children, aside }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-2xl font-extrabold tracking-tight">{children}</h2>
      {aside}
    </div>
  );
}

function ResourceError({ message, onRetry }) {
  return (
    <div className="space-y-4 rounded-2xl border border-danger/30 bg-danger/5 p-6">
      <Notice tone="error">{message}</Notice>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-hover"
      >
        <RefreshCw size={16} /> Reintentar
      </button>
    </div>
  );
}

function ListSkeleton({ rows = 3 }) {
  return (
    <div className="animate-pulse space-y-4" aria-hidden>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-24 rounded-2xl bg-border/50" />
      ))}
    </div>
  );
}

function StatusChip({ status }) {
  const s = STATUS[status] ?? { label: status || "—", c: "var(--color-muted, #64748b)" };
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold"
      style={{ background: `color-mix(in oklab, ${s.c} 14%, white)`, color: `color-mix(in oklab, ${s.c} 70%, black)` }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: s.c }} />
      {s.label}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/*  Resumen                                                            */
/* ------------------------------------------------------------------ */

function StatCard({ label, value, c, to, loading }) {
  const n = useCountUp(value);
  return (
    <Link
      to={to}
      style={{ "--c": c }}
      className="pf-stat group block rounded-2xl border border-border bg-surface p-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <p className="text-4xl font-extrabold tabular-nums" style={{ color: "color-mix(in oklab, var(--c) 78%, black)" }}>
        {loading ? "–" : n}
      </p>
      <p className="mt-1 flex items-center justify-between text-sm text-muted">
        {label}
        <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
      </p>
      <span className="mt-4 block h-1 rounded-full" style={{ background: "color-mix(in oklab, var(--c) 22%, white)" }}>
        <span className="block h-full w-1/3 rounded-full transition-all duration-500 group-hover:w-full" style={{ background: "var(--c)" }} />
      </span>
    </Link>
  );
}

function ResumenPanel({ user, orders, addresses }) {
  const { count: favCount } = useFavorites();
  const first = user.name.split(" ")[0];
  const last = orders.data[0];
  const quick = [
    { to: "/catalogo", label: "Seguir comprando", c: "var(--color-primary, #2563eb)" },
    { to: "/catalogo?oferta=1", label: "Ver ofertas", c: "var(--color-sale, #e11d48)" },
    { to: "/contact?asunto=pc-a-medida", label: "Armar mi PC a medida", c: "var(--color-gaming, #7c3aed)" },
    { to: "/contact#faq", label: "Ayuda y preguntas", c: "var(--color-eco, #10b981)" },
  ];

  return (
    <>
      <PanelTitle>Hola, {first}</PanelTitle>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Pedidos" value={orders.data.length} loading={orders.status === "loading"} c="var(--color-accent, #f97316)" to="?tab=pedidos" />
        <StatCard label="Favoritos" value={favCount} c="var(--color-sale, #e11d48)" to="?tab=favoritos" />
        <StatCard label="Direcciones" value={addresses.data.length} loading={addresses.status === "loading"} c="var(--color-gaming, #7c3aed)" to="?tab=direcciones" />
      </div>

      {last && (
        <div className={`${card} mt-6 flex flex-wrap items-center justify-between gap-4 p-5`}>
          <div>
            <p className="text-xs text-muted">Último pedido</p>
            <p className="font-bold">#{last.number}</p>
            <p className="text-sm text-muted">{last.createdAt ? dateFmt.format(new Date(last.createdAt)) : ""}</p>
          </div>
          <StatusChip status={last.status} />
          <p className="text-xl font-extrabold tabular-nums">${fmt(last.total)}</p>
        </div>
      )}

      <h3 className="mb-4 mt-10 text-lg font-extrabold">Accesos rápidos</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        {quick.map((q) => (
          <Link
            key={q.label}
            to={q.to}
            style={{ "--c": q.c }}
            className="pf-stat group flex items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-4 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <span className="flex items-center gap-3">
              <span className="h-8 w-1.5 rounded-full" style={{ background: "var(--c)" }} />
              {q.label}
            </span>
            <ArrowRight size={18} className="text-muted transition-transform group-hover:translate-x-1" />
          </Link>
        ))}
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  Pedidos (GET /orders y GET /orders/:id al abrir cada uno)          */
/* ------------------------------------------------------------------ */

function OrderRow({ order }) {
  const [items, setItems] = useState(order.items);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Si la lista no trae los productos, se piden al abrir el pedido
  const handleToggle = async (e) => {
    const opened = e.currentTarget.open;
    if (!opened || items.length > 0 || loading) return;
    setLoading(true);
    setError("");
    try {
      const data = await getOrderById(order.id);
      setItems(normalizeOrder(data?.order ?? data?.data ?? data).items);
    } catch (err) {
      setError(err?.message || "No se pudo cargar el detalle");
    } finally {
      setLoading(false);
    }
  };

  return (
    <details onToggle={handleToggle} className={`${card} group p-5 open:shadow-lg open:shadow-ink/5`}>
      <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-4 [&::-webkit-details-marker]:hidden">
        <span>
          <span className="block font-bold">#{order.number}</span>
          <span className="block text-sm text-muted">{order.createdAt ? dateFmt.format(new Date(order.createdAt)) : ""}</span>
        </span>
        <StatusChip status={order.status} />
        <span className="text-lg font-extrabold tabular-nums">${fmt(order.total)}</span>
      </summary>

      <div className="mt-4 border-t border-border pt-2">
        {loading && (
          <p className="flex items-center gap-2 py-3 text-sm text-muted">
            <Loader2 size={16} className="animate-spin" /> Cargando detalle...
          </p>
        )}
        {error && <p className="py-3 text-sm text-danger">{error}</p>}
        {items.length > 0 && (
          <ul className="divide-y divide-border">
            {items.map((it, i) => (
              <li key={i} className="flex items-center justify-between gap-4 py-3 text-sm">
                <span className="min-w-0 truncate">
                  {it.name} <span className="text-muted">x{it.qty}</span>
                </span>
                <span className="font-semibold tabular-nums">${fmt(it.price * it.qty)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </details>
  );
}

function PedidosPanel({ orders }) {
  return (
    <>
      <PanelTitle>Mis pedidos</PanelTitle>
      {orders.status === "loading" && <ListSkeleton />}
      {orders.status === "error" && <ResourceError message={orders.error} onRetry={orders.reload} />}
      {orders.status === "ready" &&
        (orders.data.length === 0 ? (
          <EmptyState
            icon={Package}
            title="Aún no tienes pedidos"
            text="Cuando compres, aquí verás el estado de cada pedido y su historial."
            action={
              <Link to="/catalogo" className="mt-6 inline-flex rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-white transition hover:bg-primary-hover">
                Explorar el catálogo
              </Link>
            }
          />
        ) : (
          <ul className="space-y-4">
            {orders.data.map((o) => (
              <li key={o.id}>
                <OrderRow order={o} />
              </li>
            ))}
          </ul>
        ))}
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  Favoritos (contexto compartido, sincronizado con /favorites)       */
/* ------------------------------------------------------------------ */

function FavoritosPanel({ onAddToCart }) {
  const { items } = useFavorites();
  // Los productos de ejemplo se guardan sin su ilustración: se recupera por id
  const products = items.map((p) => featured.find((f) => f.id === p.id) ?? p);

  return (
    <>
      <PanelTitle>Favoritos</PanelTitle>
      {products.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="Todavía no guardas favoritos"
          text="Toca el corazón en cualquier producto para guardarlo aquí y comprarlo cuando quieras."
          action={
            <Link to="/catalogo" className="mt-6 inline-flex rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-white transition hover:bg-primary-hover">
              Descubrir productos
            </Link>
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {products.map((p, i) => (
            <ProductCard key={p.id} product={p} index={i} wished onToggleWish={() => {}} onAdd={onAddToCart} />
          ))}
        </div>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  Direcciones (GET/POST/PUT/DELETE /addresses y PATCH …/default)     */
/* ------------------------------------------------------------------ */

// Solo envía los campos opcionales que tienen valor (al editar, también los vacíos para poder limpiarlos)
const buildPayload = (f, isEdit) => {
  const out = { label: f.label, recipient: f.recipient.trim(), street: f.street.trim(), city: f.city.trim() };
  for (const k of ["phone", "sector", "province", "reference"]) {
    const v = f[k].trim();
    if (v || isEdit) out[k] = v;
  }
  if (f.isDefault) out.isDefault = true;
  return out;
};

function DireccionesPanel({ resource }) {
  const { data: addresses, status, error, reload } = resource;
  const [editing, setEditing] = useState(null); // null | "new" | id
  const [form, setForm] = useState(EMPTY_ADDRESS);
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [confirmId, setConfirmId] = useState(null);
  const [actionError, setActionError] = useState("");

  const errors = {
    recipient: form.recipient.trim().length < 2 ? "Escribe quién recibe (mínimo 2 caracteres)" : "",
    street: form.street.trim().length < 2 ? "Escribe la calle y el número" : "",
    city: form.city.trim().length < 2 ? "Escribe la ciudad" : "",
  };
  const invalid = Object.values(errors).some(Boolean);

  const startNew = () => {
    setForm({ ...EMPTY_ADDRESS, isDefault: addresses.length === 0 });
    setTouched(false);
    setFormError("");
    setEditing("new");
  };
  const startEdit = (a) => {
    setForm({ ...EMPTY_ADDRESS, ...a });
    setTouched(false);
    setFormError("");
    setEditing(a.id);
  };
  const set = (f) => (e) => setForm((s) => ({ ...s, [f]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  const save = async (e) => {
    e.preventDefault();
    setTouched(true);
    if (invalid || saving) return;
    setSaving(true);
    setFormError("");
    try {
      if (editing === "new") {
        await createAddress(buildPayload(form, false));
      } else {
        const wasDefault = addresses.find((a) => a.id === editing)?.isDefault;
        await updateAddress(editing, buildPayload(form, true));
        if (form.isDefault && !wasDefault) await setDefaultAddress(editing);
      }
      setEditing(null);
      reload();
    } catch (err) {
      setFormError(err?.message || "No se pudo guardar la dirección");
    } finally {
      setSaving(false);
    }
  };

  const runAction = async (id, fn) => {
    setBusyId(id);
    setActionError("");
    try {
      await fn();
      reload();
    } catch (err) {
      setActionError(err?.message || "No se pudo completar la acción");
    } finally {
      setBusyId(null);
      setConfirmId(null);
    }
  };

  return (
    <>
      <PanelTitle
        aside={
          editing === null &&
          status === "ready" && (
            <button
              type="button"
              onClick={startNew}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-hover"
            >
              <Plus size={16} /> Agregar dirección
            </button>
          )
        }
      >
        Direcciones
      </PanelTitle>

      {editing !== null && (
        <form onSubmit={save} noValidate className={`${card} pf-pop mb-6 space-y-5 p-6`}>
          <h3 className="text-lg font-extrabold">{editing === "new" ? "Nueva dirección" : "Editar dirección"}</h3>
          {formError && <Notice tone="error">{formError}</Notice>}

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="addr-label" className="mb-1.5 block text-sm font-semibold">
                Etiqueta
              </label>
              <select id="addr-label" value={form.label} onChange={set("label")} className={`${inputBase} ${inputState("")}`}>
                {["Casa", "Trabajo", "Otro"].map((l) => (
                  <option key={l}>{l}</option>
                ))}
              </select>
            </div>
            <TextField label="Quién recibe" value={form.recipient} onChange={set("recipient")} error={touched ? errors.recipient : ""} autoComplete="name" />
            <TextField label="Teléfono (opcional)" value={form.phone} onChange={set("phone")} autoComplete="tel" inputMode="tel" />
            <TextField label="Calle y número" value={form.street} onChange={set("street")} error={touched ? errors.street : ""} autoComplete="street-address" />
            <TextField label="Sector (opcional)" value={form.sector} onChange={set("sector")} />
            <TextField label="Ciudad" value={form.city} onChange={set("city")} error={touched ? errors.city : ""} />
            <TextField label="Provincia (opcional)" value={form.province} onChange={set("province")} />
          </div>
          <TextField label="Referencia (opcional)" value={form.reference} onChange={set("reference")} hint="Ejemplo: portón negro, frente al colmado." />

          <label className="flex cursor-pointer items-center gap-3 text-sm">
            <input type="checkbox" checked={form.isDefault} onChange={set("isDefault")} className="h-5 w-5 rounded accent-primary" />
            Usar como dirección predeterminada
          </label>

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-white transition hover:bg-primary-hover disabled:opacity-70"
            >
              {saving && <Loader2 size={16} className="animate-spin" />}
              Guardar dirección
            </button>
            <button type="button" onClick={() => setEditing(null)} className="rounded-lg border border-border px-6 py-3 text-sm font-semibold transition hover:bg-light">
              Cancelar
            </button>
          </div>
        </form>
      )}

      {actionError && (
        <div className="mb-4">
          <Notice tone="error">{actionError}</Notice>
        </div>
      )}

      {status === "loading" && <ListSkeleton rows={2} />}
      {status === "error" && <ResourceError message={error} onRetry={reload} />}

      {status === "ready" &&
        (addresses.length === 0 && editing === null ? (
          <EmptyState
            icon={MapPin}
            title="No tienes direcciones guardadas"
            text="Guarda una dirección para que el envío sea más rápido al finalizar tu compra."
          />
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2">
            {addresses.map((a) => {
              const busy = busyId === a.id;
              return (
                <li key={a.id} className={`${card} p-5 ${busy ? "opacity-60" : ""}`}>
                  <div className="flex items-start justify-between gap-3">
                    <p className="flex items-center gap-2 font-bold">
                      <MapPin size={18} className="text-gaming" /> {a.label}
                    </p>
                    {a.isDefault && (
                      <span
                        className="rounded-full bg-gaming/12 px-2.5 py-1 text-xs font-bold"
                        style={{ color: "color-mix(in oklab, var(--color-gaming, #7c3aed) 75%, black)" }}
                      >
                        Predeterminada
                      </span>
                    )}
                  </div>
                  <p className="mt-3 text-sm font-semibold">{a.recipient}</p>
                  <p className="text-sm text-muted">{a.street}</p>
                  <p className="text-sm text-muted">{[a.sector, a.city, a.province].filter(Boolean).join(", ")}</p>
                  {a.phone && <p className="text-sm text-muted">{a.phone}</p>}
                  {a.reference && <p className="mt-1 text-xs text-muted">{a.reference}</p>}

                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => startEdit(a)}
                      disabled={busy}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3.5 py-2 text-sm font-semibold transition hover:bg-light disabled:opacity-60"
                    >
                      <Pencil size={15} /> Editar
                    </button>
                    {!a.isDefault && (
                      <button
                        type="button"
                        onClick={() => runAction(a.id, () => setDefaultAddress(a.id))}
                        disabled={busy}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3.5 py-2 text-sm font-semibold transition hover:bg-light disabled:opacity-60"
                      >
                        {busy ? <Loader2 size={15} className="animate-spin" /> : <Star size={15} />} Predeterminada
                      </button>
                    )}
                    {confirmId === a.id ? (
                      <span className="inline-flex items-center gap-2 text-sm">
                        <button
                          type="button"
                          onClick={() => runAction(a.id, () => deleteAddress(a.id))}
                          className="rounded-lg bg-danger px-3.5 py-2 font-semibold text-white transition hover:brightness-110"
                        >
                          Sí, eliminar
                        </button>
                        <button type="button" onClick={() => setConfirmId(null)} className="rounded-lg px-2 py-2 font-semibold text-muted hover:text-ink">
                          No
                        </button>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmId(a.id)}
                        disabled={busy}
                        aria-label={`Eliminar dirección ${a.label}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3.5 py-2 text-sm font-semibold text-danger transition hover:border-danger/40 hover:bg-danger/5 disabled:opacity-60"
                      >
                        <Trash2 size={15} /> Eliminar
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        ))}
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  Cuenta y seguridad (sin endpoints todavía: ver props de la página) */
/* ------------------------------------------------------------------ */

function CuentaPanel({ user, onUpdateProfile, onChangePassword }) {
  const [data, setData] = useState({ name: user.name, phone: user.phone ?? "" });
  const [dataStatus, setDataStatus] = useState({ state: "idle", message: "" });
  const [dataTouched, setDataTouched] = useState(false);
  const nameError = data.name.trim().length < 2 ? "Escribe tu nombre" : "";

  const saveData = async (e) => {
    e.preventDefault();
    setDataTouched(true);
    if (nameError) return;
    setDataStatus({ state: "loading", message: "" });
    try {
      await onUpdateProfile({ name: data.name.trim(), phone: data.phone.trim() });
      setDataStatus({ state: "ok", message: "Tus datos se guardaron." });
    } catch (err) {
      setDataStatus({ state: "error", message: err?.message || "No se pudieron guardar los datos." });
    }
  };

  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [pwTouched, setPwTouched] = useState(false);
  const [pwStatus, setPwStatus] = useState({ state: "idle", message: "" });
  const pwErrors = {
    current: pw.current ? "" : "Ingresa tu contraseña actual",
    next: pw.next.length < 8 ? "Usa al menos 8 caracteres" : pw.next === pw.current ? "Debe ser distinta a la actual" : "",
    confirm: pw.confirm !== pw.next ? "Las contraseñas no coinciden" : "",
  };

  const savePassword = async (e) => {
    e.preventDefault();
    setPwTouched(true);
    if (Object.values(pwErrors).some(Boolean)) return;
    setPwStatus({ state: "loading", message: "" });
    try {
      await onChangePassword({ currentPassword: pw.current, newPassword: pw.next });
      setPw({ current: "", next: "", confirm: "" });
      setPwTouched(false);
      setPwStatus({ state: "ok", message: "Tu contraseña se actualizó." });
    } catch (err) {
      setPwStatus({ state: "error", message: err?.message || "No se pudo cambiar la contraseña." });
    }
  };

  const submitBtn = (loading, text) => (
    <button
      type="submit"
      disabled={loading}
      className="inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-white transition hover:bg-primary-hover active:translate-y-px disabled:opacity-70"
    >
      {loading && <Loader2 size={16} className="animate-spin" />}
      {text}
    </button>
  );

  return (
    <>
      <PanelTitle>Cuenta y seguridad</PanelTitle>

      <div className="grid gap-6 xl:grid-cols-2">
        <form onSubmit={saveData} noValidate className={`${card} space-y-5 p-6`}>
          <h3 className="text-lg font-extrabold">Datos personales</h3>
          {dataStatus.state === "ok" && <Notice>{dataStatus.message}</Notice>}
          {dataStatus.state === "error" && <Notice tone="error">{dataStatus.message}</Notice>}
          <TextField label="Nombre" value={data.name} onChange={(e) => setData((d) => ({ ...d, name: e.target.value }))} error={dataTouched ? nameError : ""} autoComplete="name" />
          <TextField label="Correo electrónico" value={user.email} disabled hint="El correo no se puede cambiar desde aquí." />
          <TextField label="Teléfono" value={data.phone} onChange={(e) => setData((d) => ({ ...d, phone: e.target.value }))} autoComplete="tel" inputMode="tel" placeholder="+1 (809) 000-0000" />
          {submitBtn(dataStatus.state === "loading", "Guardar cambios")}
        </form>

        <form onSubmit={savePassword} noValidate className={`${card} space-y-5 p-6`}>
          <h3 className="text-lg font-extrabold">Cambiar contraseña</h3>
          {pwStatus.state === "ok" && <Notice>{pwStatus.message}</Notice>}
          {pwStatus.state === "error" && <Notice tone="error">{pwStatus.message}</Notice>}
          <TextField label="Contraseña actual" type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw((s) => ({ ...s, current: e.target.value }))} error={pwTouched ? pwErrors.current : ""} />
          <TextField label="Nueva contraseña" type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw((s) => ({ ...s, next: e.target.value }))} error={pwTouched ? pwErrors.next : ""} hint="Mínimo 8 caracteres." />
          <TextField label="Confirmar nueva contraseña" type="password" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw((s) => ({ ...s, confirm: e.target.value }))} error={pwTouched ? pwErrors.confirm : ""} />
          {submitBtn(pwStatus.state === "loading", "Actualizar contraseña")}
        </form>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  Vista del perfil                                                   */
/* ------------------------------------------------------------------ */

function ProfileView({ user, onAddToCart, onUpdateProfile, onChangePassword, onLogout }) {
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((t) => t.id === params.get("tab")) ? params.get("tab") : "resumen";
  const [loggingOut, setLoggingOut] = useState(false);

  // Se cargan una vez al entrar: alimentan el resumen y los paneles
  const orders = useResource(async () =>
    toArray(await getOrders(), "orders")
      .map(normalizeOrder)
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
  );
  const addresses = useResource(async () =>
    toArray(await getAddresses(), "addresses")
      .map(normalizeAddress)
      .sort((a, b) => Number(b.isDefault) - Number(a.isDefault))
  );

  const goTab = (id) => setParams(id === "resumen" ? {} : { tab: id });
  const active = TABS.find((t) => t.id === tab);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await onLogout();
    } finally {
      setLoggingOut(false);
    }
  };

  const since = user.createdAt ? dateFmt.format(new Date(user.createdAt)) : null;

  return (
    <>
      <header className="relative overflow-hidden bg-dark text-white">
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(45% 80% at 0% 0%, rgba(37,99,235,.3), transparent 70%), radial-gradient(40% 70% at 100% 100%, rgba(34,211,238,.16), transparent 70%)",
          }}
        />
        <div className="relative mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-5 px-6 py-10 sm:py-14">
          <Avatar user={user} />
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-3xl font-extrabold tracking-tight sm:text-4xl flex items-center gap-3">
              {user.name}
              {user.role === "ADMIN" || user.role === "SUPER_ADMIN" ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-0.5 text-xs font-bold text-white shadow-lg shadow-primary/40">
                  <User size={12} className="mt-0.5" /> {user.role === "SUPER_ADMIN" ? "Super Admin" : "Administrador"}
                </span>
              ) : null}
            </h1>
            <p className="mt-1 truncate text-slate-400">{user.email}</p>
            {since && <p className="mt-2 text-sm text-slate-500">Miembro desde {since}</p>}
            {user.role === "ADMIN" || user.role === "SUPER_ADMIN" ? (
              <p className="mt-2 text-sm text-primary font-semibold">
                <Link to="/admin" className="hover:underline">
                  Acceder al panel de administración
                </Link>
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="inline-flex items-center gap-2 rounded-lg border border-white/20 px-5 py-2.5 text-sm font-semibold transition hover:border-rose-400/60 hover:text-rose-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tech disabled:opacity-60"
          >
            {loggingOut ? <Loader2 size={16} className="animate-spin" /> : <LogOut size={16} />}
            Cerrar sesión
          </button>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-8 px-6 py-10 lg:grid-cols-[16rem_1fr] lg:py-14">
        <nav aria-label="Secciones del perfil" className="-mx-6 overflow-x-auto px-6 lg:mx-0 lg:overflow-visible lg:px-0">
          <div role="tablist" aria-orientation="vertical" className="flex gap-2 lg:sticky lg:top-28 lg:flex-col">
            {TABS.map(({ id, label, icon: Icon, c }) => {
              const on = id === tab;
              return (
                <button
                  key={id}
                  role="tab"
                  aria-selected={on}
                  aria-controls="perfil-panel"
                  type="button"
                  onClick={() => goTab(id)}
                  style={{ "--c": c }}
                  className={`flex shrink-0 items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                    on ? "bg-surface shadow-md shadow-ink/5" : "text-muted hover:bg-surface/70 hover:text-ink"
                  }`}
                >
                  <span
                    className="grid h-9 w-9 place-items-center rounded-lg transition"
                    style={
                      on
                        ? { background: "var(--c)", color: "#fff" }
                        : { background: "color-mix(in oklab, var(--c) 14%, white)", color: "color-mix(in oklab, var(--c) 75%, black)" }
                    }
                  >
                    <Icon size={18} />
                  </span>
                  <span className={on ? "text-ink" : ""}>{label}</span>
                </button>
              );
            })}
          </div>
        </nav>

        <section id="perfil-panel" role="tabpanel" aria-label={active.label} key={tab} className="pf-rise min-w-0">
          {tab === "resumen" && <ResumenPanel user={user} orders={orders} addresses={addresses} />}
          {tab === "pedidos" && <PedidosPanel orders={orders} />}
          {tab === "favoritos" && <FavoritosPanel onAddToCart={onAddToCart} />}
          {tab === "direcciones" && <DireccionesPanel resource={addresses} />}
          {tab === "cuenta" && <CuentaPanel user={user} onUpdateProfile={onUpdateProfile} onChangePassword={onChangePassword} />}
        </section>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  Página                                                             */
/*  Ruta: <Route path="/perfil" element={<PerfilPage />} />            */
/*  Conectado a la API: direcciones, pedidos, favoritos, datos y       */
/*  contraseña (PATCH /profile/me y PATCH /profile/password).          */
/* ------------------------------------------------------------------ */

export default function PerfilPage({ onAddToCart = () => {}, onUpdateProfile, onChangePassword }) {
  const { user, status, signOut, updateUser } = useAuth();
  const navigate = useNavigate();

  const handleUpdateProfile = async (patch) => {
    if (onUpdateProfile) return onUpdateProfile(patch);
    const data = await apiUpdateProfile(patch);
    updateUser(data?.data ?? data);
    return data;
  };
  const handleChangePassword = (payload) =>
    onChangePassword ? onChangePassword(payload) : apiChangePassword(payload);

  const handleLogout = async () => {
    await signOut();
    navigate("/", { replace: true });
  };

  return (
    <main className="min-h-[70vh] bg-light text-ink" style={{ fontFamily: "'Sora', system-ui, sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800&display=swap');
        .pf-ring { background: conic-gradient(from var(--a, 0deg), var(--color-tech, #22d3ee), var(--color-primary, #2563eb), var(--color-gaming, #7c3aed), var(--color-accent, #f97316), var(--color-tech, #22d3ee)); animation: pf-spin 6s linear infinite; }
        .pf-stat { transition: transform .28s cubic-bezier(.2,.7,.2,1), border-color .28s, box-shadow .28s; }
        .pf-stat:hover { transform: translateY(-3px); border-color: var(--c); box-shadow: 0 14px 28px -16px color-mix(in oklab, var(--c) 70%, transparent); }
        .pf-rise { animation: pf-rise .5s cubic-bezier(.2,.7,.2,1); }
        .pf-pop { animation: pf-pop .35s cubic-bezier(.2,.7,.2,1); }
        .pr-card { animation: pf-rise .55s cubic-bezier(.2,.7,.2,1) backwards; animation-delay: calc(var(--i) * 60ms); }
        @property --a { syntax: '<angle>'; inherits: false; initial-value: 0deg; }
        @keyframes pf-spin { to { --a: 360deg; } }
        @keyframes pf-rise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
        @keyframes pf-pop { from { opacity: 0; transform: scale(.97); } to { opacity: 1; transform: none; } }
        @media (prefers-reduced-motion: reduce) { .pf-ring, .pf-rise, .pf-pop, .pr-card { animation: none; } .pf-stat { transition: none; } }
      `}</style>

      {status === "loading" && (
        <div className="mx-auto max-w-7xl animate-pulse px-6 py-14" aria-hidden>
          <div className="h-24 rounded-2xl bg-border/50" />
          <div className="mt-8 grid gap-8 lg:grid-cols-[16rem_1fr]">
            <div className="h-64 rounded-2xl bg-border/50" />
            <div className="h-96 rounded-2xl bg-border/50" />
          </div>
        </div>
      )}

      {status === "ready" && !user && (
        <div className="mx-auto max-w-md px-6 py-20 text-center">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-surface text-primary shadow-md shadow-ink/5">
            <User size={30} />
          </span>
          <h1 className="mt-6 text-2xl font-extrabold tracking-tight">Inicia sesión para ver tu perfil</h1>
          <p className="mt-2 text-muted">Ahí encontrarás tus pedidos, favoritos y direcciones.</p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link to="/login?redirect=/perfil" className="rounded-lg bg-primary px-7 py-3 font-semibold text-white transition hover:bg-primary-hover">
              Iniciar sesión
            </Link>
            <Link to="/register?redirect=/perfil" className="rounded-lg border border-border bg-surface px-7 py-3 font-semibold transition hover:bg-white">
              Crear cuenta
            </Link>
          </div>
        </div>
      )}

      {status === "ready" && user && (
        <ProfileView
          key={user.id ?? user.email}
          user={user}
          onAddToCart={onAddToCart}
          onUpdateProfile={handleUpdateProfile}
          onChangePassword={handleChangePassword}
          onLogout={handleLogout}
        />
      )}
    </main>
  );
}