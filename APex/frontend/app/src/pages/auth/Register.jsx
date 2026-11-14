import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Lock, Mail, User } from "lucide-react";

import { register, loginWithGoogle } from "../../services/auth.service.js";
import AuthLayout, { Divider, EMAIL_RE, Field, GoogleButton, Notice, SubmitButton, safeRedirect } from "./Authlayout";

/* ------------------------------------------------------------------ */
/*  Fortaleza de la contraseña                                         */
/* ------------------------------------------------------------------ */

const LEVELS = [
  null,
  { label: "Débil", bar: "bg-rose-400", text: "text-rose-400" },
  { label: "Media", bar: "bg-warning", text: "text-warning" },
  { label: "Buena", bar: "bg-tech", text: "text-tech" },
  { label: "Fuerte", bar: "bg-success", text: "text-green-400" },
];

function strengthOf(pw) {
  if (!pw) return 0;
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  return Math.max(1, score);
}

function StrengthMeter({ password }) {
  const score = strengthOf(password);
  const level = LEVELS[score];
  return (
    <div className="mt-2.5 px-4" aria-live="polite">
      <div className="flex gap-1.5" aria-hidden>
        {[1, 2, 3, 4].map((i) => (
          <span
            key={i}
            className={`h-1 flex-1 rounded-full transition-colors duration-300 ${i <= score ? level.bar : "bg-white/10"}`}
          />
        ))}
      </div>
      <p className={`mt-1.5 text-xs ${level ? level.text : "text-slate-500"}`}>
        {level ? `Contraseña ${level.label.toLowerCase()}` : "Mínimo 8 caracteres, con mayúsculas, números y símbolos"}
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Página                                                             */
/* ------------------------------------------------------------------ */

export default function RegisterPage({ onAuthenticated = () => {} }) {
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = safeRedirect(new URLSearchParams(location.search).get("redirect"));

  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "", terms: false });
  const [touched, setTouched] = useState({});
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");
  const [errorKey, setErrorKey] = useState(0);

  const set = (field) => (e) =>
    setForm((f) => ({ ...f, [field]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));
  const touch = (field) => () => setTouched((t) => ({ ...t, [field]: true }));

  const errors = {
    name: form.name.trim().length < 3 ? "Escribe al menos 3 caracteres" : "",
    email: !form.email.trim() ? "Ingresa tu correo" : !EMAIL_RE.test(form.email.trim()) ? "Escribe un correo válido" : "",
    password: form.password.length < 8 ? "Usa al menos 8 caracteres" : "",
    confirm: !form.confirm ? "Repite tu contraseña" : form.confirm !== form.password ? "Las contraseñas no coinciden" : "",
    terms: form.terms ? "" : "Debes aceptar los términos para continuar",
  };
  const show = (field) => (touched[field] ? errors[field] : "");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({ name: true, email: true, password: true, confirm: true, terms: true });
    if (Object.values(errors).some(Boolean) || loading) return;

    setLoading(true);
    setServerError("");
    try {
      const data = await register({ name: form.name.trim(), email: form.email.trim(), password: form.password });
      if (data?.accessToken) {
        // El backend inició sesión al registrar
        onAuthenticated(data);
        navigate(redirectTo, { replace: true });
      } else {
        // Si el backend no devuelve token, manda al login con un aviso
        navigate("/login", { replace: true, state: { registered: true } });
      }
    } catch (err) {
      setServerError(err?.message || "No se pudo crear la cuenta");
      setErrorKey((k) => k + 1);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      aside={{
        title: "Crea tu cuenta, arma tu setup.",
        text: "Guarda tus favoritos, sigue cada pedido y recibe tu equipo con garantía integral de 3 años.",
      }}
    >
      <div className="au-rise" style={{ "--i": 0 }}>
        <h1 className="text-center text-3xl font-extrabold tracking-tight">Crear cuenta</h1>
        <p className="mt-2 text-center text-sm text-slate-400">Toma menos de un minuto.</p>
      </div>

      {serverError && (
        <div key={errorKey} className="mt-6">
          <Notice>{serverError}</Notice>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        <div className="au-rise" style={{ "--i": 1 }}>
          <Field
            label="Nombre"
            icon={User}
            autoComplete="name"
            placeholder="Tu nombre"
            value={form.name}
            onChange={set("name")}
            onBlur={touch("name")}
            error={show("name")}
          />
        </div>

        <div className="au-rise" style={{ "--i": 2 }}>
          <Field
            label="Correo electrónico"
            icon={Mail}
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="tucorreo@ejemplo.com"
            value={form.email}
            onChange={set("email")}
            onBlur={touch("email")}
            error={show("email")}
          />
        </div>

        <div className="au-rise" style={{ "--i": 3 }}>
          <Field
            label="Contraseña"
            icon={Lock}
            type="password"
            autoComplete="new-password"
            placeholder="Crea una contraseña"
            value={form.password}
            onChange={set("password")}
            onBlur={touch("password")}
            error={show("password")}
          />
          <StrengthMeter password={form.password} />
        </div>

        <div className="au-rise" style={{ "--i": 4 }}>
          <Field
            label="Confirmar contraseña"
            icon={Lock}
            type="password"
            autoComplete="new-password"
            placeholder="Repite la contraseña"
            value={form.confirm}
            onChange={set("confirm")}
            onBlur={touch("confirm")}
            error={show("confirm")}
          />
        </div>

        <div className="au-rise" style={{ "--i": 5 }}>
          <label className="flex cursor-pointer items-start gap-3 px-1 text-sm text-slate-300">
            <input
              type="checkbox"
              checked={form.terms}
              onChange={set("terms")}
              onBlur={touch("terms")}
              aria-invalid={!!show("terms")}
              className="mt-0.5 h-5 w-5 shrink-0 rounded accent-tech"
            />
            <span>
              Acepto los{" "}
              <Link to="/terminos" className="font-semibold text-tech underline-offset-4 hover:underline">
                términos y condiciones
              </Link>{" "}
              y la{" "}
              <Link to="/privacidad" className="font-semibold text-tech underline-offset-4 hover:underline">
                política de privacidad
              </Link>
              .
            </span>
          </label>
          {show("terms") && <p className="mt-1.5 pl-9 text-xs text-rose-400">{errors.terms}</p>}
        </div>

        <div className="au-rise pt-1" style={{ "--i": 6 }}>
          <SubmitButton loading={loading}>{loading ? "Creando cuenta..." : "Crear cuenta"}</SubmitButton>
        </div>

        <div className="au-rise" style={{ "--i": 7 }}>
          <Divider>o regístrate con</Divider>
        </div>

        <div className="au-rise" style={{ "--i": 8 }}>
          <GoogleButton onClick={loginWithGoogle}>Continuar con Google</GoogleButton>
        </div>
      </form>

      <p className="au-rise mt-7 text-center text-sm text-slate-400" style={{ "--i": 9 }}>
        ¿Ya tienes cuenta?{" "}
        <Link
          to="/login"
          className="font-semibold text-tech underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-tech"
        >
          Inicia sesión
        </Link>
      </p>
    </AuthLayout>
  );
}