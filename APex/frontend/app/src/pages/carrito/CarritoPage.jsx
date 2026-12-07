import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  CreditCard,
  Loader2,
  Minus,
  Plus,
  RefreshCw,
  ShoppingCart,
  Trash2,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import {
  clearCart,
  getCart,
  normalizeCart,
  removeFromCart,
  updateCartItem,
} from "../../services/cart.service";

const fmt = (n) => new Intl.NumberFormat("es-DO").format(n);

const card = "rounded-2xl border border-border bg-surface";
const inputBase =
  "h-10 w-16 rounded-xl border border-border bg-surface px-2 text-center text-sm text-ink focus:outline-none focus:ring-2 focus-ring-primary/20 disabled:cursor-not-allowed disabled:bg-light";

export default function CarritoPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [cart, setCart] = useState(null);
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState(new Set()); // productIds being updated
  const [removing, setRemoving] = useState(new Set());
  const [notice, setNotice] = useState(null); // { tone, message }

  const showNotice = (tone, message) => {
    setNotice({ tone, message });
    setTimeout(() => setNotice(null), 4000);
  };

  useEffect(() => {
    if (!user) {
      setStatus("error");
      setError("Debes iniciar sesión para ver tu carrito");
      return;
    }
    let ignore = false;
    setStatus("loading");
    getCart()
      .then((data) => {
        if (!ignore) {
          // La API envuelve en { message, data }; guardamos el carrito pelado
          // para que las actualizaciones locales (qty, remove) sean consistentes
          setCart(data?.data ?? data ?? null);
          setStatus("ready");
        }
      })
      .catch((err) => {
        if (!ignore) {
          setError(err?.message || "No se pudo cargar el carrito");
          setStatus("error");
        }
      });
    return () => {
      ignore = true;
    };
  }, [user]);

  const { items = [], itemCount = 0, subtotal = 0 } = normalizeCart(cart);

  const handleQtyChange = async (productId, delta) => {
    const item = items.find((i) => i.id === productId);
    if (!item) return;
    const newQty = item.qty + delta;
    if (newQty < 1) return;

    setUpdating((prev) => new Set([...prev, productId]));
    try {
      await updateCartItem(productId, newQty);
      setCart((c) => {
        if (!c) return c;
        const updatedItems = (c.items ?? []).map((it) =>
          it.productId === productId ? { ...it, quantity: newQty } : it
        );
        return { ...c, items: updatedItems };
      });
      showNotice("success", "Cantidad actualizada");
    } catch (err) {
      showNotice("error", err?.message || "No se pudo actualizar la cantidad");
    } finally {
      setUpdating((prev) => {
        const next = new Set(prev);
        next.delete(productId);
        return next;
      });
    }
  };

  const handleRemove = async (productId) => {
    setRemoving((prev) => new Set([...prev, productId]));
    try {
      await removeFromCart(productId);
      setCart((c) => {
        if (!c) return c;
        return {
          ...c,
          items: (c.items ?? []).filter((it) => it.productId !== productId),
        };
      });
      showNotice("success", "Producto eliminado del carrito");
    } catch (err) {
      showNotice("error", err?.message || "No se pudo eliminar el producto");
    } finally {
      setRemoving((prev) => {
        const next = new Set(prev);
        next.delete(productId);
        return next;
      });
    }
  };

  const handleClear = async () => {
    if (!window.confirm("¿Vaciar todo el carrito?")) return;
    try {
      await clearCart();
      setCart(null);
      setNotice({ tone: "success", message: "Carrito vaciado" });
      setTimeout(() => setNotice(null), 3000);
    } catch (err) {
      showNotice("error", err?.message || "No se pudo vaciar el carrito");
    }
  };

  const handleCheckout = () => {
    if (items.length === 0) return;
    navigate("/checkout");
  };

  if (status === "loading") {
    return (
      <main className="min-h-[70vh] bg-light text-ink px-6 py-20">
        <div className="mx-auto max-w-md text-center">
          <Loader2 size={32} className="mx-auto animate-spin text-primary mb-4" />
          <p className="text-muted">Cargando tu carrito...</p>
        </div>
      </main>
    );
  }

  if (status === "error") {
    return (
      <main className="min-h-[70vh] bg-light text-ink px-6 py-20">
        <div className="mx-auto max-w-md rounded-2xl border border-danger/30 bg-danger/5 p-10 text-center" role="alert">
          <ShoppingCart size={40} className="mx-auto text-danger mb-4" />
          <h2 className="text-lg font-bold">No se pudo cargar el carrito</h2>
          <p className="mt-2 text-sm text-muted">{error}</p>
          {user ? (
            <button
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-white transition hover:bg-primary-hover"
            >
              <RefreshCw size={16} /> Reintentar
            </button>
          ) : (
            <Link
              to="/login?redirect=/carrito"
              className="mt-6 inline-flex rounded-lg border border-border bg-surface px-6 py-3 text-sm font-semibold transition hover:bg-white"
            >
              Iniciar sesión
            </Link>
          )}
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-[70vh] bg-light text-ink px-6 py-10 sm:py-14" style={{ fontFamily: "'Sora', system-ui, sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800&display=swap');
        @keyframes cart-bump { 0% { transform: scale(1); } 40% { transform: scale(1.05); } 100% { transform: scale(1); } }
        .cart-bump { animation: cart-bump 0.2s ease-out; }
      `}</style>

      {notice && (
        <div className="mx-auto max-w-7xl mb-6">
          <div
            className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${
              notice.tone === "success"
                ? "border-success/30 bg-success/8 text-success"
                : "border-danger/30 bg-danger/5 text-danger"
            }`}
          >
            {notice.tone === "success" ? (
              <CreditCard size={18} className="mt-0.5 shrink-0" />
            ) : (
              <Trash2 size={18} className="mt-0.5 shrink-0" />
            )}
            <span>{notice.message}</span>
          </div>
        </div>
      )}

      <div className="mx-auto max-w-7xl">
        <nav aria-label="Ruta" className="mb-6 text-sm text-muted">
          <Link to="/" className="hover:text-primary">Inicio</Link>
          <span className="mx-2">/</span>
          <span className="font-medium text-ink">Tu carrito</span>
        </nav>

        <h1 className="mb-8 text-3xl font-extrabold tracking-tight">Tu carrito de compras</h1>

        {itemCount === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-surface px-10 py-20 text-center">
            <ShoppingCart size={48} className="mx-auto text-slate-600 mb-6" />
            <h2 className="text-xl font-bold">Tu carrito está vacío</h2>
            <p className="mt-2 text-sm text-muted">Agrega productos desde el catálogo para continuar con tu compra.</p>
            <Link
              to="/catalogo"
              className="mt-6 inline-flex rounded-lg bg-primary px-7 py-3 text-sm font-semibold text-white transition hover:bg-primary-hover"
            >
              <ArrowRight size={16} className="mt-0.5 mr-2" />
              Explorar el catálogo
            </Link>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
            {/* Lista de productos */}
            <div className="space-y-5">
              {items.map((item) => (
                <article
                  key={item.id}
                  className={`${card} p-5 flex items-center gap-4 group`}
                  style={{ animation: "cart-bump 0.3s ease-out" }}
                >
                  <div className="relative shrink-0">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.name}
                        className="h-20 w-20 rounded-xl object-cover bg-light"
                        loading="lazy"
                      />
                    ) : (
                      <div className="h-20 w-20 rounded-xl bg-light flex items-center justify-center text-slate-400">
                        <ShoppingCart size={20} />
                      </div>
                    )}
                    {item.stock !== null && item.stock === 0 && (
                      <span className="absolute inset-0 flex items-center justify-center rounded-xl bg-black/50 text-xs font-bold text-white">
                        Sin stock
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/producto/${item.slug}`}
                      className="block"
                    >
                      <p className="truncate font-medium text-ink group-hover:text-primary transition-colors">
                        {item.name}
                      </p>
                    </Link>
                    {item.stock !== null && item.stock <= 5 && item.stock > 0 && (
                      <p className="mt-1 text-xs text-warning font-semibold">
                        Quedan solo {item.stock} unidad(es)
                      </p>
                    )}
                    <p className="mt-1 text-sm font-semibold tabular-nums">${fmt(item.price)}</p>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleQtyChange(item.id, -1)}
                      disabled={updating.has(item.id) || item.qty <= 1}
                      aria-label="Disminuir cantidad"
                      className="rounded-lg p-1.5 border border-border bg-surface text-ink transition hover:bg-light disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Minus size={16} />
                    </button>

                    <input
                      type="number"
                      value={item.qty}
                      min="1"
                      readOnly
                      className={inputBase}
                      aria-label="Cantidad"
                    />

                    <button
                      type="button"
                      onClick={() => handleQtyChange(item.id, 1)}
                      disabled={updating.has(item.id) || (item.stock !== null && item.qty >= item.stock)}
                      aria-label="Aumentar cantidad"
                      className="rounded-lg p-1.5 border border-border bg-surface text-ink transition hover:bg-light disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Plus size={16} />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRemove(item.id)}
                      disabled={removing.has(item.id)}
                      aria-label={`Quitar ${item.name}`}
                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-danger/15 hover:text-danger disabled:opacity-50"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>

                  <p className="font-bold tabular-nums text-right">${fmt(item.price * item.qty)}</p>
                </article>
              ))}
            </div>

            {/* Resumen */}
            <aside className={`${card} p-6 sticky top-24`}>
              <h2 className="mb-6 text-lg font-bold">Resumen del pedido</h2>

              <div className="space-y-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted">Subtotal ({itemCount} producto{s(itemCount)})</span>
                  <span className="font-semibold tabular-nums">${fmt(subtotal)}</span>
                </div>

                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted">Envío</span>
                  <span className="text-success font-semibold">Gratis</span>
                </div>

                <div className="h-px bg-border my-4"></div>

                <div className="flex items-center justify-between text-lg font-bold">
                  <span>Total</span>
                  <span className="tabular-nums">${fmt(subtotal)}</span>
                </div>

                <button
                  type="button"
                  onClick={handleCheckout}
                  disabled={itemCount === 0}
                  className="mt-6 block w-full rounded-xl bg-primary py-4 text-center text-sm font-semibold text-white transition hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-primary/30"
                >
                  {itemCount === 0 ? "Tu carrito está vacío" : "Ir al checkout"}
                  <ArrowRight size={18} className="ml-2 mt-0.5" />
                </button>

                <p className="mt-4 text-xs text-center text-muted">
                  Pago simulado · proyecto académico. No se realiza ningún cobro real.
                </p>
              </div>

              <button
                type="button"
                onClick={handleClear}
                className="mt-4 block w-full rounded-xl border border-border px-4 py-3 text-center text-sm font-semibold text-ink transition hover:bg-light"
              >
                <Trash2 size={16} className="mr-2 mt-0.5" /> Vaciar carrito
              </button>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}

function s(n) {
  return n !== 1 ? "s" : "";
}
