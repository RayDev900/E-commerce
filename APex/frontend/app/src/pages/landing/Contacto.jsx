import { useEffect, useId, useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import { AlertCircle, ArrowUpRight, ChevronDown, Clock, Loader2, Mail, MapPin, MessageCircle, Phone, Send } from "lucide-react";

import { SITE, isOpenNow } from "./Footer";

/* ------------------------------------------------------------------ */
/*  Datos                                                              */
/* ------------------------------------------------------------------ */

const SUBJECTS = [
  { value: "pedido", label: "Estado de mi pedido" },
  { value: "pc-a-medida", label: "Quiero una PC a medida" },
  { value: "garantia", label: "Garantía y soporte técnico" },
  { value: "ventas", label: "Consulta de ventas" },
  { value: "otro", label: "Otro tema" },
];

// Respuestas basadas en lo que ya promete la tienda. Edítalas con tus políticas reales.
const FAQS = [
  {
    q: "¿Cómo funciona la garantía integral de 3 años?",
    a: "Todos nuestros equipos incluyen 3 años de cobertura. Si algo falla, escríbenos con tu número de pedido y coordinamos el diagnóstico y la reparación o el reemplazo.",
  },
  {
    q: "¿Puedo armar mi PC a medida?",
    a: "Sí. Cuéntanos qué vas a hacer con el equipo (juegos, edición, trabajo) y tu presupuesto, y te proponemos una configuración. La armamos a mano y la probamos 72 horas antes de entregarla.",
  },
  {
    q: "¿Cuánto cuesta el envío?",
    a: "El envío es gratis en compras desde $5,000. Por debajo de ese monto, el costo se calcula al finalizar la compra según tu ubicación.",
  },
  {
    q: "¿Qué hago si mi pedido llegó con algún problema?",
    a: "Escríbenos por WhatsApp o desde este formulario eligiendo \"Estado de mi pedido\", con fotos si es posible. Lo revisamos contigo lo antes posible.",
  },
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MAX_MESSAGE = 600;

/* ------------------------------------------------------------------ */
/*  Piezas pequeñas                                                    */
/* ------------------------------------------------------------------ */

function useOpenNow() {
  const [open, setOpen] = useState(() => isOpenNow());
  useEffect(() => {
    const id = setInterval(() => setOpen(isOpenNow()), 60_000);
    return () => clearInterval(id);
  }, []);
  return open;
}

const inputBase =
  "w-full rounded-xl border bg-surface px-4 text-ink placeholder:text-muted transition focus:outline-none focus:ring-4";
const inputState = (error) =>
  error ? "border-danger/60 focus:border-danger focus:ring-danger/15" : "border-border focus:border-primary focus:ring-primary/15";

function FieldShell({ id, label, error, hint, children }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-ink">
        {label}
      </label>
      {children}
      <div className="mt-1.5 flex justify-between gap-3 text-xs">
        {error ? (
          <p id={`${id}-error`} className="text-danger">
            {error}
          </p>
        ) : (
          <span />
        )}
        {hint}
      </div>
    </div>
  );
}

function ChannelCard({ icon: Icon, label, value, href, tone, external }) {
  return (
    <a
      href={href}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      style={{ "--c": tone }}
      className="cn-card group flex items-center gap-4 rounded-2xl border border-border bg-surface p-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <span
        className="cn-icon grid h-12 w-12 shrink-0 place-items-center rounded-xl"
        style={{ background: "color-mix(in oklab, var(--c) 14%, white)", color: "color-mix(in oklab, var(--c) 75%, black)" }}
      >
        <Icon size={22} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-xs text-muted">{label}</span>
        <span className="block truncate font-bold text-ink">{value}</span>
      </span>
      <ArrowUpRight size={18} className="cn-go shrink-0 text-muted" />
    </a>
  );
}

function SuccessState({ onReset }) {
  return (
    <div className="cn-pop flex min-h-[26rem] flex-col items-center justify-center text-center" role="status">
      <svg viewBox="0 0 80 80" className="h-20 w-20" aria-hidden>
        <circle cx="40" cy="40" r="36" fill="none" stroke="var(--color-success, #16a34a)" strokeWidth="4" className="cn-draw" style={{ "--len": 226 }} />
        <path d="M24 41 L35 52 L57 29" fill="none" stroke="var(--color-success, #16a34a)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" className="cn-draw cn-draw-2" style={{ "--len": 50 }} />
      </svg>
      <h2 className="mt-6 text-2xl font-extrabold tracking-tight">Mensaje enviado</h2>
      <p className="mt-2 max-w-xs text-muted">Gracias por escribirnos. Te responderemos lo antes posible al correo que nos dejaste.</p>
      <button
        type="button"
        onClick={onReset}
        className="mt-7 rounded-lg border border-border px-6 py-3 text-sm font-semibold transition hover:bg-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        Enviar otro mensaje
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Página                                                             */
/*  Ruta sugerida:  <Route path="/contact" element={<ContactoPage />} />*/
/*  Prefijo opcional:  /contact?asunto=pc-a-medida                     */
/* ------------------------------------------------------------------ */

export default function ContactoPage({ onSubmit }) {
  const [params] = useSearchParams();
  const { hash } = useLocation();
  const open = useOpenNow();

  const initialSubject = SUBJECTS.some((s) => s.value === params.get("asunto")) ? params.get("asunto") : "";
  const [form, setForm] = useState({ name: "", email: "", subject: initialSubject, message: "" });
  const [touched, setTouched] = useState({});
  const [status, setStatus] = useState("idle"); // idle | loading | sent
  const [serverError, setServerError] = useState("");

  const ids = { name: useId(), email: useId(), subject: useId(), message: useId() };

  const errors = {
    name: form.name.trim().length < 2 ? "Escribe tu nombre" : "",
    email: !form.email.trim() ? "Ingresa tu correo" : !EMAIL_RE.test(form.email.trim()) ? "Escribe un correo válido" : "",
    subject: form.subject ? "" : "Elige un tema",
    message: form.message.trim().length < 10 ? "Cuéntanos un poco más (mínimo 10 caracteres)" : "",
  };
  const show = (f) => (touched[f] ? errors[f] : "");
  const set = (f) => (e) => setForm((s) => ({ ...s, [f]: e.target.value }));
  const touch = (f) => () => setTouched((t) => ({ ...t, [f]: true }));

  // Permite enlaces como /contact#faq
  useEffect(() => {
    if (!hash) return;
    const el = document.getElementById(hash.slice(1));
    if (el) setTimeout(() => el.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  }, [hash]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({ name: true, email: true, subject: true, message: true });
    if (Object.values(errors).some(Boolean) || status === "loading") return;

    setStatus("loading");
    setServerError("");
    try {
      const payload = { ...form, name: form.name.trim(), email: form.email.trim(), message: form.message.trim() };
      // Sin `onSubmit`, simula el envío. Conecta aquí tu endpoint (por ejemplo POST /contact).
      await (onSubmit ? onSubmit(payload) : new Promise((r) => setTimeout(r, 900)));
      setStatus("sent");
    } catch (err) {
      setServerError(err?.message || "No se pudo enviar el mensaje. Inténtalo de nuevo.");
      setStatus("idle");
    }
  };

  const reset = () => {
    setForm({ name: "", email: "", subject: "", message: "" });
    setTouched({});
    setStatus("idle");
  };

  const waLink = `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent("Hola APex, quisiera más información.")}`;

  return (
    <main className="bg-light text-ink" style={{ fontFamily: "'Sora', system-ui, sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800&display=swap');
        .cn-rise { animation: cn-rise .65s calc(var(--i, 0) * 80ms) cubic-bezier(.2,.7,.2,1) backwards; }
        .cn-card { transition: transform .28s cubic-bezier(.2,.7,.2,1), border-color .28s, box-shadow .28s; }
        .cn-card:hover { transform: translateY(-3px); border-color: var(--c); box-shadow: 0 14px 28px -16px color-mix(in oklab, var(--c) 70%, transparent); }
        .cn-icon { transition: transform .35s cubic-bezier(.2,.7,.2,1); }
        .cn-card:hover .cn-icon { transform: rotate(-8deg) scale(1.08); }
        .cn-go { transition: transform .25s, color .25s; }
        .cn-card:hover .cn-go { transform: translate(2px, -2px); color: var(--c); }
        .cn-ping { animation: cn-ping 1.8s cubic-bezier(0,0,.2,1) infinite; }
        .cn-pop { animation: cn-pop .5s cubic-bezier(.2,.7,.2,1); }
        .cn-draw { stroke-dasharray: var(--len); stroke-dashoffset: var(--len); animation: cn-draw .7s .15s ease-out forwards; }
        .cn-draw-2 { animation-delay: .6s; animation-duration: .45s; }
        @keyframes cn-rise { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: none; } }
        @keyframes cn-ping { 75%, 100% { transform: scale(2.4); opacity: 0; } }
        @keyframes cn-pop { from { opacity: 0; transform: scale(.94); } to { opacity: 1; transform: none; } }
        @keyframes cn-draw { to { stroke-dashoffset: 0; } }
        @media (prefers-reduced-motion: reduce) {
          .cn-rise, .cn-ping, .cn-pop { animation: none; }
          .cn-draw { animation: none; stroke-dashoffset: 0; }
          .cn-card, .cn-icon, .cn-go { transition: none; }
        }
      `}</style>

      <div className="mx-auto max-w-7xl px-6 py-14 sm:py-20">
        {/* Encabezado */}
        <header className="cn-rise max-w-2xl">
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">Hablemos de tu próximo equipo</h1>
          <span className="mt-4 block h-1 w-16 rounded-full bg-primary" />
          <p className="mt-5 text-lg leading-relaxed text-muted">
            Preguntas sobre un pedido, una PC a medida o la garantía: escríbenos y te ayudamos.
          </p>
        </header>

        <div className="mt-12 grid gap-8 lg:grid-cols-[1fr_1.25fr] lg:gap-12">
          {/* ============ Canales ============ */}
          <div className="space-y-4">
            {/* WhatsApp destacado */}
            <div className="cn-rise relative overflow-hidden rounded-2xl bg-dark p-6 text-white" style={{ "--i": 1 }}>
              <div
                aria-hidden
                className="absolute inset-0"
                style={{ background: "radial-gradient(60% 80% at 100% 0%, rgba(16,185,129,.28), transparent 70%)" }}
              />
              <div className="relative">
                <p className="text-xl font-extrabold">¿Prefieres hablar ya?</p>
                <p className="mt-1.5 text-sm text-slate-300">Escríbenos por WhatsApp y te respondemos en el horario de atención.</p>
                <a
                  href={waLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-5 inline-flex items-center gap-2.5 rounded-lg bg-eco px-6 py-3 font-semibold text-ink transition hover:brightness-110 active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-eco"
                >
                  <MessageCircle size={20} /> Abrir WhatsApp
                </a>
              </div>
            </div>

            <div className="cn-rise" style={{ "--i": 2 }}>
              <ChannelCard icon={Mail} label="Correo" value={SITE.email} href={`mailto:${SITE.email}`} tone="var(--color-primary, #2563eb)" />
            </div>
            <div className="cn-rise" style={{ "--i": 3 }}>
              <ChannelCard icon={Phone} label="Teléfono" value={SITE.phone} href={`tel:${SITE.phone.replace(/[^\d+]/g, "")}`} tone="var(--color-accent, #f97316)" />
            </div>
            <div className="cn-rise" style={{ "--i": 4 }}>
              <ChannelCard
                icon={MapPin}
                label="Ubicación"
                value={SITE.address}
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(SITE.address)}`}
                tone="var(--color-gaming, #7c3aed)"
                external
              />
            </div>

            {/* Horario con estado en vivo */}
            <div className="cn-rise flex items-center gap-4 rounded-2xl border border-border bg-surface p-4" style={{ "--i": 5 }}>
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-light text-ink">
                <Clock size={22} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs text-muted">Horario de atención</span>
                <span className="block font-bold">{SITE.scheduleText}</span>
              </span>
              <span
                className={`inline-flex shrink-0 items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold ${
                  open ? "bg-success/12 text-success" : "bg-light text-muted"
                }`}
                role="status"
              >
                <span className="relative flex h-2 w-2">
                  {open && <span className="cn-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-70" />}
                  <span className={`relative inline-flex h-2 w-2 rounded-full ${open ? "bg-success" : "bg-muted"}`} />
                </span>
                {open ? "Abierto ahora" : "Cerrado"}
              </span>
            </div>
          </div>

          {/* ============ Formulario ============ */}
          <div className="cn-rise rounded-2xl border border-border bg-surface p-6 shadow-xl shadow-ink/5 sm:p-9" style={{ "--i": 2 }}>
            {status === "sent" ? (
              <SuccessState onReset={reset} />
            ) : (
              <>
                <h2 className="text-2xl font-extrabold tracking-tight">Envíanos un mensaje</h2>
                <p className="mt-1.5 text-sm text-muted">Todos los campos son obligatorios.</p>

                {serverError && (
                  <div role="alert" className="mt-5 flex items-start gap-2.5 rounded-xl border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger">
                    <AlertCircle size={18} className="mt-0.5 shrink-0" />
                    {serverError}
                  </div>
                )}

                <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <FieldShell id={ids.name} label="Nombre" error={show("name")}>
                      <input
                        id={ids.name}
                        autoComplete="name"
                        placeholder="Tu nombre"
                        value={form.name}
                        onChange={set("name")}
                        onBlur={touch("name")}
                        aria-invalid={!!show("name")}
                        aria-describedby={show("name") ? `${ids.name}-error` : undefined}
                        className={`${inputBase} h-12 ${inputState(show("name"))}`}
                      />
                    </FieldShell>
                    <FieldShell id={ids.email} label="Correo electrónico" error={show("email")}>
                      <input
                        id={ids.email}
                        type="email"
                        autoComplete="email"
                        inputMode="email"
                        placeholder="tucorreo@ejemplo.com"
                        value={form.email}
                        onChange={set("email")}
                        onBlur={touch("email")}
                        aria-invalid={!!show("email")}
                        aria-describedby={show("email") ? `${ids.email}-error` : undefined}
                        className={`${inputBase} h-12 ${inputState(show("email"))}`}
                      />
                    </FieldShell>
                  </div>

                  <FieldShell id={ids.subject} label="¿Sobre qué quieres hablar?" error={show("subject")}>
                    <div className="relative">
                      <select
                        id={ids.subject}
                        value={form.subject}
                        onChange={set("subject")}
                        onBlur={touch("subject")}
                        aria-invalid={!!show("subject")}
                        aria-describedby={show("subject") ? `${ids.subject}-error` : undefined}
                        className={`${inputBase} h-12 appearance-none pr-11 ${inputState(show("subject"))} ${form.subject ? "" : "text-muted"}`}
                      >
                        <option value="" disabled>
                          Elige un tema
                        </option>
                        {SUBJECTS.map((s) => (
                          <option key={s.value} value={s.value} className="text-ink">
                            {s.label}
                          </option>
                        ))}
                      </select>
                      <ChevronDown size={18} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-muted" />
                    </div>
                  </FieldShell>

                  <FieldShell
                    id={ids.message}
                    label="Mensaje"
                    error={show("message")}
                    hint={
                      <span className={form.message.length > MAX_MESSAGE - 50 ? "text-warning" : "text-muted"}>
                        {form.message.length}/{MAX_MESSAGE}
                      </span>
                    }
                  >
                    <textarea
                      id={ids.message}
                      rows={5}
                      maxLength={MAX_MESSAGE}
                      placeholder="Cuéntanos qué necesitas. Si es una PC a medida, incluye tu presupuesto y para qué la usarás."
                      value={form.message}
                      onChange={set("message")}
                      onBlur={touch("message")}
                      aria-invalid={!!show("message")}
                      aria-describedby={show("message") ? `${ids.message}-error` : undefined}
                      className={`${inputBase} resize-y py-3 ${inputState(show("message"))}`}
                    />
                  </FieldShell>

                  <button
                    type="submit"
                    disabled={status === "loading"}
                    className="group inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-lg bg-primary font-semibold text-white transition hover:bg-primary-hover active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {status === "loading" ? (
                      <Loader2 size={18} className="animate-spin" />
                    ) : (
                      <Send size={18} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    )}
                    {status === "loading" ? "Enviando..." : "Enviar mensaje"}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>

        {/* ============ Preguntas frecuentes ============ */}
        <section id="faq" className="mt-20 scroll-mt-28" aria-labelledby="faq-title">
          <h2 id="faq-title" className="text-2xl font-extrabold tracking-tight sm:text-3xl">
            Preguntas frecuentes
          </h2>
          <span className="mt-3 block h-1 w-12 rounded-full bg-accent" />

          <div className="mt-8 grid gap-4 lg:grid-cols-2">
            {FAQS.map((f) => (
              <details key={f.q} className="group rounded-2xl border border-border bg-surface px-6 py-5 open:shadow-lg open:shadow-ink/5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <ChevronDown size={20} className="shrink-0 text-muted transition-transform duration-300 group-open:rotate-180" />
                </summary>
                <p className="mt-3 leading-relaxed text-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}