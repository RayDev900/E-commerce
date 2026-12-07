import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, CircuitBoard, Cpu, Keyboard, Mouse } from "lucide-react";

import { fmt } from "./ProductSection";
import { getFeaturedProducts } from "../../services/product.service.js";
import { normalize } from "../../utils/products.js";
import pcImage from "../../../assets/pc.png";

// La oferta destacada se resuelve por slug desde /api/products/featured,
// igual que el carrusel y la ficha de producto.
const DEAL_SLUG = "titan-obsidian-x";
const DEAL_TOTAL_UNITS = 20; // unidades que entraron en la promoción

// "Hasta -X%" por categoría. Cada mosaico lleva al catálogo con ese filtro.
const TILES = [
  { slug: "tarjetas-gpu", name: "Tarjetas GPU", upTo: 12, icon: CircuitBoard, c: "var(--color-gaming, #7c3aed)" },
  { slug: "procesadores", name: "Procesadores", upTo: 15, icon: Cpu, c: "var(--color-primary, #2563eb)" },
  { slug: "teclados", name: "Teclados", upTo: 20, icon: Keyboard, c: "var(--color-accent, #f97316)" },
  { slug: "ratones", name: "Ratones Ultra", upTo: 18, icon: Mouse, c: "var(--color-tech, #22d3ee)" },
];

/* ------------------------------------------------------------------ */
/*  Cuenta regresiva                                                   */
/*  Sin `endsAt`, la oferta se reinicia cada semana (hasta el domingo  */
/*  a las 23:59:59) para que el contador nunca llegue a cero.          */
/* ------------------------------------------------------------------ */

const endOfWeek = () => {
  const now = new Date();
  const daysLeft = (7 - now.getDay()) % 7;
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + daysLeft, 23, 59, 59).getTime();
};

function useCountdown(endsAtProp) {
  const fixed = endsAtProp ? new Date(endsAtProp).getTime() : null;
  const [end, setEnd] = useState(() => fixed ?? endOfWeek());
  const [left, setLeft] = useState(() => Math.max(0, (fixed ?? endOfWeek()) - Date.now()));

  useEffect(() => {
    const target = fixed ?? end;
    const tick = () => {
      const remaining = target - Date.now();
      if (remaining <= 0 && fixed === null) {
        const next = endOfWeek();
        setEnd(next);
        setLeft(Math.max(0, next - Date.now()));
      } else {
        setLeft(Math.max(0, remaining));
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [fixed, end]);

  const total = Math.floor(left / 1000);
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
    done: left <= 0,
  };
}

function Unit({ value, label }) {
  const text = String(value).padStart(2, "0");
  return (
    <div className="min-w-16 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-center">
      <div className="flex justify-center text-3xl font-extrabold tabular-nums leading-none" aria-hidden>
        {text.split("").map((ch, i) => (
          // la `key` cambia con el dígito: cada cambio repite la animación de caída
          <span key={`${i}-${ch}`} className="of-digit inline-block">
            {ch}
          </span>
        ))}
      </div>
      <div className="mt-1.5 text-[11px] text-slate-400">{label}</div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Sección                                                            */
/* ------------------------------------------------------------------ */

export default function OfertasSection({ endsAt }) {
  const { days, hours, minutes, seconds, done } = useCountdown(endsAt);
  const [deal, setDeal] = useState(null);

  useEffect(() => {
    let ignore = false;
    getFeaturedProducts()
      .then((data) => {
        const list = Array.isArray(data) ? data : data?.products ?? data?.data ?? [];
        const found = list.find((p) => p.slug === DEAL_SLUG);
        if (!ignore && found) setDeal(normalize(found));
      })
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, []);

  const gridRef = useRef(null);
  // Arranca visible: la animación de entrada es decorativa, no debe poder
  // dejar la sección vacía si el IntersectionObserver no dispara.
  const [shown, setShown] = useState(true);

  // Las tarjetas entran (y la barra de stock se llena) cuando la sección aparece en pantalla.
  // Depende de `deal`: mientras es null el componente no renderiza y el ref aún no existe.
  useEffect(() => {
    if (!deal) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || !("IntersectionObserver" in window)) {
      setShown(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    if (gridRef.current) io.observe(gridRef.current);
    // Respaldo: si el observer no dispara (pestaña en segundo plano, navegador
    // headless, etc.) el contenido igual debe ser visible.
    const fallback = setTimeout(() => setShown(true), 1200);
    return () => {
      clearTimeout(fallback);
      io.disconnect();
    };
  }, [deal]);

  if (!deal) return null;

  const discount = deal.oldPrice ? Math.round((1 - deal.price / deal.oldPrice) * 100) : 0;
  const savings = deal.oldPrice ? deal.oldPrice - deal.price : 0;
  const left = deal.stock ?? DEAL_TOTAL_UNITS;
  const soldPct = Math.min(100, Math.max(0, Math.round(((DEAL_TOTAL_UNITS - left) / DEAL_TOTAL_UNITS) * 100)));

  return (
    <section
      id="ofertas"
      className="relative overflow-hidden bg-dark px-6 pb-16 pt-20 text-white sm:pb-20 sm:pt-24"
      style={{ fontFamily: "'Sora', system-ui, sans-serif" }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800&display=swap');

        /* Cinta de oferta en el borde superior */
        .of-tape {
          background-image: linear-gradient(135deg,
            var(--color-sale, #e11d48) 25%, var(--color-accent, #f97316) 25% 50%,
            var(--color-sale, #e11d48) 50% 75%, var(--color-accent, #f97316) 75%);
          background-size: 28px 28px;
          animation: of-tape 1.6s linear infinite;
        }
        .of-digit { animation: of-tick .4s cubic-bezier(.2,.7,.2,1); }
        .of-bob { animation: of-bob 5.5s ease-in-out infinite; }
        .of-ring { animation: of-ring 2.4s ease-out infinite; }
        .of-outline { color: transparent; -webkit-text-stroke: 2px var(--color-sale, #e11d48); }

        .of-tile {
          background: color-mix(in oklab, var(--c) 13%, #151b2e);
          border: 1px solid color-mix(in oklab, var(--c) 38%, transparent);
          transition: transform .28s cubic-bezier(.2,.7,.2,1), border-color .28s, box-shadow .28s;
        }
        .of-tile:hover, .of-tile:focus-visible {
          transform: translateY(-5px); border-color: var(--c);
          box-shadow: 0 18px 34px -16px color-mix(in oklab, var(--c) 80%, transparent);
        }
        .of-tile:focus-visible { outline: 2px solid var(--c); outline-offset: 3px; }
        .of-tile .of-icon { transition: transform .35s cubic-bezier(.2,.7,.2,1); }
        .of-tile:hover .of-icon { transform: rotate(-10deg) scale(1.08); }
        .of-tile .of-go { opacity: 0; transform: translate(-6px, 6px); transition: opacity .25s, transform .25s; }
        .of-tile:hover .of-go, .of-tile:focus-visible .of-go { opacity: 1; transform: none; }
        .of-bar { transition: width 1.4s cubic-bezier(.2,.7,.2,1) .5s; }

        /* Fans de la ilustración (mismos nombres que en ProductosSection) */
        .ps-spin { transform-box: fill-box; transform-origin: center; animation: of-spin linear infinite; }
        .ps-pulse { animation: of-pulse 2.6s ease-in-out infinite; }

        .of-pending .of-item { opacity: 0; }
        .of-is-in .of-item { animation: of-in .7s cubic-bezier(.2,.7,.2,1) backwards; animation-delay: calc(var(--i) * 90ms); }

        @keyframes of-tape { to { background-position: 28px 0; } }
        @keyframes of-tick { from { opacity: 0; transform: translateY(-45%); } to { opacity: 1; transform: none; } }
        @keyframes of-bob { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-12px); } }
        @keyframes of-ring { 0% { transform: scale(1); opacity: .55; } 100% { transform: scale(1.7); opacity: 0; } }
        @keyframes of-spin { to { transform: rotate(360deg); } }
        @keyframes of-pulse { 0%,100% { opacity: .55; } 50% { opacity: 1; } }
        @keyframes of-in { from { opacity: 0; transform: translateY(24px) scale(.98); } to { opacity: 1; transform: none; } }

        @media (prefers-reduced-motion: reduce) {
          .of-tape, .of-digit, .of-bob, .of-ring, .ps-spin, .ps-pulse, .of-is-in .of-item { animation: none !important; }
          .of-tile, .of-icon, .of-go, .of-bar { transition: none !important; }
        }
      `}</style>

      {/* Cinta animada y luces de fondo */}
      <div aria-hidden className="of-tape absolute inset-x-0 top-0 h-2" />
      <div
        aria-hidden
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(45% 55% at 0% 0%, rgba(225,29,72,.22), transparent 70%), radial-gradient(45% 55% at 100% 100%, rgba(249,115,22,.18), transparent 70%)",
        }}
      />

      <div className="relative mx-auto max-w-7xl">
        {/* Encabezado + cuenta regresiva */}
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-6">
          <div>
            <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Ofertas de la semana</h2>
            <p className="mt-2 max-w-md text-slate-400">
              Precios rebajados en equipos y componentes, solo mientras dure el contador.
            </p>
          </div>

          <div
            role="timer"
            aria-label={
              done
                ? "La oferta terminó"
                : `Termina en ${days} días, ${hours} horas, ${minutes} minutos y ${seconds} segundos`
            }
            className="flex items-center gap-2.5"
          >
            <Unit value={days} label="días" />
            <Unit value={hours} label="horas" />
            <Unit value={minutes} label="min" />
            <Unit value={seconds} label="seg" />
          </div>
        </div>

        <div ref={gridRef} className={`mt-10 grid gap-5 lg:grid-cols-[1.3fr_1fr] ${shown ? "of-is-in" : "of-pending"}`}>
          {/* ================= Oferta destacada ================= */}
          <div
            className="of-item rounded-3xl p-px"
            style={{
              "--i": 0,
              background:
                "linear-gradient(135deg, var(--color-sale, #e11d48), var(--color-accent, #f97316) 55%, rgba(255,255,255,.08))",
            }}
          >
            <article className="grid h-full overflow-hidden rounded-[calc(1.5rem-1px)] bg-dark-surface md:grid-cols-[1fr_0.95fr]">
              <div className="flex flex-col p-7 sm:p-9">
                <p className="text-sm font-semibold text-tech">{deal.categoryName}</p>
                <h3 className="mt-2 text-3xl font-extrabold leading-tight sm:text-4xl">{deal.name}</h3>
                <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-400">
                  Ensamblada a mano, con refrigeración líquida y 72 horas de pruebas de estrés.
                </p>

                <div className="mt-6 flex flex-wrap items-end gap-x-4 gap-y-1">
                  <p className="text-4xl font-extrabold tabular-nums">${fmt(deal.price)}</p>
                  <p className="pb-1 text-lg text-slate-500 line-through">${fmt(deal.oldPrice)}</p>
                </div>
                <p className="mt-3 inline-flex w-fit rounded-md bg-success/15 px-2.5 py-1 text-sm font-semibold text-green-300">
                  Ahorras ${fmt(savings)}
                </p>

                {/* Barra de stock */}
                <div className="mt-7">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-200">Quedan {left} unidades</span>
                    <span className="text-slate-500">{soldPct}% vendido</span>
                  </div>
                  <div
                    className="mt-2 h-2 overflow-hidden rounded-full bg-white/10"
                    role="progressbar"
                    aria-valuenow={soldPct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label="Unidades vendidas de la promoción"
                  >
                    <div
                      className="of-bar h-full rounded-full"
                      style={{
                        width: shown ? `${soldPct}%` : "0%",
                        background: "linear-gradient(90deg, var(--color-sale, #e11d48), var(--color-accent, #f97316))",
                      }}
                    />
                  </div>
                </div>

                <Link
                  to={`/producto/${deal.slug}`}
                  className="group mt-8 inline-flex w-fit items-center gap-2.5 rounded-lg bg-accent px-7 py-3.5 font-semibold text-ink transition-colors hover:bg-accent-hover active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
                >
                  Aprovechar oferta
                  <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
                </Link>
              </div>

              {/* Ilustración con el porcentaje gigante en contorno */}
              <div className="relative order-first grid min-h-[15rem] place-items-center overflow-hidden md:order-none md:min-h-0">
                <div
                  aria-hidden
                  className="absolute inset-0"
                  style={{ background: "radial-gradient(closest-side, rgba(249,115,22,.22), transparent)" }}
                />
                {discount > 0 && (
                  <span
                    aria-hidden
                    className="of-outline absolute right-4 top-2 -rotate-6 text-[7.5rem] font-extrabold leading-none sm:text-[9rem]"
                  >
                    -{discount}%
                  </span>
                )}
                <div className="of-bob relative grid h-56 place-items-center sm:h-72">
                  <img
                    src={pcImage}
                    alt="PC gamer Titan Obsidian X"
                    className="h-full w-full object-contain drop-shadow-2xl"
                  />
                </div>

                {discount > 0 && (
                  <div className="absolute bottom-5 left-5 grid h-16 w-16 place-items-center">
                    <span aria-hidden className="of-ring absolute inset-0 rounded-full bg-sale" />
                    <span className="relative grid h-16 w-16 place-items-center rounded-full bg-sale text-lg font-extrabold">
                      -{discount}%
                    </span>
                  </div>
                )}
              </div>
            </article>
          </div>

          {/* ================= Descuentos por categoría ================= */}
          <div className="grid grid-cols-2 gap-5">
            {TILES.map(({ slug, name, upTo, icon: Icon, c }, i) => (
              <Link
                key={slug}
                to={`/catalogo?categoria=${slug}&oferta=1`}
                style={{ "--c": c, "--i": i + 1 }}
                className="of-item of-tile group flex min-h-[11rem] flex-col justify-between rounded-2xl p-5"
              >
                <div className="flex items-start justify-between">
                  <span
                    className="of-icon grid h-11 w-11 place-items-center rounded-xl"
                    style={{
                      background: "color-mix(in oklab, var(--c) 24%, transparent)",
                      color: "color-mix(in oklab, var(--c) 55%, white)",
                    }}
                  >
                    <Icon size={22} />
                  </span>
                  <ArrowUpRight aria-hidden size={20} className="of-go text-white" />
                </div>
                <div>
                  <p className="text-sm text-slate-300">{name}</p>
                  <p className="mt-1 flex items-baseline gap-1.5">
                    <span className="text-xs text-slate-400">Hasta</span>
                    <span
                      className="text-3xl font-extrabold tabular-nums sm:text-4xl"
                      style={{ color: "color-mix(in oklab, var(--c) 55%, white)" }}
                    >
                      -{upTo}%
                    </span>
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div className="mt-10 text-center">
          <Link
            to="/catalogo?oferta=1"
            className="group inline-flex items-center gap-2 font-semibold text-accent transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
          >
            Ver todas las ofertas
            <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
      </div>
    </section>
  );
}