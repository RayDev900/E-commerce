import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, Check, Cpu, Heart, ImageOff, ShoppingCart } from "lucide-react";

import { useFavoritesMaybe } from "../../context/FavoritesContext";
import { fmt, normalize, toList, toneFor } from "../../utils/products";

// Las utilidades viven en utils/products.js; se re-exportan aquí para que los
// imports existentes (CatalogoPage, ProductoDetallePage, etc.) sigan funcionando.
export { fmt, normalize, toList, toneFor };

/* ------------------------------------------------------------------ */
/*  Tarjeta de producto (también la usa CatalogoPage)                  */
/* ------------------------------------------------------------------ */

export function ProductCard({ product, index, wished, onToggleWish, onAdd }) {
  const favs = useFavoritesMaybe();
  const isWished = favs ? favs.has(product.id) : wished;
  const handleWish = () => (favs ? favs.toggle(product) : onToggleWish?.(product));
  const [broken, setBroken] = useState(false);
  const [added, setAdded] = useState(false);

  const { name, slug, price, oldPrice, stock, image, categoryId, categoryName, specs } = product;
  const tone = product.tone ?? toneFor(categoryId ?? categoryName);
  const soldOut = stock !== null && stock !== undefined && Number(stock) <= 0;
  const low = !soldOut && stock !== null && stock !== undefined && Number(stock) <= 5;
  const discount = oldPrice && oldPrice > price ? Math.round((1 - price / oldPrice) * 100) : 0;
  const showImage = image && !broken;

  const handleAdd = () => {
    onAdd(product);
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  };

  return (
    <article
      className="pr-card group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-surface transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-ink/10"
      style={{ "--i": Math.min(index, 11) }}
    >
      {/* Imagen (siempre la de la BD) */}
      <div className="relative">
        <Link
          to={`/producto/${slug}`}
          aria-label={`Ver ${name}`}
          className="relative block aspect-[4/3] overflow-hidden bg-light focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
        >
          {showImage ? (
            <img
              src={image}
              alt={name}
              loading="lazy"
              decoding="async"
              onError={() => setBroken(true)}
              className={`h-full w-full object-contain p-6 transition duration-500 group-hover:scale-105 ${
                soldOut ? "opacity-50 grayscale" : ""
              }`}
            />
          ) : (
            <div
              className="grid h-full w-full place-items-center"
              style={{ background: `color-mix(in oklab, ${tone} 12%, white)`, color: tone }}
            >
              {image && broken ? <ImageOff size={44} strokeWidth={1.25} /> : <Cpu size={52} strokeWidth={1.1} />}
            </div>
          )}
        </Link>

        {/* Etiquetas */}
        <div className="pointer-events-none absolute left-3 top-3 flex flex-col items-start gap-1.5">
          {discount > 0 && !soldOut && (
            <span className="rounded-md bg-sale px-2 py-1 text-xs font-bold text-white">-{discount}%</span>
          )}
          {low && (
            <span className="rounded-md bg-warning px-2 py-1 text-xs font-bold text-ink">Últimas {stock}</span>
          )}
          {soldOut && <span className="rounded-md bg-ink px-2 py-1 text-xs font-bold text-white">Agotado</span>}
        </div>

        {/* Favoritos */}
        <button
          type="button"
          onClick={handleWish}
          aria-pressed={isWished}
          aria-label={isWished ? `Quitar ${name} de favoritos` : `Guardar ${name} en favoritos`}
          className={`absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full border bg-surface/90 transition hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
            isWished ? "border-sale text-sale" : "border-border text-muted hover:text-sale"
          }`}
        >
          <Heart size={18} fill={isWished ? "currentColor" : "none"} />
        </button>
      </div>

      {/* Contenido */}
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        {categoryName && (
          <p
            className="flex items-center gap-1.5 text-xs font-semibold"
            style={{ color: `color-mix(in oklab, ${tone} 70%, black)` }}
          >
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: tone }} />
            {categoryName}
          </p>
        )}

        <h3 className="mt-1.5 line-clamp-2 min-h-[2.75rem] text-base font-bold leading-snug text-ink">
          <Link to={`/producto/${slug}`} className="hover:text-primary focus-visible:outline-2 focus-visible:outline-primary">
            {name}
          </Link>
        </h3>

        {specs.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {specs.slice(0, 3).map(([k, v]) => (
              <li key={k} title={String(k)} className="max-w-full truncate rounded-md bg-light px-2 py-1 text-xs text-muted">
                {String(v)}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-auto flex items-end justify-between gap-3 pt-5">
          <div>
            {discount > 0 && <p className="text-sm text-muted line-through">${fmt(oldPrice)}</p>}
            <p className="text-xl font-extrabold tabular-nums text-ink">${fmt(price)}</p>
          </div>

          <button
            type="button"
            onClick={handleAdd}
            disabled={soldOut}
            aria-label={`Agregar ${name} al carrito`}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white transition active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:bg-border disabled:text-muted ${
              added ? "bg-success" : "bg-primary hover:bg-primary-hover"
            }`}
          >
            {added ? <Check size={18} /> : <ShoppingCart size={18} />}
            {soldOut ? "Agotado" : added ? "Agregado" : "Agregar"}
          </button>
        </div>
      </div>
    </article>
  );
}

export function SkeletonCard() {
  return (
    <div className="animate-pulse overflow-hidden rounded-2xl border border-border bg-surface" aria-hidden>
      <div className="aspect-[4/3] bg-light" />
      <div className="space-y-3 p-5">
        <div className="h-3 w-1/3 rounded bg-light" />
        <div className="h-4 w-4/5 rounded bg-light" />
        <div className="h-4 w-3/5 rounded bg-light" />
        <div className="flex items-end justify-between pt-4">
          <div className="h-6 w-24 rounded bg-light" />
          <div className="h-10 w-28 rounded-lg bg-light" />
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Carrusel tipo coverflow — los productos llegan desde la API        */
/* ------------------------------------------------------------------ */

const SLOTS = {
  0: { x: 0, s: 1, o: 1, dim: 0 },
  1: { x: 0.8, s: 0.84, o: 1, dim: 0.1 },
  2: { x: 1.4, s: 0.7, o: 0.75, dim: 0.2 },
};
const HIDDEN = { x: 0, s: 0.6, o: 0, dim: 0.2 };

export default function ProductosSection({
  products = [],
  onAddToCart = () => {},
  onToggleWishlist = () => {},
}) {
  const [active, setActive] = useState(0);
  const [wished, setWished] = useState(() => new Set());
  const drag = useRef({ x: 0, down: false, moved: false });

  const n = products.length;
  if (n === 0) return null;

  const R = n >= 5 ? 2 : 1;
  const go = (dir) => setActive((a) => (a + dir + n) % n);
  const offsetOf = (i) => {
    let d = (((i - active) % n) + n) % n;
    if (d > n / 2) d -= n;
    return d;
  };

  const current = products[active];
  const currentTone = toneFor(current.categoryId ?? current.categoryName);

  const toggleWish = (product) =>
    setWished((prev) => {
      const next = new Set(prev);
      const on = !next.has(product.id);
      on ? next.add(product.id) : next.delete(product.id);
      onToggleWishlist(product, on);
      return next;
    });

  const onPointerDown = (e) => {
    drag.current = { x: e.clientX, down: true, moved: false };
  };
  const onPointerUp = (e) => {
    if (!drag.current.down) return;
    const dx = e.clientX - drag.current.x;
    drag.current.down = false;
    if (Math.abs(dx) > 50) {
      drag.current.moved = true;
      go(dx < 0 ? 1 : -1);
    }
  };
  const onClickCapture = (e) => {
    if (drag.current.moved) {
      e.preventDefault();
      e.stopPropagation();
      drag.current.moved = false;
    }
  };
  const onKeyDown = (e) => {
    if (e.key === "ArrowRight") go(1);
    if (e.key === "ArrowLeft") go(-1);
  };

  const circle =
    "grid h-10 w-10 place-items-center rounded-full border border-border bg-surface text-ink transition hover:border-ink hover:bg-ink hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

  return (
    <section id="productos" className="overflow-hidden bg-surface px-6 py-16 sm:py-20" style={{ fontFamily: "'Sora', system-ui, sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800&display=swap');
        .pr-card { animation: pr-in .55s cubic-bezier(.2,.7,.2,1) backwards; animation-delay: calc(var(--i) * 70ms); }
        .cf-item { transition: transform .65s cubic-bezier(.22,.9,.28,1), opacity .5s ease, visibility .65s, box-shadow .65s ease; will-change: transform; }
        .cf-dim { transition: opacity .5s ease; }
        .cf-glow { transition: background-color .8s ease; }
        @keyframes pr-in { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: none; } }
        @media (prefers-reduced-motion: reduce) {
          .pr-card { animation: none; }
          .cf-item, .cf-dim, .cf-glow { transition: none; }
        }
      `}</style>

      <div className="mx-auto max-w-7xl">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <h2 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">Productos destacados</h2>
          <Link
            to="/catalogo"
            className="group inline-flex items-center gap-1.5 font-semibold text-primary transition-colors hover:text-primary-hover focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
          >
            Ver todo el catálogo
            <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
          </Link>
        </div>

        <div role="region" aria-roledescription="carrusel" aria-label="Productos destacados" onKeyDown={onKeyDown} className="mt-6">
          <div
            className="relative mx-auto h-[31rem] [--cw:17.5rem] sm:[--cw:20rem]"
            style={{ touchAction: "pan-y" }}
            onPointerDown={onPointerDown}
            onPointerUp={onPointerUp}
            onPointerCancel={() => (drag.current.down = false)}
            onClickCapture={onClickCapture}
            onDragStart={(e) => e.preventDefault()}
          >
            <div
              aria-hidden
              className="cf-glow pointer-events-none absolute left-1/2 top-1/2 h-[22rem] w-[22rem] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-20 blur-3xl"
              style={{ background: currentTone }}
            />

            {products.map((p, i) => {
              const d = offsetOf(i);
              const abs = Math.abs(d);
              const visible = abs <= R;
              const slot = visible ? SLOTS[abs] : HIDDEN;
              const isActive = d === 0;
              const sign = Math.sign(d);

              return (
                <div
                  key={p.id}
                  role="group"
                  aria-roledescription="diapositiva"
                  aria-label={`${i + 1} de ${n}`}
                  aria-hidden={!isActive}
                  className="cf-item absolute left-0 top-0 h-full rounded-2xl"
                  style={{
                    left: "50%",
                    width: "var(--cw)",
                    transform: `translateX(calc(-50% + ${sign * slot.x} * var(--cw))) scale(${slot.s})`,
                    opacity: slot.o,
                    visibility: visible ? "visible" : "hidden",
                    zIndex: visible ? 30 - abs * 10 : 0,
                    boxShadow: isActive
                      ? "0 36px 60px -24px rgba(15,23,42,.4), 0 12px 24px -12px rgba(15,23,42,.18)"
                      : "0 14px 28px -16px rgba(15,23,42,.3)",
                  }}
                >
                  <div ref={(el) => el && (el.inert = !isActive)} className="h-full">
                    <ProductCard
                      product={p}
                      index={i}
                      wished={wished.has(p.id)}
                      onToggleWish={toggleWish}
                      onAdd={onAddToCart}
                    />
                  </div>

                  <div aria-hidden className="cf-dim pointer-events-none absolute inset-0 rounded-2xl bg-ink" style={{ opacity: slot.dim }} />

                  {!isActive && visible && (
                    <button
                      type="button"
                      onClick={() => setActive(i)}
                      aria-label={`Ver ${p.name}`}
                      className="absolute inset-0 cursor-pointer rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    />
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-6 flex items-center justify-center gap-4">
            <button type="button" onClick={() => go(-1)} aria-label="Producto anterior" className={circle}>
              <ArrowLeft size={18} />
            </button>
            <span className="min-w-14 text-center text-sm font-semibold tabular-nums text-muted" aria-live="polite">
              {String(active + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
              <span className="sr-only">: {current.name}</span>
            </span>
            <button type="button" onClick={() => go(1)} aria-label="Producto siguiente" className={circle}>
              <ArrowRight size={18} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
