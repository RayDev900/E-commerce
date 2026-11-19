import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CheckCircle2,
  Loader2,
  Minus,
  Plus,
  Search,
  ShoppingCart,
  Trash2,
  Truck,
  Package,
  Store,
  AlertCircle,
  X,
} from "lucide-react";

import { PageHeader } from "../../components/admin/PageHeader";
import { useToast } from "../../components/admin/ToastProvider";
import {
  getAllUsers,
  getAllProductsAdmin,
  getUserById,
  createOrderAdmin,
} from "../../services/admin.service";
import { resolveImageUrl } from "../../utils/products";

const fmt = (n) =>
  new Intl.NumberFormat("es-DO", { style: "currency", currency: "DOP" }).format(Number(n) || 0);

const INPUT =
  "h-11 w-full rounded-xl border border-border bg-surface px-4 text-sm text-ink placeholder:text-muted focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/20";

export function AdminOrdenNueva() {
  const navigate = useNavigate();
  const { toast } = useToast();

  // ---------- Cliente ----------
  const [customerQuery, setCustomerQuery] = useState("");
  const [customerResults, setCustomerResults] = useState([]);
  const [customerLoading, setCustomerLoading] = useState(false);
  const [customer, setCustomer] = useState(null);
  const [customerAddresses, setCustomerAddresses] = useState([]);
  // ---------- Productos ----------
  const [productQuery, setProductQuery] = useState("");
  const [productResults, setProductResults] = useState([]);
  const [productLoading, setProductLoading] = useState(false);
  const [items, setItems] = useState([]); // { productId, name, price, image, stock, quantity }

  // ---------- Entrega / pago ----------
  const [deliveryType, setDeliveryType] = useState("PICKUP");
  const [addressId, setAddressId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("CASH");
  const [status, setStatus] = useState("PENDING");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Búsqueda de clientes (debounce simple)
  useEffect(() => {
    if (!customerQuery.trim() || customer) {
      setCustomerResults([]);
      return undefined;
    }
    setCustomerLoading(true);
    const timer = setTimeout(async () => {
      try {
        const data = await getAllUsers({ page: 1, limit: 6, search: customerQuery.trim() });
        const payload = data?.data ?? data;
        setCustomerResults(payload?.users ?? []);
      } catch {
        setCustomerResults([]);
      } finally {
        setCustomerLoading(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [customerQuery, customer]);

  // Búsqueda de productos (debounce simple)
  useEffect(() => {
    if (!productQuery.trim()) {
      setProductResults([]);
      return undefined;
    }
    setProductLoading(true);
    const timer = setTimeout(async () => {
      try {
        const data = await getAllProductsAdmin({ page: 1, limit: 8, search: productQuery.trim() });
        const payload = data?.data ?? data;
        setProductResults(payload?.products ?? []);
      } catch {
        setProductResults([]);
      } finally {
        setProductLoading(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [productQuery]);

  // Al elegir cliente, traer sus direcciones
  useEffect(() => {
    if (!customer?.id) {
      setCustomerAddresses([]);
      setAddressId("");
      return;
    }
    getUserById(customer.id)
      .then((res) => {
        const user = res?.data ?? res;
        const addresses = user?.addresses ?? [];
        setCustomerAddresses(addresses);
        setAddressId(addresses.find((a) => a.isDefault)?.id ?? addresses[0]?.id ?? "");
      })
      .catch(() => setCustomerAddresses([]));
  }, [customer?.id]);

  const selectCustomer = (u) => {
    setCustomer(u);
    setCustomerQuery("");
    setCustomerResults([]);
    setError("");
  };

  const addProduct = (p) => {
    const stock = p.inventory ? Math.max(0, p.inventory.quantity - p.inventory.reserved) : 0;
    if (stock <= 0) {
      toast({ message: `${p.name} no tiene stock disponible`, tone: "warning" });
      return;
    }
    setItems((prev) => {
      const existing = prev.find((i) => i.productId === p.id);
      if (existing) {
        return prev.map((i) =>
          i.productId === p.id ? { ...i, quantity: Math.min(i.quantity + 1, stock) } : i
        );
      }
      return [
        ...prev,
        {
          productId: p.id,
          name: p.name,
          price: Number(p.price),
          image: resolveImageUrl(p.images?.[0]?.url),
          stock,
          quantity: 1,
        },
      ];
    });
    setProductQuery("");
    setProductResults([]);
  };

  const setQty = (productId, delta) =>
    setItems((prev) =>
      prev
        .map((i) => (i.productId === productId ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0)
        .map((i) => ({ ...i, quantity: Math.min(i.quantity, i.stock) }))
    );

  const removeItem = (productId) => setItems((prev) => prev.filter((i) => i.productId !== productId));

  const subtotal = useMemo(
    () => items.reduce((sum, i) => sum + i.price * i.quantity, 0),
    [items]
  );
  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);

  const canSubmit =
    customer &&
    items.length > 0 &&
    (deliveryType === "PICKUP" || Boolean(addressId)) &&
    !submitting;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!canSubmit) return;
    setSubmitting(true);
    try {
      const res = await createOrderAdmin({
        userId: customer.id,
        deliveryType,
        addressId: deliveryType === "DELIVERY" ? addressId : undefined,
        items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        notes: notes.trim() || undefined,
        paymentMethod,
        status,
      });
      const order = res?.data ?? res;
      toast({ message: `Orden #${order?.orderNumber} creada`, tone: "success" });
      navigate(`/admin/ordenes/${order?.id}`, { replace: true });
    } catch (err) {
      const msg = err?.message || "No se pudo crear la orden";
      setError(msg);
      toast({ message: msg, tone: "danger" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-light p-6 lg:p-8">
      <PageHeader
        title="Nueva orden"
        description="Crea una orden manual (venta en tienda o por teléfono) para un cliente registrado"
        action="/admin/ordenes"
        actionLabel="Volver a órdenes"
      />

      {error && (
        <div className="mb-6 flex items-start gap-3 rounded-xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger" role="alert">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-3">
        {/* ================= Columna principal ================= */}
        <div className="space-y-6 lg:col-span-2">
          {/* 1. Cliente */}
          <section className="rounded-2xl border border-border bg-surface p-6">
            <h3 className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-ink">
              <span className="grid h-6 w-6 place-items-center rounded-full bg-primary text-xs font-bold text-white">1</span>
              Cliente
            </h3>

            {customer ? (
              <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-border bg-light p-4">
                <div>
                  <p className="font-semibold text-ink">{customer.name}</p>
                  <p className="text-sm text-muted">{customer.email}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setCustomer(null)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-xs font-semibold text-ink transition hover:bg-white"
                >
                  <X size={14} /> Cambiar
                </button>
              </div>
            ) : (
              <div className="relative mt-3">
                <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  value={customerQuery}
                  onChange={(e) => setCustomerQuery(e.target.value)}
                  placeholder="Buscar por nombre o correo..."
                  aria-label="Buscar cliente"
                  className={`${INPUT} pl-10`}
                  autoComplete="off"
                />
                {customerQuery.trim() && (
                  <ul className="absolute z-20 mt-2 w-full overflow-hidden rounded-xl border border-border bg-surface shadow-xl">
                    {customerLoading && (
                      <li className="flex items-center gap-2 px-4 py-3 text-sm text-muted"><Loader2 size={16} className="animate-spin" /> Buscando...</li>
                    )}
                    {!customerLoading && customerResults.length === 0 && (
                      <li className="px-4 py-3 text-sm text-muted">Sin resultados para “{customerQuery.trim()}”</li>
                    )}
                    {customerResults.map((u) => (
                      <li key={u.id}>
                        <button
                          type="button"
                          onClick={() => selectCustomer(u)}
                          className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-light"
                        >
                          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                            {u.name?.trim().charAt(0).toUpperCase() ?? "U"}
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-semibold text-ink">{u.name}</span>
                            <span className="block truncate text-xs text-muted">{u.email}</span>
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </section>

          {/* 2. Productos */}
          <section className="rounded-2xl border border-border bg-surface p-6">
            <h3 className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-ink">
              <span className="grid h-6 w-6 place-items-center rounded-full bg-primary text-xs font-bold text-white">2</span>
              Productos
            </h3>

            <div className="relative mt-3">
              <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
              <input
                value={productQuery}
                onChange={(e) => setProductQuery(e.target.value)}
                placeholder="Buscar por nombre o SKU..."
                aria-label="Buscar producto"
                className={`${INPUT} pl-10`}
                autoComplete="off"
              />
              {productQuery.trim() && (
                <ul className="absolute z-20 mt-2 w-full overflow-hidden rounded-xl border border-border bg-surface shadow-xl">
                  {productLoading && (
                    <li className="flex items-center gap-2 px-4 py-3 text-sm text-muted"><Loader2 size={16} className="animate-spin" /> Buscando...</li>
                  )}
                  {!productLoading && productResults.length === 0 && (
                    <li className="px-4 py-3 text-sm text-muted">Sin resultados para “{productQuery.trim()}”</li>
                  )}
                  {productResults.map((p) => {
                    const stock = p.inventory ? Math.max(0, p.inventory.quantity - p.inventory.reserved) : 0;
                    const img = resolveImageUrl(p.images?.[0]?.url);
                    return (
                      <li key={p.id}>
                        <button
                          type="button"
                          onClick={() => addProduct(p)}
                          disabled={stock <= 0}
                          className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-light disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          <span className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-lg border border-border bg-light">
                            {img ? <img src={img} alt="" className="h-full w-full object-cover" /> : <Package size={18} className="text-muted" />}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold text-ink">{p.name}</span>
                            <span className="block text-xs text-muted">{fmt(p.price)} · stock {stock}</span>
                          </span>
                          <Plus size={16} className="shrink-0 text-primary" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {items.length === 0 ? (
              <p className="mt-4 rounded-xl border border-dashed border-border p-5 text-center text-sm text-muted">
                Aún no hay productos. Busca arriba y toca para agregar.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-border">
                {items.map((item) => (
                  <li key={item.productId} className="flex items-center gap-3 py-3">
                    <span className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-lg border border-border bg-light">
                      {item.image ? <img src={item.image} alt="" className="h-full w-full object-cover" /> : <Package size={18} className="text-muted" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink">{item.name}</p>
                      <p className="text-xs text-muted">{fmt(item.price)} · stock máx. {item.stock}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => setQty(item.productId, -1)} className="grid h-8 w-8 place-items-center rounded-lg border border-border text-ink transition hover:bg-light" aria-label="Quitar uno">
                        <Minus size={14} />
                      </button>
                      <span className="w-8 text-center text-sm font-bold tabular-nums">{item.quantity}</span>
                      <button type="button" onClick={() => setQty(item.productId, +1)} className="grid h-8 w-8 place-items-center rounded-lg border border-border text-ink transition hover:bg-light" aria-label="Agregar uno">
                        <Plus size={14} />
                      </button>
                    </div>
                    <span className="w-20 text-right text-sm font-bold tabular-nums">{fmt(item.price * item.quantity)}</span>
                    <button type="button" onClick={() => removeItem(item.productId)} className="rounded-lg p-2 text-muted transition hover:bg-danger/10 hover:text-danger" aria-label="Eliminar producto">
                      <Trash2 size={16} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* 3. Entrega */}
          <section className="rounded-2xl border border-border bg-surface p-6">
            <h3 className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-ink">
              <span className="grid h-6 w-6 place-items-center rounded-full bg-primary text-xs font-bold text-white">3</span>
              Entrega
            </h3>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {[
                { value: "PICKUP", label: "Retiro en tienda", desc: "El cliente recoge su pedido", icon: Store },
                { value: "DELIVERY", label: "Domicilio", desc: "Se envía a una dirección del cliente", icon: Truck },
              ].map(({ value, label, desc, icon: Icon }) => (
                <label
                  key={value}
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${
                    deliveryType === value
                      ? "border-primary bg-primary/5 ring-2 ring-primary/30"
                      : "border-border hover:border-primary/40"
                  }`}
                >
                  <input
                    type="radio"
                    name="deliveryType"
                    value={value}
                    checked={deliveryType === value}
                    onChange={() => setDeliveryType(value)}
                    className="sr-only"
                  />
                  <Icon size={22} className={deliveryType === value ? "text-primary" : "text-muted"} />
                  <span>
                    <span className="block text-sm font-bold text-ink">{label}</span>
                    <span className="block text-xs text-muted">{desc}</span>
                  </span>
                </label>
              ))}
            </div>

            {deliveryType === "DELIVERY" && (
              <div className="mt-3">
                {customerAddresses.length === 0 ? (
                  <p className="rounded-xl border border-warning/40 bg-warning/5 px-4 py-3 text-sm text-warning">
                    Este cliente no tiene direcciones guardadas. Pídele que agregue una desde su perfil o crea la orden como retiro en tienda.
                  </p>
                ) : (
                  <>
                    <label htmlFor="addr" className="mb-1.5 block text-xs font-semibold text-muted">Dirección de entrega</label>
                    <select id="addr" value={addressId} onChange={(e) => setAddressId(e.target.value)} className={INPUT}>
                      {customerAddresses.map((a) => (
                        <option key={a.id} value={a.id}>
                          {(a.label ? `[${a.label}] ` : "")}{a.recipient} — {a.street}{a.sector ? `, ${a.sector}` : ""}, {a.city}
                        </option>
                      ))}
                    </select>
                  </>
                )}
              </div>
            )}
          </section>
        </div>

        {/* ================= Columna resumen ================= */}
        <aside className="space-y-6">
          {/* 4. Pago y estado */}
          <section className="rounded-2xl border border-border bg-surface p-6">
            <h3 className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-ink">
              <span className="grid h-6 w-6 place-items-center rounded-full bg-primary text-xs font-bold text-white">4</span>
              Pago y estado
            </h3>

            <label htmlFor="paymentMethod" className="mt-4 block text-sm font-semibold text-ink">Método de pago</label>
            <select id="paymentMethod" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className={`${INPUT} mt-1.5`}>
              <option value="CASH">Efectivo contra entrega/retiro</option>
              <option value="TRANSFER">Transferencia</option>
              <option value="CARD">Tarjeta</option>
            </select>

            <fieldset className="mt-4">
              <legend className="text-sm font-semibold text-ink">Estado inicial</legend>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {[
                  { value: "PENDING", label: "Pendiente" },
                  { value: "PAID", label: "Pagada" },
                ].map(({ value, label }) => (
                  <label
                    key={value}
                    className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                      status === value ? "border-primary bg-primary/5 text-primary ring-2 ring-primary/30" : "border-border text-muted hover:border-primary/40"
                    }`}
                  >
                    <input type="radio" name="status" value={value} checked={status === value} onChange={() => setStatus(value)} className="sr-only" />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>

            <label htmlFor="notes" className="mt-4 block text-sm font-semibold text-ink">Notas (opcional)</label>
            <textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder="Ej: llamar al llegar, dejar en portería..."
              className="mt-1.5 w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-ink placeholder:text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </section>

          {/* Resumen y submit */}
          <section className="rounded-2xl border border-border bg-surface p-6">
            <h3 className="flex items-center gap-2 text-base font-extrabold tracking-tight text-ink">
              <ShoppingCart size={18} className="text-primary" /> Resumen
            </h3>
            <dl className="mt-3 space-y-1.5 text-sm">
              <div className="flex justify-between"><dt className="text-muted">Productos</dt><dd className="tabular-nums text-ink">{totalItems}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="tabular-nums text-ink">{fmt(subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Envío</dt><dd className="tabular-nums text-ink">{fmt(0)}</dd></div>
              <div className="flex justify-between border-t border-border pt-2 text-lg font-extrabold"><dt className="text-ink">Total</dt><dd className="tabular-nums text-ink">{fmt(subtotal)}</dd></div>
            </dl>
            <button
              type="submit"
              disabled={!canSubmit}
              className="mt-4 h-12 w-full rounded-xl bg-primary text-sm font-bold text-white transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? (
                <span className="inline-flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> Creando orden...</span>
              ) : (
                <span className="inline-flex items-center gap-2"><CheckCircle2 size={16} /> Crear orden</span>
              )}
            </button>
            {!canSubmit && !submitting && (
              <p className="mt-2 text-center text-xs text-muted">
                {!customer ? "Selecciona un cliente." : items.length === 0 ? "Agrega al menos un producto." : deliveryType === "DELIVERY" && !addressId ? "Selecciona una dirección." : ""}
              </p>
            )}
          </section>
        </aside>
      </form>
    </div>
  );
}
