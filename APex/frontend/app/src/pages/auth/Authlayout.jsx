import { useId, useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, ArrowLeft, CheckCircle2, Eye, EyeOff, Loader2 } from "lucide-react";

/* ------------------------------------------------------------------ */
/*  Ilustración del panel izquierdo (el mismo equipo del hero)         */
/* ------------------------------------------------------------------ */

function Fan({ cx, cy, r, color = "#22d3ee", dur = 2.4, reverse = false }) {
  const blades = Array.from({ length: 6 }, (_, i) => i * 60);
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="#0b1020" stroke={color} strokeOpacity=".75" strokeWidth="1.6" />
      <g className="au-fan" style={{ animationDuration: `${dur}s`, animationDirection: reverse ? "reverse" : "normal" }}>
        <circle cx={cx} cy={cy} r={r} fill="transparent" />
        {blades.map((a) => (
          <ellipse
            key={a}
            cx={cx}
            cy={cy - r * 0.5}
            rx={r * 0.18}
            ry={r * 0.36}
            transform={`rotate(${a} ${cx} ${cy}) rotate(26 ${cx} ${cy - r * 0.5})`}
            fill={color}
            fillOpacity=".8"
          />
        ))}
      </g>
      <circle cx={cx} cy={cy} r={r * 0.2} fill="#151b2e" stroke={color} strokeWidth="1.2" />
    </g>
  );
}

function PcArt() {
  return (
    <svg viewBox="0 0 200 260" className="h-full w-auto" aria-hidden>
      <rect x="8" y="8" width="184" height="244" rx="16" fill="#0b1020" stroke="#22d3ee" strokeOpacity=".45" strokeWidth="1.5" />
      <Fan cx={64} cy={66} r={36} />
      <Fan cx={136} cy={66} r={36} reverse />
      <rect x="72" y="124" width="56" height="56" rx="14" fill="#151b2e" stroke="#22d3ee" strokeWidth="1.4" />
      <circle cx="100" cy="152" r="16" fill="#0b1020" stroke="#2563eb" strokeWidth="2" className="au-pulse" />
      <rect x="24" y="196" width="152" height="32" rx="8" fill="#151b2e" stroke="#22d3ee" strokeOpacity=".5" />
      <Fan cx={56} cy={212} r={11} dur={1.8} />
      <Fan cx={88} cy={212} r={11} dur={1.8} reverse />
      <rect x="118" y="209" width="46" height="5" rx="2.5" fill="#f97316" className="au-pulse" />
      <path d="M34 10 L110 10 L62 250 L12 250 Z" fill="#fff" fillOpacity=".05" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/*  Datos decorativos                                                  */
/* ------------------------------------------------------------------ */

const BUBBLES = [
  { s: 120, x: "8%", y: "12%", d: 9, delay: 0, c: "var(--color-tech, #22d3ee)" },
  { s: 64, x: "72%", y: "9%", d: 7, delay: 1.2, c: "var(--color-gaming, #7c3aed)" },
  { s: 200, x: "58%", y: "64%", d: 12, delay: 0.5, c: "var(--color-primary, #2563eb)" },
  { s: 44, x: "16%", y: "72%", d: 8, delay: 2, c: "var(--color-accent, #f97316)" },
  { s: 90, x: "80%", y: "38%", d: 10, delay: 1.6, c: "var(--color-tech, #22d3ee)" },
  { s: 30, x: "40%", y: "7%", d: 6, delay: 0.8, c: "var(--color-eco, #10b981)" },
  { s: 56, x: "4%", y: "44%", d: 11, delay: 2.4, c: "var(--color-sale, #e11d48)" },
];

// Los contornos de neón que rodean al formulario (la referencia del login oscuro)
const BLOBS = [
  { c: "var(--color-tech, #22d3ee)", inset: "0", d: "9s", w: "11s", delay: ".1s" },
  { c: "var(--color-gaming, #7c3aed)", inset: "1.5% -1%", d: "12s", w: "14s", delay: ".35s" },
  { c: "var(--color-accent, #f97316)", inset: "-1.5% 2%", d: "10s", w: "9s", delay: ".6s" },
];

/* ------------------------------------------------------------------ */
/*  Layout                                                             */
/* ------------------------------------------------------------------ */

export default function AuthLayout({ aside, children }) {
  const year = new Date().getFullYear();

  return (
    <main
      className="grid min-h-screen bg-dark text-white lg:grid-cols-[1.02fr_1fr]"
      style={{ fontFamily: "'Sora', system-ui, sans-serif" }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800&display=swap');

        /* Contornos de neón */
        .au-blob {
          position: absolute; inset: var(--in); border: 3px solid var(--c);
          box-shadow: 0 0 16px var(--c), inset 0 0 16px var(--c);
          border-radius: 58% 42% 55% 45% / 48% 56% 44% 52%;
          mix-blend-mode: screen;
          animation:
            au-pop 1.1s var(--delay) cubic-bezier(.2,.7,.2,1) both,
            au-morph var(--d) ease-in-out infinite alternate,
            au-wobble var(--w) ease-in-out infinite alternate;
          transition: filter .5s ease;
        }
        .au-stage:focus-within .au-blob { filter: brightness(1.4) saturate(1.2); }

        /* Panel izquierdo con borde orgánico */
        .au-edge { animation: au-edge 14s ease-in-out infinite alternate; }
        .au-bubble { animation: au-bubble var(--d) ease-in-out var(--delay) infinite alternate; }
        .au-bob { animation: au-bob 5.5s ease-in-out infinite; }
        .au-fan { transform-box: fill-box; transform-origin: center; animation: au-spin linear infinite; }
        .au-pulse { animation: au-pulse 2.6s ease-in-out infinite; }

        /* Formulario */
        .au-rise { animation: au-rise .65s calc(.35s + var(--i, 0) * 70ms) cubic-bezier(.2,.7,.2,1) backwards; }
        .au-shake { animation: au-shake .45s ease-in-out; }
        .au-btn { background-image: linear-gradient(90deg, var(--color-primary, #2563eb), var(--color-gaming, #7c3aed), var(--color-primary, #2563eb)); background-size: 200% 100%; background-position: 0 0; transition: background-position .6s ease, filter .2s, transform .1s; }
        .au-btn:hover:not(:disabled) { background-position: 100% 0; }

        @keyframes au-pop { from { opacity: 0; scale: .7; } to { opacity: .9; scale: 1; } }
        @keyframes au-morph {
          0%   { border-radius: 58% 42% 55% 45% / 48% 56% 44% 52%; }
          33%  { border-radius: 44% 56% 40% 60% / 58% 42% 58% 42%; }
          66%  { border-radius: 52% 48% 62% 38% / 40% 60% 46% 54%; }
          100% { border-radius: 40% 60% 48% 52% / 54% 46% 56% 44%; }
        }
        @keyframes au-wobble { from { rotate: -8deg; } to { rotate: 8deg; } }
        @keyframes au-edge {
          0%   { border-radius: 0 38% 62% 0 / 0 42% 58% 0; }
          50%  { border-radius: 0 54% 46% 0 / 0 60% 40% 0; }
          100% { border-radius: 0 42% 58% 0 / 0 36% 64% 0; }
        }
        @keyframes au-bubble { from { transform: translateY(0) scale(1); } to { transform: translateY(-22px) scale(1.07); } }
        @keyframes au-bob { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-12px); } }
        @keyframes au-spin { to { transform: rotate(360deg); } }
        @keyframes au-pulse { 0%,100% { opacity: .55; } 50% { opacity: 1; } }
        @keyframes au-rise { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: none; } }
        @keyframes au-shake { 0%,100% { transform: translateX(0); } 20% { transform: translateX(-7px); } 40% { transform: translateX(6px); } 60% { transform: translateX(-4px); } 80% { transform: translateX(3px); } }

        @media (prefers-reduced-motion: reduce) {
          .au-blob { animation: none; opacity: .85; }
          .au-edge, .au-bubble, .au-bob, .au-fan, .au-pulse, .au-rise, .au-shake { animation: none; }
          .au-btn { transition: none; }
        }
      `}</style>

      {/* ============== Panel izquierdo: marca + ilustración ============== */}
      <aside className="au-edge relative hidden flex-col justify-between overflow-hidden bg-light p-10 text-ink lg:flex xl:p-14">
        {/* Burbujas translúcidas */}
        {BUBBLES.map((b, i) => (
          <span
            key={i}
            aria-hidden
            className="au-bubble pointer-events-none absolute rounded-full"
            style={{
              width: b.s,
              height: b.s,
              left: b.x,
              top: b.y,
              "--d": `${b.d}s`,
              "--delay": `${b.delay}s`,
              opacity: 0.55,
              background: `radial-gradient(circle at 30% 28%, color-mix(in oklab, ${b.c} 38%, white), color-mix(in oklab, ${b.c} 10%, white) 70%)`,
            }}
          />
        ))}

        <Link
          to="/"
          className="relative z-10 text-3xl font-extrabold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
        >
          AP<span className="text-tech">ex</span>
        </Link>

        <div className="relative z-10 flex flex-col items-center text-center">
          <div className="relative grid h-[19rem] w-[19rem] place-items-center xl:h-[22rem] xl:w-[22rem]">
            <div
              aria-hidden
              className="absolute inset-0 rounded-full"
              style={{ background: "radial-gradient(closest-side, rgba(34,211,238,.28), transparent)" }}
            />
            <div aria-hidden className="absolute inset-4 rounded-full border border-tech/25" />
            <div aria-hidden className="absolute inset-12 rounded-full border border-primary/20" />
            <div className="au-bob relative h-[78%]">
              <PcArt />
            </div>
          </div>

          <h2 className="mt-8 max-w-md text-3xl font-extrabold leading-tight tracking-tight xl:text-4xl">{aside.title}</h2>
          <p className="mt-3 max-w-sm text-muted">{aside.text}</p>
        </div>

        <p className="relative z-10 text-xs text-muted">© {year} APex. Todos los derechos reservados.</p>
      </aside>

      {/* ============== Escenario del formulario ============== */}
      <section className="au-stage relative flex items-center justify-center overflow-hidden px-6 py-24">
        <div
          aria-hidden
          className="absolute inset-0"
          style={{ background: "radial-gradient(60% 50% at 50% 45%, rgba(37,99,235,.16), transparent 70%)" }}
        />

        <Link
          to="/"
          className="absolute left-6 top-6 text-2xl font-extrabold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-tech lg:hidden"
        >
          AP<span className="text-tech">ex</span>
        </Link>
        <Link
          to="/"
          className="absolute right-6 top-6 inline-flex items-center gap-1.5 text-sm text-slate-400 transition hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-tech"
        >
          <ArrowLeft size={16} /> Volver a la tienda
        </Link>

        <div className="relative w-full max-w-sm">
          <div aria-hidden className="pointer-events-none absolute -inset-x-4 -inset-y-12 sm:-inset-x-14">
            {BLOBS.map((b, i) => (
              <span key={i} className="au-blob" style={{ "--c": b.c, "--in": b.inset, "--d": b.d, "--w": b.w, "--delay": b.delay }} />
            ))}
          </div>
          <div className="relative">{children}</div>
        </div>
      </section>
    </main>
  );
}

/* ------------------------------------------------------------------ */
/*  Componentes de formulario compartidos                              */
/* ------------------------------------------------------------------ */

export function Field({ label, icon: Icon, error, type = "text", ...props }) {
  const id = useId();
  const [show, setShow] = useState(false);
  const isPassword = type === "password";

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block pl-4 text-sm font-medium text-slate-300">
        {label}
      </label>
      <div className="relative">
        {Icon && <Icon size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />}
        <input
          id={id}
          type={isPassword && show ? "text" : type}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`h-12 w-full rounded-full border bg-white/5 text-white placeholder:text-slate-500 transition focus:outline-none focus:ring-4 ${
            Icon ? "pl-11" : "pl-5"
          } ${isPassword ? "pr-12" : "pr-5"} ${
            error
              ? "border-rose-400/70 focus:border-rose-400 focus:ring-rose-400/20"
              : "border-white/15 focus:border-tech focus:ring-tech/20"
          }`}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? "Ocultar contraseña" : "Mostrar contraseña"}
            aria-pressed={show}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-2 text-slate-400 transition hover:text-white focus-visible:outline-2 focus-visible:outline-tech"
          >
            {show ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </div>
      {error && (
        <p id={`${id}-error`} className="mt-1.5 pl-4 text-xs text-rose-400">
          {error}
        </p>
      )}
    </div>
  );
}

export function SubmitButton({ loading, children }) {
  return (
    <button
      type="submit"
      disabled={loading}
      className="au-btn inline-flex h-12 w-full items-center justify-center gap-2 rounded-full font-semibold text-white shadow-lg shadow-primary/30 hover:brightness-110 active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-tech disabled:cursor-not-allowed disabled:opacity-70"
    >
      {loading && <Loader2 size={18} className="animate-spin" />}
      {children}
    </button>
  );
}

export function GoogleButton({ onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-12 w-full items-center justify-center gap-3 rounded-full border border-white/15 bg-white/5 font-semibold text-white transition hover:border-white/30 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-tech"
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
        <path fill="#4285F4" d="M22.5 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h5.9a5.04 5.04 0 0 1-2.19 3.31v2.75h3.54c2.07-1.91 3.25-4.72 3.25-8.09Z" />
        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.54-2.75c-.98.66-2.24 1.05-3.74 1.05-2.87 0-5.3-1.94-6.17-4.55H2.17v2.84A11 11 0 0 0 12 23Z" />
        <path fill="#FBBC05" d="M5.83 14.09a6.6 6.6 0 0 1 0-4.18V7.07H2.17a11 11 0 0 0 0 9.86l3.66-2.84Z" />
        <path fill="#EA4335" d="M12 5.38c1.62 0 3.07.56 4.21 1.65l3.15-3.15C17.46 2.09 14.97 1 12 1A11 11 0 0 0 2.17 7.07l3.66 2.84C6.7 7.32 9.13 5.38 12 5.38Z" />
      </svg>
      {children}
    </button>
  );
}

export function Notice({ tone = "error", children }) {
  const isError = tone === "error";
  const Icon = isError ? AlertCircle : CheckCircle2;
  return (
    <div
      role={isError ? "alert" : "status"}
      className={`flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-sm ${
        isError ? "au-shake border-rose-400/30 bg-rose-500/10 text-rose-200" : "border-success/40 bg-success/10 text-green-200"
      }`}
    >
      <Icon size={18} className="mt-0.5 shrink-0" />
      <span>{children}</span>
    </div>
  );
}

export function Divider({ children }) {
  return (
    <div className="flex items-center gap-4 text-xs text-slate-500">
      <span className="h-px flex-1 bg-white/10" />
      {children}
      <span className="h-px flex-1 bg-white/10" />
    </div>
  );
}

// Solo rutas internas: evita redirecciones abiertas desde ?redirect=
export const safeRedirect = (value) => (value && value.startsWith("/") && !value.startsWith("//") ? value : "/");

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;