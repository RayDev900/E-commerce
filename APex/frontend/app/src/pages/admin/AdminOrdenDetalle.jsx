import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Printer,
  Package,
  Truck,
  MapPin,
  CreditCard,
  History,
  ShoppingCart,
  StickyNote,
  ShieldCheck,
  AlertCircle,
  User,
  CheckCircle2,
} from "lucide-react";

import { useToast } from "../../components/admin/ToastProvider";
import { StatusBadge } from "../../components/admin/StatusBadge";
import { getOrderByIdAdmin, updateOrderStatus, updateOrderPayment } from "../../services/admin.service";
import { resolveImageUrl } from "../../utils/products";

const fmtMoney = (n) =>
  new Intl.NumberFormat("es-DO", { style: "currency", currency: "DOP" }).format(Number(n) || 0);

const dateFmt = new Intl.DateTimeFormat("es-DO", {
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

const CARD = "rounded-2xl border border-border bg-surface p-6";

const ORDER_STATUSES = [
  { value: "PENDING", label: "Pendiente" },
  { value: "PAID", label: "Pagado" },
  { value: "PREPARING", label: "En preparación" },
  { value: "READY_OR_SHIPPED", label: "Listo / Enviado" },
  { value: "DELIVERED", label: "Entregado" },
  { value: "CANCELLED", label: "Cancelado" },
];

const METHOD_LABEL = { CARD: "Tarjeta", CASH: "Efectivo contra entrega/retiro", TRANSFER: "Transferencia" };
const PAY_STATUS = {
  PENDING: { label: "Pendiente", style: "border-warning/30 bg-warning/5 text-warning" },
  APPROVED: { label: "Aprobado", style: "border-success/30 bg-success/5 text-success" },
  FAILED: { label: "Fallido", style: "border-danger/30 bg-danger/5 text-danger" },
  REFUNDED: { label: "Reembolsado", style: "border-border bg-light text-muted" },
};

const FROM_TO_LABEL = (s) => ORDER_STATUSES.find((x) => x.value === s)?.label ?? s;

export function AdminOrdenDetalle() {
  const { id } = useParams();
  const { toast } = useToast();

  const [order, setOrder] = useState(null);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");
  const [nextStatus, setNextStatus] = useState("");
  const [note, setNote] = useState("");
  const [updating, setUpdating] = useState(false);
  const [updatingPayment, setUpdatingPayment] = useState(false);

  const load = useCallback(async () => {
    setStatus("loading");
    setError("");
    try {
      const res = await getOrderByIdAdmin(id);
      const data = res?.data ?? res;
      setOrder(data);
      setNextStatus(data?.status ?? "PENDING");
      setNote("");
      setStatus("ready");
    } catch (err) {
      setError(err?.message || "No se pudo cargar la orden");
      setStatus("error");
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleUpdateStatus = async (e) => {
    e.preventDefault();
    if (!order || updating) return;
    if (nextStatus === order.status) {
      toast({ message: "La orden ya está en ese estado", tone: "warning" });
      return;
    }
    setUpdating(true);
    try {
      await updateOrderStatus(order.id, nextStatus, note.trim() || undefined);
      toast({ message: "Estado de la orden actualizado", tone: "success" });
      await load();
    } catch (err) {
      toast({ message: err?.message || "No se pudo actualizar el estado", tone: "danger" });
    } finally {
      setUpdating(false);
    }
  };

  const handlePayment = async (next) => {
    if (!order || updatingPayment) return;
    setUpdatingPayment(true);
    try {
      await updateOrderPayment(order.id, next);
      toast({ message: `Pago ${next === "APPROVED" ? "aprobado" : "actualizado"}`, tone: "success" });
      await load();
    } catch (err) {
      toast({ message: err?.message || "No se pudo actualizar el pago", tone: "danger" });
    } finally {
      setUpdatingPayment(false);
    }
  };

  if (status === "loading") {
    return (
      <div className="bg-light p-6 lg:p-8" aria-busy="true">
        <div className="mx-auto max-w-6xl space-y-6">
          <div className="h-8 w-64 animate-pulse rounded-lg bg-border/60" />
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="h-96 animate-pulse rounded-2xl bg-border/50 lg:col-span-2" />
            <div className="h-96 animate-pulse rounded-2xl bg-border/50" />
          </div>
        </div>
      </div>
    );
  }

  if (status === "error" || !order) {
    return (
      <div className="bg-light p-6 lg:p-8">
        <div className="mx-auto max-w-lg rounded-2xl border border-danger/30 bg-danger/5 p-8 text-center" role="alert">
          <AlertCircle size={36} className="mx-auto text-danger" />
          <h1 className="mt-4 text-lg font-extrabold text-ink">No se pudo cargar la orden</h1>
          <p className="mt-2 text-sm text-muted">{error}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              onClick={load}
              className="rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-hover"
            >
              Reintentar
            </button>
            <Link
              to="/admin/ordenes"
              className="rounded-lg border border-border bg-surface px-5 py-2.5 text-sm font-semibold text-ink transition hover:bg-light"
            >
              Volver a órdenes
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const address = order.address ?? null;
  const isDelivery = order.deliveryType === "DELIVERY";

  return (
    <div className="bg-light p-6 lg:p-8 print:bg-white print:p-0">
      <div className="mx-auto max-w-6xl">
        {/* Encabezado */}
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4 print:mb-4">
          <div>
            <Link
              to="/admin/ordenes"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted transition hover:text-primary print:hidden"
            >
              <ArrowLeft size={16} /> Volver a órdenes
            </Link>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
              Orden <span className="text-primary">#{order.orderNumber}</span>
            </h1>
            <p className="mt-1 text-sm text-muted">
              {order.createdAt ? dateFmt.format(new Date(order.createdAt)) : ""} · {isDelivery ? "Entrega a domicilio" : "Retiro en tienda"}
            </p>
          </div>
          <div className="flex items-center gap-2 print:hidden">
            <StatusBadge status={order.status} />
            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-lg border border-border bg-surface p-2.5 text-ink transition hover:bg-light"
              aria-label="Imprimir orden"
              title="Imprimir orden"
            >
              <Printer size={18} />
            </button>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* ======= Columna principal ======= */}
          <div className="space-y-6 lg:col-span-2">
            {/* Ítems */}
            <section className={CARD} aria-labelledby="order-items">
              <h2 id="order-items" className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-ink">
                <ShoppingCart size={18} className="text-primary" /> Productos
              </h2>
              <ul className="mt-4 divide-y divide-border">
                {order.items.map((item) => {
                  const img = resolveImageUrl(item.product?.images?.[0]?.url);
                  return (
                    <li key={item.id} className="flex items-center gap-4 py-4">
                      <div className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-xl border border-border bg-light">
                        {img ? (
                          <img src={img} alt={item.product?.name ?? item.productName} className="h-full w-full object-cover" loading="lazy" />
                        ) : (
                          <Package size={22} className="text-muted" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        {item.product?.id ? (
                          <Link to={`/admin/productos/${item.product.id}`} className="font-semibold text-ink transition hover:text-primary">
                            {item.productName}
                          </Link>
                        ) : (
                          <p className="font-semibold text-ink">{item.productName}</p>
                        )}
                        <p className="mt-0.5 text-xs text-muted">SKU: {item.sku}{item.product?.slug ? ` · /${item.product.slug}` : ""}</p>
                        {item.coveredItem && (
                          <p className="mt-1 inline-flex items-center gap-1.5 rounded-md bg-tech/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
                            <ShieldCheck size={12} /> Garantía de: {item.coveredItem.productName} ({item.coveredItem.sku})
                          </p>
                        )}
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-muted">{item.quantity} × {fmtMoney(item.unitPrice)}</p>
                        <p className="mt-0.5 font-extrabold tabular-nums text-ink">{fmtMoney(item.totalPrice)}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>

              {/* Totales */}
              <dl className="mt-2 space-y-1.5 border-t border-border pt-4 text-sm">
                <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="tabular-nums text-ink">{fmtMoney(order.subtotal)}</dd></div>
                <div className="flex justify-between"><dt className="text-muted">Envío</dt><dd className="tabular-nums text-ink">{fmtMoney(order.shippingCost)}</dd></div>
                <div className="flex justify-between"><dt className="text-muted">Impuestos</dt><dd className="tabular-nums text-ink">{fmtMoney(order.tax)}</dd></div>
                <div className="flex justify-between border-t border-border pt-2 text-base font-extrabold"><dt className="text-ink">Total</dt><dd className="tabular-nums text-ink">{fmtMoney(order.total)}</dd></div>
              </dl>
            </section>

            {/* Notas del cliente */}
            {order.notes && (
              <section className={CARD} aria-labelledby="order-notes">
                <h2 id="order-notes" className="flex items-center gap-2 text-base font-extrabold tracking-tight text-ink">
                  <StickyNote size={18} className="text-primary" /> Notas del cliente
                </h2>
                <p className="mt-2 whitespace-pre-line text-sm text-ink">{order.notes}</p>
              </section>
            )}

            {/* Historial */}
            <section className={CARD} aria-labelledby="order-history">
              <h2 id="order-history" className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-ink">
                <History size={18} className="text-primary" /> Historial de estados
              </h2>
              {order.statusHistory.length === 0 ? (
                <p className="mt-3 text-sm text-muted">Aún no hay cambios de estado registrados.</p>
              ) : (
                <ol className="mt-4 space-y-0 border-l-2 border-border pl-5">
                  {order.statusHistory.map((h) => (
                    <li key={h.id} className="relative pb-5 last:pb-1">
                      <span aria-hidden className="absolute -left-[27px] top-1.5 grid h-4 w-4 place-items-center rounded-full border-2 border-surface bg-primary" />
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-extrabold text-ink">{FROM_TO_LABEL(h.toStatus)}</span>
                        {h.fromStatus && (
                          <span className="text-xs text-muted">(desde {FROM_TO_LABEL(h.fromStatus)})</span>
                        )}
                        <span className="text-xs text-muted">· {h.changedBy?.name ?? "Sistema"} · {h.createdAt ? dateFmt.format(new Date(h.createdAt)) : ""}</span>
                      </div>
                      {h.note && <p className="mt-1 text-sm text-muted">{h.note}</p>}
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </div>

          {/* ======= Columna lateral ======= */}
          <div className="space-y-6">
            {/* Cambiar estado */}
            <form onSubmit={handleUpdateStatus} className={CARD} aria-labelledby="update-status">
              <h2 id="update-status" className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-ink">
                <CheckCircle2 size={18} className="text-primary" /> Actualizar estado
              </h2>
              <label htmlFor="next-status" className="mt-4 block text-sm font-semibold text-ink">Nuevo estado</label>
              <select
                id="next-status"
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value)}
                className="mt-2 h-11 w-full rounded-xl border border-border bg-surface px-4 text-ink focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/20"
              >
                {ORDER_STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
              <label htmlFor="status-note" className="mt-3 block text-sm font-semibold text-ink">Nota (opcional)</label>
              <textarea
                id="status-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={2}
                placeholder="Ej: listo para retiro en tienda"
                className="mt-2 w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-ink placeholder:text-muted focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/20"
              />
              <button
                type="submit"
                disabled={updating}
                className="mt-4 h-11 w-full rounded-xl bg-primary text-sm font-semibold text-white transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
              >
                {updating ? "Guardando..." : "Actualizar estado"}
              </button>
            </form>

            {/* Cliente */}
            <section className={CARD} aria-labelledby="order-customer">
              <h2 id="order-customer" className="flex items-center gap-2 text-base font-extrabold tracking-tight text-ink">
                <User size={18} className="text-primary" /> Cliente
              </h2>
              <p className="mt-2 font-semibold text-ink">{order.user?.name}</p>
              <p className="text-sm text-muted">{order.user?.email}</p>
              <p className="mt-1 text-xs text-muted">ID: {order.user?.id} · {order.user?.role}</p>
            </section>

            {/* Entrega */}
            <section className={CARD} aria-labelledby="order-delivery">
              <h2 id="order-delivery" className="flex items-center gap-2 text-base font-extrabold tracking-tight text-ink">
                {isDelivery ? <MapPin size={18} className="text-primary" /> : <Truck size={18} className="text-primary" />}
                {isDelivery ? "Dirección de entrega" : "Retiro en tienda"}
              </h2>
              {!isDelivery ? (
                <p className="mt-2 text-sm text-muted">El cliente retirará su pedido en la tienda.</p>
              ) : address ? (
                <address className="mt-2 text-sm not-italic leading-6 text-ink">
                  <p className="flex items-center gap-2 font-semibold">
                    {address.recipient}
                    {address.label && <span className="rounded-md border border-border bg-light px-2 py-0.5 text-[11px] font-semibold text-muted">{address.label}</span>}
                    {address.isDefault && <span className="rounded-md bg-primary/10 px-2 py-0.5 text-[11px] font-bold text-primary">Predeterminada</span>}
                  </p>
                  <p>{address.street}{address.sector ? `, ${address.sector}` : ""}</p>
                  <p>{address.city}{address.province ? `, ${address.province}` : ""}</p>
                  {address.phone && <p>Tel: {address.phone}</p>}
                  {address.reference && <p className="text-muted">Ref: {address.reference}</p>}
                </address>
              ) : (
                <p className="mt-2 text-sm text-muted">Sin dirección registrada.</p>
              )}
            </section>

            {/* Pago(s) */}
            <section className={CARD} aria-labelledby="order-payments">
              <h2 id="order-payments" className="flex items-center gap-2 text-base font-extrabold tracking-tight text-ink">
                <CreditCard size={18} className="text-primary" /> Pago
                <span className="ml-auto rounded bg-light px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-muted">
                  Simulado
                </span>
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {order.payments[0]?.status !== "APPROVED" && (
                  <button
                    type="button"
                    onClick={() => handlePayment("APPROVED")}
                    disabled={updatingPayment}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-success px-3 text-xs font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
                  >
                    <CheckCircle2 size={14} /> Aprobar pago
                  </button>
                )}
                {order.payments[0]?.status !== "FAILED" && (
                  <button
                    type="button"
                    onClick={() => handlePayment("FAILED")}
                    disabled={updatingPayment}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-danger/50 px-3 text-xs font-semibold text-danger transition hover:bg-danger/5 disabled:opacity-60"
                  >
                    <AlertCircle size={14} /> Marcar fallido
                  </button>
                )}
                <p className="w-full text-xs text-muted">
                  Proyecto académico: no hay pasarela real. Aprobar el pago mueve la orden a “Pagado”.
                </p>
              </div>
              <ul className="mt-3 space-y-3">
                {order.payments.map((p) => {
                  const style = PAY_STATUS[p.status] ?? PAY_STATUS.PENDING;
                  return (
                    <li key={p.id} className="rounded-xl border border-border p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-ink">{METHOD_LABEL[p.method] ?? p.method}</span>
                        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${style.style}`}>{style.label}</span>
                      </div>
                      <p className="mt-1.5 text-sm tabular-nums text-muted">{fmtMoney(p.amount)} · {p.currency}</p>
                      {p.paidAt && <p className="text-xs text-muted">Pagado: {dateFmt.format(new Date(p.paidAt))}</p>}
                      {p.gateway && <p className="text-xs text-muted">Pasarela: {p.gateway}{p.gatewayRef ? ` · ref ${p.gatewayRef}` : ""}</p>}
                    </li>
                  );
                })}
              </ul>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
