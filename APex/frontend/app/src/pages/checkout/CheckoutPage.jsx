import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle,
  CreditCard,
  Loader2,
  MapPin,
  Package,
  Truck,
  AlertCircle,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";
import {
  getAddresses,
  createAddress,
  createOrder,
  normalizeAddress,
} from "../../services/profile";

const fmt = (n) => new Intl.NumberFormat("es-DO").format(n);

const card = "rounded-2xl border border-border bg-surface";
const inputBase =
  "h-11 w-full rounded-xl border border-border bg-surface px-4 text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:bg-light";

export default function CheckoutPage() {
  const { user } = useAuth();
  const { items, itemCount, subtotal, status: cartStatus, clear } = useCart();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState([]);
  const [addressesStatus, setAddressesStatus] = useState("idle");
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [deliveryType, setDeliveryType] = useState("DELIVERY");
  const [paymentMethod, setPaymentMethod] = useState("CARD");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const newAddressForm = {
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
  const [newAddress, setNewAddress] = useState({ ...newAddressForm });
  const [addingAddress, setAddingAddress] = useState(false);

  const loadAddresses = async () => {
    setAddressesStatus("loading");
    try {
      const data = await getAddresses();
      const list = (data?.data ?? data ?? []).map(normalizeAddress);
      setAddresses(list);
      if (list.length > 0 && !selectedAddressId) {
        setSelectedAddressId(list.find((a) => a.isDefault)?.id ?? list[0].id);
      }
      setAddressesStatus("ready");
    } catch (err) {
      setAddressesStatus("error");
      setError(err?.message || "No se pudieron cargar las direcciones");
    }
  };

  useEffect(() => {
    if (!user) {
      navigate("/login?redirect=/checkout");
      return;
    }
    loadAddresses();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, navigate]);

  const handleAddAddress = async (e) => {
    e.preventDefault();
    setAddingAddress(true);
    try {
      await createAddress(newAddress);
      setAddingAddress(false);
      setNewAddress({ ...newAddressForm });
      await loadAddresses();
    } catch (err) {
      setAddingAddress(false);
      setError(err?.message || "No se pudo guardar la dirección");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedAddressId && deliveryType === "DELIVERY") {
      setError("Selecciona una dirección de envío");
      return;
    }
    if (itemCount === 0) {
      setError("Tu carrito está vacío");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      await createOrder({
        addressId: deliveryType === "DELIVERY" ? selectedAddressId : undefined,
        deliveryType,
        notes: notes || undefined,
        paymentMethod,
      });
      await clear();
      setSuccess(true);
    } catch (err) {
      setSubmitting(false);
      setError(err?.message || "No se pudo completar la orden");
    } finally {
      if (!success) setSubmitting(false);
    }
  };

  if (success) {
    return (
      <main className="min-h-[70vh] bg-light text-ink px-6 py-20" style={{ fontFamily: "'Sora', system-ui, sans-serif" }}>
        <div className="mx-auto max-w-md text-center">
          <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-success/10 text-success mb-6">
            <CheckCircle size={40} />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight">¡Pedido realizado!</h1>
          <p className="mt-4 text-sm text-muted">Gracias por tu compra. Te avisaremos cuando tu pedido esté listo.</p>
          <Link
            to="/perfil?tab=pedidos"
            className="mt-6 inline-flex rounded-lg bg-primary px-7 py-3 text-sm font-semibold text-white transition hover:bg-primary-hover"
          >
            Ver mis pedidos
            <ArrowRight size={16} className="mt-0.5 ml-2" />
          </Link>
        </div>
      </main>
    );
  }

  if (cartStatus === "loading" || addressesStatus === "loading") {
    return (
      <main className="min-h-[70vh] bg-light text-ink px-6 py-20">
        <div className="mx-auto max-w-md text-center">
          <Loader2 size={32} className="mx-auto animate-spin text-primary mb-4" />
          <p className="text-muted">Preparando tu pedido...</p>
        </div>
      </main>
    );
  }

  if (!items || items.length === 0) {
    return (
      <main className="min-h-[70vh] bg-light text-ink px-6 py-20">
        <div className="mx-auto max-w-md rounded-2xl border border-dashed border-border bg-surface p-10 text-center">
          <Package size={48} className="mx-auto text-slate-600 mb-6" />
          <h2 className="text-xl font-bold">Tu carrito está vacío</h2>
          <p className="mt-2 text-sm text-muted">Agrega productos antes de pasar al checkout.</p>
          <Link
            to="/catalogo"
            className="mt-6 inline-flex rounded-lg bg-primary px-7 py-3 text-sm font-semibold text-white transition hover:bg-primary-hover"
          >
            <ArrowRight size={16} className="mt-0.5 mr-2" />
            Explorar el catálogo
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-[70vh] bg-light text-ink px-4 py-8 pb-28 sm:px-6 sm:py-10 sm:pb-8 lg:pb-14" style={{ fontFamily: "'Sora', system-ui, sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800&display=swap');
      `}</style>

      {error && (
        <div className="mx-auto max-w-4xl mb-6">
          <div className="flex items-start gap-3 rounded-xl border border-danger/30 bg-danger/5 p-4 text-sm">
            <AlertCircle size={18} className="mt-0.5 shrink-0 text-danger" />
            <span>{error}</span>
          </div>
        </div>
      )}

      <div className="mx-auto max-w-4xl">
        <nav aria-label="Ruta" className="mb-5 text-xs text-muted sm:mb-6 sm:text-sm">
          <Link to="/" className="hover:text-primary">Inicio</Link>
          <span className="mx-2">/</span>
          <Link to="/carrito" className="hover:text-primary">Carrito</Link>
          <span className="mx-2">/</span>
          <span className="font-medium text-ink">Checkout</span>
        </nav>

        <h1 className="mb-6 text-2xl font-extrabold tracking-tight sm:mb-8 sm:text-3xl">Finalizar compra</h1>

        <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
          {/* Paso 1: Resumen y dirección */}
          <section>
            <div className={`${card} mb-6 p-6`}>
              <h2 className="mb-4 text-lg font-bold">Resumen del pedido</h2>
              <div className="space-y-3">
                {items.map((item) => (
                  <div key={item.id} className="flex items-center gap-3 border-b border-border/50 py-3 last:border-0 sm:gap-4">
                    <CheckoutItemImage image={item.image} alt={item.name} />
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-sm font-medium leading-snug text-ink">{item.name}</p>
                      <p className="mt-0.5 text-xs text-muted">{item.qty} × ${fmt(item.price)}</p>
                    </div>
                    <p className="shrink-0 text-right text-sm font-semibold tabular-nums">${fmt(item.price * item.qty)}</p>
                  </div>
                ))}
                <div className="mt-4 pt-4 border-t border-border">
                  <div className="flex items-center justify-between text-sm text-muted">
                    <span>Subtotal</span>
                    <span>${fmt(subtotal)}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm text-muted">
                    <span>Envío</span>
                    <span className="text-success font-bold">Gratis</span>
                  </div>
                  <div className="flex items-center justify-between mt-2 text-lg font-bold">
                    <span>Total</span>
                    <span>${fmt(subtotal)}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className={`${card} p-6`}>
              <h2 className="mb-5 text-lg font-bold">Dirección de envío</h2>
              {addresses.length > 0 ? (
                <div className="space-y-3">
                  {addresses.map((addr) => (
                    <label
                      key={addr.id}
                      onClick={() => setSelectedAddressId(addr.id)}
                      className={`block cursor-pointer rounded-xl border p-3 transition-all sm:p-4 ${
                        selectedAddressId === addr.id
                          ? "border-primary bg-primary/5 ring-2 ring-primary"
                          : "border-border bg-surface hover:border-primary/50 hover:bg-surface/50"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="mb-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                            <input
                              type="radio"
                              checked={selectedAddressId === addr.id}
                              onChange={() => setSelectedAddressId(addr.id)}
                              className="h-5 w-5 shrink-0 accent-primary"
                              aria-label={`Seleccionar dirección ${addr.label || "sin etiqueta"}`}
                            />
                            <span className="font-semibold text-ink">{addr.label}</span>
                            {addr.isDefault && (
                              <span className="rounded text-xs font-bold text-success bg-success/10 px-2 py-0.5">Predeterminada</span>
                            )}
                          </div>
                          <p className="text-sm text-muted">{addr.recipient}</p>
                          <p className="break-words text-sm text-muted">{addr.street}</p>
                          <p className="break-words text-sm text-muted">
                            {[addr.sector, addr.city, addr.province].filter(Boolean).join(", ")}
                          </p>
                          {addr.phone && <p className="text-sm text-muted">{addr.phone}</p>}
                        </div>
                        <MapPin size={16} className="mt-1 shrink-0 text-muted" />
                      </div>
                    </label>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted">No tienes direcciones guardadas. Agrega una abajo.</p>
              )}
              {addressesStatus === "error" && (
                <p className="mt-3 text-xs text-danger">{error}</p>
              )}

              <h3 className="mt-8 mb-3 text-sm font-semibold text-ink">¿Agregar una nueva dirección?</h3>
              <form onSubmit={handleAddAddress} noValidate className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <TextField label="Etiqueta" value={newAddress.label} onChange={(e) => setNewAddress({ ...newAddress, label: e.target.value })} />
                  <TextField label="Quién recibe" value={newAddress.recipient} onChange={(e) => setNewAddress({ ...newAddress, recipient: e.target.value })} />
                </div>
                <TextField label="Teléfono (opcional)" value={newAddress.phone} onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })} />
                <TextField label="Calle y número" value={newAddress.street} onChange={(e) => setNewAddress({ ...newAddress, street: e.target.value })} />
                <div className="grid gap-4 sm:grid-cols-2">
                  <TextField label="Sector (opcional)" value={newAddress.sector} onChange={(e) => setNewAddress({ ...newAddress, sector: e.target.value })} />
                  <TextField label="Ciudad" value={newAddress.city} onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })} />
                </div>
                <TextField label="Provincia (opcional)" value={newAddress.province} onChange={(e) => setNewAddress({ ...newAddress, province: e.target.value })} />
                <TextField label="Referencia (opcional)" value={newAddress.reference} onChange={(e) => setNewAddress({ ...newAddress, reference: e.target.value })} hint="Ejemplo: portón negro, frente al colmado." />
                <label className="flex cursor-pointer items-center gap-3 text-sm">
                  <input
                    type="checkbox"
                    checked={newAddress.isDefault}
                    onChange={(e) => setNewAddress({ ...newAddress, isDefault: e.target.checked })}
                    className="h-5 w-5 rounded accent-primary"
                  />
                  Usar como dirección predeterminada
                </label>
                <button
                  type="submit"
                  disabled={addingAddress}
                  className="inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-white transition hover:bg-primary-hover disabled:opacity-70"
                >
                  {addingAddress ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />} Guardar dirección
                </button>
              </form>
            </div>
          </section>

          {/* Paso 2: Tipo de entrega y pago — CTA en escritorio */}
          <aside className={`${card} p-5 sm:p-6 lg:sticky lg:top-24 h-fit`}>
            <h2 className="mb-5 text-lg font-bold">Entrega y pago</h2>

            <fieldset className="mb-6 space-y-3">
              <legend className="sr-only">Tipo de entrega</legend>
              {[
                { value: "DELIVERY", label: "Domicilio", desc: "Envío a la dirección seleccionada", icon: Truck },
                { value: "PICKUP", label: "Recoger en tienda", desc: "Sin costo ni espera de envío", icon: Package },
              ].map(({ value, label, desc, icon: Icon }) => {
                const checked = deliveryType === value;
                return (
                  <label
                    key={value}
                    className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition ${
                      checked ? "border-primary bg-primary/5 ring-2 ring-primary/30" : "border-border hover:border-primary/40"
                    }`}
                  >
                    <input
                      type="radio"
                      name="deliveryType"
                      checked={checked}
                      onChange={() => setDeliveryType(value)}
                      className="sr-only"
                    />
                    <Icon size={20} className={checked ? "mt-0.5 shrink-0 text-primary" : "mt-0.5 shrink-0 text-muted"} />
                    <span>
                      <span className="block text-sm font-bold text-ink">{label}</span>
                      <span className="block text-xs text-muted">{desc}</span>
                    </span>
                  </label>
                );
              })}
            </fieldset>

            <fieldset className="mb-6">
              <legend className="mb-2 text-sm font-bold text-ink">Método de pago (simulado)</legend>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { value: "CARD", label: "Tarjeta" },
                  { value: "TRANSFER", label: "Transferencia" },
                  { value: "CASH", label: "Efectivo" },
                ].map((m) => (
                  <label
                    key={m.value}
                    className={`flex cursor-pointer items-center justify-center rounded-xl border px-2 py-2.5 text-xs font-semibold transition ${
                      paymentMethod === m.value
                        ? "border-primary bg-primary/5 text-primary ring-2 ring-primary/30"
                        : "border-border text-muted hover:border-primary/40"
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      className="sr-only"
                      checked={paymentMethod === m.value}
                      onChange={() => setPaymentMethod(m.value)}
                    />
                    {m.label}
                  </label>
                ))}
              </div>
              <p className="mt-2 text-xs text-muted">
                Proyecto académico: se registra el método elegido, pero no se realiza ningún cobro.
              </p>
            </fieldset>

            <div className="space-y-3 mb-6">
              <label className="block text-sm font-semibold text-ink mb-2">Notas (opcional)</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                className="w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary/20"
                placeholder="Ejemplo: dejar en la portería..."
              />
            </div>

            <div className="h-px bg-border my-4"></div>

            <div className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted">Subtotal</span>
                <span className="font-semibold tabular-nums">${fmt(subtotal)}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted">Envío</span>
                <span className="text-success font-bold">Gratis</span>
              </div>
              <div className="h-px bg-border my-3"></div>
              <div className="flex items-center justify-between text-lg font-bold">
                <span>Total a pagar</span>
                <span className="tabular-nums">${fmt(subtotal)}</span>
              </div>
            </div>

            {/* CTA de escritorio */}
            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting || itemCount === 0 || (deliveryType === "DELIVERY" && !selectedAddressId)}
              className="mt-4 hidden w-full rounded-xl bg-primary py-4 text-center text-sm font-semibold text-white transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50 shadow-lg shadow-primary/30 lg:block"
            >
              {submitting ? (
                <>
                  <Loader2 size={18} className="mr-2 mt-0.5 inline animate-spin" />
                  Procesando pedido...
                </>
              ) : (
                <>
                  Realizar pedido <CheckCircle size={18} className="ml-2 mt-0.5 inline" />
                </>
              )}
            </button>

            <p className="mt-4 text-xs text-center text-muted">
              Pago simulado · proyecto académico. No se realiza ningún cobro real; el administrador
              aprobará el pago simulado desde el panel.
            </p>
          </aside>
        </div>

        {/* Barra de acción fija — móvil/tablet */}
        <div className="fixed inset-x-0 bottom-0 z-40 lg:hidden">
          <div className="border-t border-border bg-surface/95 backdrop-blur supports-[backdrop-filter]:bg-surface/85">
            <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">Total a pagar</p>
                <p className="truncate text-lg font-extrabold tabular-nums text-ink">${fmt(subtotal)}</p>
              </div>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={submitting || itemCount === 0 || (deliveryType === "DELIVERY" && !selectedAddressId)}
                aria-label={submitting ? "Procesando pedido" : "Realizar pedido"}
                className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-white shadow-lg shadow-primary/30 transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50 sm:px-6"
              >
                {submitting ? (
                  <><Loader2 size={18} className="animate-spin" /> Procesando...</>
                ) : (
                  <>Realizar pedido <ArrowRight size={16} /></>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

function TextField({ label, value, onChange, hint }) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-semibold text-ink">{label}</label>
      <input
        value={value}
        onChange={onChange}
        className={inputBase}
      />
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

function CheckoutItemImage({ image, alt }) {
  const [broken, setBroken] = useState(false);
  if (broken || !image) {
    return (
      <div className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-light text-slate-400 sm:h-12 sm:w-12">
        <CreditCard size={16} />
      </div>
    );
  }
  return (
    <img
      src={image}
      alt={alt}
      onError={() => setBroken(true)}
      className="h-11 w-11 shrink-0 rounded-lg object-cover bg-light sm:h-12 sm:w-12"
    />
  );
}

function Plus({ size = 16 }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}
