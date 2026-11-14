import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUp, ArrowUpRight, Check, Loader2, Mail, MapPin, Phone } from "lucide-react";

/* ------------------------------------------------------------------ */
/*  Datos del sitio (de ejemplo). Edítalos con los datos reales.       */
/*  También los usa la página de contacto.                             */
/* ------------------------------------------------------------------ */

export const SITE = {
  name: "APex",
  email: "hola@apex.com",
  phone: "+1 (809) 000-0000",
  whatsapp: "18090000000", // solo dígitos, con código de país
  address: "Santo Domingo, República Dominicana",
  scheduleText: "Lun a Sáb, 9:00 a. m. a 6:00 p. m.",
  hours: { days: [1, 2, 3, 4, 5, 6], open: 9, close: 18 }, // 0 = domingo
  socials: [
    { label: "Instagram", href: "#" },
    { label: "Facebook", href: "#" },
    { label: "YouTube", href: "#" },
  ],
};

// ¿Está abierta la tienda ahora? (hora de República Dominicana, sin horario de verano)
export function isOpenNow(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Santo_Domingo",
    weekday: "short",
    hour: "numeric",
    hourCycle: "h23",
  }).formatToParts(now);
  const weekday = parts.find((p) => p.type === "weekday")?.value;
  const hour = Number(parts.find((p) => p.type === "hour")?.value);
  const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(weekday);
  return SITE.hours.days.includes(day) && hour >= SITE.hours.open && hour < SITE.hours.close;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const columns = [
  {
    title: "Tienda",
    links: [
      { to: "/catalogo", label: "Todo el catálogo" },
      { to: "/catalogo?oferta=1", label: "Ofertas" },
      { to: "/catalogo?categoria=pcs-armadas", label: "PC Armada" },
      { to: "/catalogo?categoria=tarjetas-gpu", label: "Tarjetas GPU" },
      { to: "/catalogo?categoria=procesadores", label: "Procesadores" },
      { to: "/contact?asunto=pc-a-medida", label: "Armar mi PC a medida" },
    ],
  },
  {
    title: "Ayuda",
    links: [
      { to: "/contact", label: "Contacto" },
      { to: "/contact#faq", label: "Preguntas frecuentes" },
      { to: "/terminos", label: "Términos y condiciones" },
      { to: "/privacidad", label: "Política de privacidad" },
    ],
  },
];

const linkCls =
  "inline-block text-sm text-slate-400 transition hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tech";

/* ------------------------------------------------------------------ */
/*  Footer                                                             */
/* ------------------------------------------------------------------ */

export default function Footer({ onSubscribe }) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("idle"); // idle | error | loading | sent
  const year = new Date().getFullYear();

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!EMAIL_RE.test(email.trim())) {
      setStatus("error");
      return;
    }
    setStatus("loading");
    try {
      // Sin `onSubscribe`, simula el envío. Conecta aquí tu endpoint de newsletter.
      await (onSubscribe ? onSubscribe(email.trim()) : new Promise((r) => setTimeout(r, 800)));
      setStatus("sent");
      setEmail("");
    } catch {
      setStatus("error");
    }
  };

  return (
    <footer className="relative overflow-hidden bg-dark text-slate-300" style={{ fontFamily: "'Sora', system-ui, sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800&display=swap');
        .ft-pop { animation: ft-pop .45s cubic-bezier(.2,.7,.2,1); }
        @keyframes ft-pop { from { opacity: 0; transform: scale(.92); } to { opacity: 1; transform: none; } }
        @media (prefers-reduced-motion: reduce) { .ft-pop { animation: none; } }
      `}</style>

      <div aria-hidden className="h-px bg-linear-to-r from-transparent via-tech/50 to-transparent" />

      <div className="mx-auto max-w-7xl px-6 pt-16">
        <div className="grid gap-12 lg:grid-cols-[1.4fr_0.8fr_0.9fr_1.3fr]">
          {/* Marca */}
          <div>
            <Link
              to="/"
              className="text-3xl font-extrabold tracking-tight text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-tech"
            >
              AP<span className="text-tech">ex</span>
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-slate-400">
              Equipos ensamblados a mano y componentes de alto rendimiento, con garantía integral de 3 años.
            </p>
            <ul className="mt-6 flex flex-wrap gap-2">
              {SITE.socials.map((s) => (
                <li key={s.label}>
                  <a
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex items-center gap-1 rounded-full border border-white/10 px-3.5 py-1.5 text-xs font-semibold text-slate-300 transition hover:border-tech/60 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tech"
                  >
                    {s.label}
                    <ArrowUpRight size={13} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Enlaces */}
          {columns.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h2 className="text-sm font-bold text-white">{col.title}</h2>
              <ul className="mt-4 space-y-3">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <Link to={l.to} className={linkCls}>
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          {/* Newsletter + contacto */}
          <div>
            <h2 className="text-sm font-bold text-white">Recibe las ofertas primero</h2>
            <p className="mt-2 text-sm text-slate-400">Un correo cuando haya rebajas y llegadas nuevas. Nada más.</p>

            {status === "sent" ? (
              <p role="status" className="ft-pop mt-4 inline-flex items-center gap-2 rounded-full border border-success/40 bg-success/10 px-4 py-2.5 text-sm font-semibold text-green-300">
                <Check size={16} /> Listo, quedaste suscrito.
              </p>
            ) : (
              <form onSubmit={handleSubscribe} noValidate className="mt-4">
                <div className="flex gap-2">
                  <label className="min-w-0 flex-1">
                    <span className="sr-only">Correo electrónico</span>
                    <input
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (status === "error") setStatus("idle");
                      }}
                      placeholder="tucorreo@ejemplo.com"
                      aria-invalid={status === "error"}
                      className={`h-11 w-full rounded-full border bg-white/5 px-4 text-sm text-white placeholder:text-slate-500 transition focus:outline-none focus:ring-4 ${
                        status === "error"
                          ? "border-rose-400/70 focus:ring-rose-400/20"
                          : "border-white/15 focus:border-tech focus:ring-tech/20"
                      }`}
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={status === "loading"}
                    className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-white transition hover:bg-primary-hover active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tech disabled:opacity-70"
                  >
                    {status === "loading" && <Loader2 size={16} className="animate-spin" />}
                    Unirme
                  </button>
                </div>
                {status === "error" && <p className="mt-2 pl-4 text-xs text-rose-400">Escribe un correo válido.</p>}
              </form>
            )}

            <ul className="mt-7 space-y-3 text-sm">
              <li>
                <a href={`mailto:${SITE.email}`} className={`${linkCls} inline-flex items-center gap-2.5`}>
                  <Mail size={16} className="text-tech" /> {SITE.email}
                </a>
              </li>
              <li>
                <a href={`tel:${SITE.phone.replace(/[^\d+]/g, "")}`} className={`${linkCls} inline-flex items-center gap-2.5`}>
                  <Phone size={16} className="text-tech" /> {SITE.phone}
                </a>
              </li>
              <li className="inline-flex items-start gap-2.5 text-slate-400">
                <MapPin size={16} className="mt-0.5 shrink-0 text-tech" /> {SITE.address}
              </li>
            </ul>
          </div>
        </div>

        {/* Barra inferior */}
        <div className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 py-6 text-sm text-slate-500">
          <p>© {year} APex. Todos los derechos reservados.</p>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })}
            className="group inline-flex items-center gap-2 rounded-full border border-white/10 px-4 py-2 font-semibold text-slate-300 transition hover:border-tech/60 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tech"
          >
            Volver arriba
            <ArrowUp size={16} className="transition-transform group-hover:-translate-y-0.5" />
          </button>
        </div>
      </div>

      {/* Marca de agua en contorno, recortada por abajo (el mismo lenguaje del hero) */}
      <div
        aria-hidden
        className="pointer-events-none -mb-[.2em] select-none overflow-hidden text-center font-extrabold leading-[.8] tracking-tighter"
        style={{ fontSize: "clamp(6rem, 24vw, 20rem)", color: "transparent", WebkitTextStroke: "1.5px rgba(255,255,255,.08)" }}
      >
        APEX
      </div>
    </footer>
  );
}