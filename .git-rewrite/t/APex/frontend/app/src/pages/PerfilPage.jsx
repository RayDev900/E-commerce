import { useEffect, useId, useRef, useState } from "react";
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
  Settings,
  Trash2,
  User,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { ProductCard, fmt } from "./landing/ProductSection";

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

const EMPTY_ADDRESS = { label: "Casa", recipient: "", phone: "", street: "", city: "", province: "", notes: "", isDefault: false };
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

function useStoredList(key) {
  const [list, setList] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? [];
    } catch {
      return [];
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(list));
    } catch {
      /* almacenamiento no disponible */
    }
  }, [key, list]);
  return [list, setList];
}

const newId = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()));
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

/* ------------------------------------------------------------------ */
/*  Paneles                                                            */
/* ------------------------------------------------------------------ */

function StatCard({ label, value, c, to }) {
  const n = useCountUp(value);
  return (
    <Link
      to={to}
      style={{ "--c": c }}
      className="pf-stat group block rounded-2xl border border-border bg-surface p-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <p className="text-4xl font-extrabold tabular-nums" style={{ color: "color-mix(in oklab, var(--c) 78%, black)" }}>
        {n}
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

function ResumenPanel({ user, orders, wishlist, addresses }) {
  const first = user.name.split(" ")[0];
  const last = orders[0];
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
        <StatCard label="Pedidos" value={orders.length} c="var(--color-accent, #f97316)" to="?tab=pedidos" />
        <StatCard label="Favoritos" value={wishlist.length} c="var(--color-sale, #e11d48)" to="?tab=favoritos" />
        <StatCard label="Direcciones" value={addresses.length} c="var(--color-gaming, #7c3aed)" to="?tab=direcciones" />
      </div>

      {last && (
        <div className={`${card} mt-6 flex flex-wrap items-center justify-between gap-4 p-5`}>
          <div>
            <p className="text-xs text-muted">Último pedido</p>
            <p className="font-bold">#{last.number ?? last.id}</p>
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

function StatusChip({ status }) {
  const s = STATUS[status] ?? { label: status ?? "—", c: "var(--color-muted, #64748b)" };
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

function PedidosPanel({ orders }) {
  return (
    <>
      <PanelTitle>Mis pedidos</PanelTitle>
      {orders.length === 0 ? (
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
          {orders.map((o) => (
            <li key={o.id}>
              <details className={`${card} group p-5 open:shadow-lg open:shadow-ink/5`}>
                <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-4 [&::-webkit-details-marker]:hidden">
                  <span>
                    <span className="block font-bold">#{o.number ?? o.id}</span>
                    <span className="block text-sm text-muted">{o.createdAt ? dateFmt.format(new Date(o.createdAt)) : ""}</span>
                  </span>
                  <StatusChip status={o.status} />
                  <span className="text-lg font-extrabold tabular-nums">${fmt(o.total)}</span>
                </summary>
                {o.items?.length > 0 && (
                  <ul className="mt-4 divide-y divide-border border-t border-border">
                    {o.items.map((it, i) => (
                      <li key={i} className="flex items-center justify-between gap-4 py-3 text-sm">
                        <span className="min-w-0 truncate">
                          {it.name} <span className="text-muted">x{it.qty}</span>
                        </span>
                        <span className="font-semibold tabular-nums">${fmt(it.price * it.qty)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </details>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function FavoritosPanel({ wishlist, onRemove, onAddToCart }) {
  return (
    <>
      <PanelTitle>Favoritos</PanelTitle>
      {wishlist.length === 0 ? (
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
          {wishlist.map((p, i) => (
            <ProductCard key={p.id} product={p} index={i} wished onToggleWish={onRemove} onAdd={onAddToCart} />
          ))}
        </div>
      )}
    </>
  );
}

function DireccionesPanel({ addresses, setAddresses }) {
  const [editing, setEditing] = useState(null); // null | "new" | id
  const [form, setForm] = useState(EMPTY_ADDRESS);
  const [touched, setTouched] = useState(false);

  const required = ["recipient", "phone", "street", "city", "province"];
  const errors = Object.fromEntries(required.map((f) => [f, form[f].trim() ? "" : "Campo obligatorio"]));
  const invalid = Object.values(errors).some(Boolean);

  const startNew = () => {
    setForm({ ...EMPTY_ADDRESS, isDefault: addresses.length === 0 });
    setTouched(false);
    setEditing("new");
  };
  const startEdit = (a) => {
    setForm(a);
    setTouched(false);
    setEditing(a.id);
  };
  const set = (f) => (e) => setForm((s) => ({ ...s, [f]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  const save = (e) => {
    e.preventDefault();
    setTouched(true);
    if (invalid) return;
    setAddresses((list) => {
      const entry = { ...form, id: editing === "new" ? newId() : editing };
      let next = editing === "new" ? [...list, entry] : list.map((a) => (a.id === editing ? entry : a));
      if (entry.isDefault) next = next.map((a) => ({ ...a, isDefault: a.id === entry.id }));
      if (!next.some((a) => a.isDefault) && next[0]) next[0] = { ...next[0], isDefault: true };
      return next;
    });
    setEditing(null);
  };

  const remove = (id) =>
    setAddresses((list) => {
      const next = list.filter((a) => a.id !== id);
      if (next.length && !next.some((a) => a.isDefault)) next[0] = { ...next[0], isDefault: true };
      return next;
    });

  return (
    <>
      <PanelTitle
        aside={
          editing === null && (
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
            <TextField label="Teléfono" value={form.phone} onChange={set("phone")} error={touched ? errors.phone : ""} autoComplete="tel" inputMode="tel" />
            <TextField label="Calle y número" value={form.street} onChange={set("street")} error={touched ? errors.street : ""} autoComplete="street-address" />
            <TextField label="Sector o ciudad" value={form.city} onChange={set("city")} error={touched ? errors.city : ""} />
            <TextField label="Provincia" value={form.province} onChange={set("province")} error={touched ? errors.province : ""} />
          </div>
          <TextField label="Referencias (opcional)" value={form.notes} onChange={set("notes")} hint="Ejemplo: portón negro, frente al colmado." />
          <label className="flex cursor-pointer items-center gap-3 text-sm">
            <input type="checkbox" checked={form.isDefault} onChange={set("isDefault")} className="h-5 w-5 rounded accent-primary" />
            Usar como dirección predeterminada
          </label>
          <div className="flex flex-wrap gap-3">
            <button type="submit" className="rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-white transition hover:bg-primary-hover">
              Guardar dirección
            </button>
            <button type="button" onClick={() => setEditing(null)} className="rounded-lg border border-border px-6 py-3 text-sm font-semibold transition hover:bg-light">
              Cancelar
            </button>
          </div>
        </form>
      )}

      {addresses.length === 0 && editing === null ? (
        <EmptyState
          icon={MapPin}
          title="No tienes direcciones guardadas"
          text="Guarda una dirección para que el envío sea más rápido al finalizar tu compra."
        />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {addresses.map((a) => (
            <li key={a.id} className={`${card} p-5`}>
              <div className="flex items-start justify-between gap-3">
                <p className="flex items-center gap-2 font-bold">
                  <MapPin size={18} className="text-gaming" /> {a.label}
                </p>
                {a.isDefault && (
                  <span className="rounded-full bg-gaming/12 px-2.5 py-1 text-xs font-bold" style={{ color: "color-mix(in oklab, var(--color-gaming, #7c3aed) 75%, black)" }}>
                    Predeterminada
                  </span>
                )}
              </div>
              <p className="mt-3 text-sm font-semibold">{a.recipient}</p>
              <p className="text-sm text-muted">{a.street}</p>
              <p className="text-sm text-muted">
                {a.city}, {a.province}
              </p>
              <p className="text-sm text-muted">{a.phone}</p>
              {a.notes && <p className="mt-1 text-xs text-muted">{a.notes}</p>}
              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => startEdit(a)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3.5 py-2 text-sm font-semibold transition hover:bg-light"
                >
                  <Pencil size={15} /> Editar
                </button>
                <button
                  type="button"
                  onClick={() => remove(a.id)}
                  aria-label={`Eliminar dirección ${a.label}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3.5 py-2 text-sm font-semibold text-danger transition hover:border-danger/40 hover:bg-danger/5"
                >
                  <Trash2 size={15} /> Eliminar
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function CuentaPanel({ user, onUpdateProfile, onChangePassword }) {
  // Datos personales
  const [data, setData] = useState({ name: user.name, phone: user.phone ?? "" });
  const [dataStatus, setDataStatus] = useState({ state: "idle", message: "" });
  const nameError = data.name.trim().length < 2 ? "Escribe tu nombre" : "";
  const [dataTouched, setDataTouched] = useState(false);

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

  // Contraseña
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
          <TextField
            label="Nombre"
            value={data.name}
            onChange={(e) => setData((d) => ({ ...d, name: e.target.value }))}
            error={dataTouched ? nameError : ""}
            autoComplete="name"
          />
          <TextField label="Correo electrónico" value={user.email} disabled hint="El correo no se puede cambiar desde aquí." />
          <TextField
            label="Teléfono"
            value={data.phone}
            onChange={(e) => setData((d) => ({ ...d, phone: e.target.value }))}
            autoComplete="tel"
            inputMode="tel"
            placeholder="+1 (809) 000-0000"
          />
          {submitBtn(dataStatus.state === "loading", "Guardar cambios")}
        </form>

        <form onSubmit={savePassword} noValidate className={`${card} space-y-5 p-6`}>
          <h3 className="text-lg font-extrabold">Cambiar contraseña</h3>
          {pwStatus.state === "ok" && <Notice>{pwStatus.message}</Notice>}
          {pwStatus.state === "error" && <Notice tone="error">{pwStatus.message}</Notice>}
          <TextField
            label="Contraseña actual"
            type="password"
            autoComplete="current-password"
            value={pw.current}
            onChange={(e) => setPw((s) => ({ ...s, current: e.target.value }))}
            error={pwTouched ? pwErrors.current : ""}
          />
          <TextField
            label="Nueva contraseña"
            type="password"
            autoComplete="new-password"
            value={pw.next}
            onChange={(e) => setPw((s) => ({ ...s, next: e.target.value }))}
            error={pwTouched ? pwErrors.next : ""}
            hint="Mínimo 8 caracteres."
          />
          <TextField
            label="Confirmar nueva contraseña"
            type="password"
            autoComplete="new-password"
            value={pw.confirm}
            onChange={(e) => setPw((s) => ({ ...s, confirm: e.target.value }))}
            error={pwTouched ? pwErrors.confirm : ""}
          />
          {submitBtn(pwStatus.state === "loading", "Actualizar contraseña")}
        </form>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  Vista del perfil                                                   */
/* ------------------------------------------------------------------ */

function ProfileView({ user, orders, wishlist, onRemoveWishlist, onAddToCart, onUpdateProfile, onChangePassword, onLogout }) {
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((t) => t.id === params.get("tab")) ? params.get("tab") : "resumen";
  const [addresses, setAddresses] = useStoredList(`apex:addresses:${user.id ?? user.email}`);
  const [loggingOut, setLoggingOut] = useState(false);
  const panelRef = useRef(null);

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
      {/* Encabezado oscuro */}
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
            <h1 className="truncate text-3xl font-extrabold tracking-tight sm:text-4xl">{user.name}</h1>
            <p className="mt-1 truncate text-slate-400">{user.email}</p>
            {since && <p className="mt-2 text-sm text-slate-500">Miembro desde {since}</p>}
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
        {/* Navegación */}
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
                  className={`pf-tab flex shrink-0 items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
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

        {/* Panel */}
        <section id="perfil-panel" role="tabpanel" aria-label={active.label} ref={panelRef} key={tab} className="pf-rise min-w-0">
          {tab === "resumen" && <ResumenPanel user={user} orders={orders} wishlist={wishlist} addresses={addresses} />}
          {tab === "pedidos" && <PedidosPanel orders={orders} />}
          {tab === "favoritos" && <FavoritosPanel wishlist={wishlist} onRemove={onRemoveWishlist} onAddToCart={onAddToCart} />}
          {tab === "direcciones" && <DireccionesPanel addresses={addresses} setAddresses={setAddresses} />}
          {tab === "cuenta" && <CuentaPanel user={user} onUpdateProfile={onUpdateProfile} onChangePassword={onChangePassword} />}
        </section>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  Página                                                             */
/*                                                                     */
/*  Ruta sugerida:  <Route path="/perfil" element={<PerfilPage />} />  */
/*                                                                     */
/*  Props (todas opcionales; conéctalas a tu backend cuando existan):  */
/*   orders: [{ id, number, createdAt, status, total, items:[...] }]   */
/*   wishlist: productos guardados (misma forma que en el catálogo)    */
/*   onRemoveWishlist(product), onAddToCart(product)                   */
/*   onUpdateProfile({ name, phone }), onChangePassword({...})         */
/* ------------------------------------------------------------------ */

export default function PerfilPage({
  orders = [],
  wishlist = [],
  onRemoveWishlist = () => {},
  onAddToCart = () => {},
  onUpdateProfile,
  onChangePassword,
}) {
  const { user, status, signOut, updateUser } = useAuth();
  const navigate = useNavigate();

  // Sin endpoints todavía: actualiza el perfil en memoria y simula el cambio de contraseña
  const handleUpdateProfile = async (patch) => {
    if (onUpdateProfile) await onUpdateProfile(patch);
    updateUser(patch);
  };
  const handleChangePassword = onChangePassword ?? (() => new Promise((r) => setTimeout(r, 800)));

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
          orders={orders}
          wishlist={wishlist}
          onRemoveWishlist={onRemoveWishlist}
          onAddToCart={onAddToCart}
          onUpdateProfile={handleUpdateProfile}
          onChangePassword={handleChangePassword}
          onLogout={handleLogout}
        />
      )}
    </main>
  );
}