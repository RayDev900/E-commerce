import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Lock, Mail } from "lucide-react";

import { login, loginWithGoogle } from "../../services/auth.service.js";
import AuthLayout, { Divider, EMAIL_RE, Field, GoogleButton, Notice, SubmitButton, safeRedirect } from "./Authlayout"

export default function Login({ onAuthenticated = () => {} }) {
  const navigate = useNavigate();
  const location = useLocation();

  // A dónde volver después de entrar: ?redirect=/ruta o el estado que deja una ruta protegida
  const redirectTo = safeRedirect(
    new URLSearchParams(location.search).get("redirect") ?? location.state?.from?.pathname
  );
  const justRegistered = Boolean(location.state?.registered);
  const googleError = new URLSearchParams(location.search).get("error");
  const googleMessages = {
    email_exists: "Ese correo ya está registrado con otra cuenta. Inicia sesión con tu método habitual.",
    google_not_configured: "El inicio de sesión con Google no está disponible por ahora.",
    auth_failed: "No se pudo completar el inicio de sesión con Google. Inténtalo de nuevo.",
    session_error: "No se pudo crear la sesión. Inténtalo de nuevo.",
    EMAIL_NOT_VERIFIED: "Tu correo de Google no está verificado.",
  };
  const googleAuthFailed = googleError
    ? googleMessages[googleError] ?? "No se pudo completar el inicio de sesión con Google. Inténtalo de nuevo."
    : null;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [touched, setTouched] = useState({ email: false, password: false });
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");
  const [errorKey, setErrorKey] = useState(0); // cambia para repetir la animación del error

  const errors = {
    email: !email.trim() ? "Ingresa tu correo" : !EMAIL_RE.test(email.trim()) ? "Escribe un correo válido" : "",
    password: !password ? "Ingresa tu contraseña" : "",
  };

  const touch = (field) => setTouched((t) => ({ ...t, [field]: true }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({ email: true, password: true });
    if (errors.email || errors.password || loading) return;

    setLoading(true);
    setServerError("");
    try {
      const data = await login(email.trim(), password);
      onAuthenticated(data);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setServerError(err?.message || "No se pudo iniciar sesión");
      setErrorKey((k) => k + 1);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      aside={{
        title: "Bienvenido de vuelta.",
        text: "Inicia sesión para seguir tus pedidos, guardar tus favoritos y comprar más rápido.",
      }}
    >
      <div className="au-rise" style={{ "--i": 0 }}>
        <h1 className="text-center text-3xl font-extrabold tracking-tight">Iniciar sesión</h1>
        <p className="mt-2 text-center text-sm text-slate-400">Entra a tu cuenta de APex.</p>
      </div>

      <div className="mt-6 space-y-3">
        {justRegistered && !serverError && (
          <Notice tone="success">Cuenta creada. Ya puedes iniciar sesión.</Notice>
        )}
        {googleAuthFailed && !serverError && (
          <Notice>{googleAuthFailed}</Notice>
        )}
        {serverError && (
          <div key={errorKey}>
            <Notice>{serverError}</Notice>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        <div className="au-rise" style={{ "--i": 1 }}>
          <Field
            label="Correo electrónico"
            icon={Mail}
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="tucorreo@ejemplo.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onBlur={() => touch("email")}
            error={touched.email ? errors.email : ""}
          />
        </div>

        <div className="au-rise" style={{ "--i": 2 }}>
          <Field
            label="Contraseña"
            icon={Lock}
            type="password"
            autoComplete="current-password"
            placeholder="Tu contraseña"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onBlur={() => touch("password")}
            error={touched.password ? errors.password : ""}
          />
          <div className="mt-2 text-right">
            <Link
              to="/recuperar"
              className="text-xs text-slate-400 transition hover:text-tech focus-visible:outline-2 focus-visible:outline-tech"
            >
              ¿Olvidaste tu contraseña?
            </Link>
          </div>
        </div>

        <div className="au-rise pt-1" style={{ "--i": 3 }}>
          <SubmitButton loading={loading}>{loading ? "Entrando..." : "Entrar"}</SubmitButton>
        </div>

        <div className="au-rise" style={{ "--i": 4 }}>
          <Divider>o continúa con</Divider>
        </div>

        <div className="au-rise" style={{ "--i": 5 }}>
          <GoogleButton onClick={loginWithGoogle}>Continuar con Google</GoogleButton>
        </div>
      </form>

      <p className="au-rise mt-7 text-center text-sm text-slate-400" style={{ "--i": 6 }}>
        ¿No tienes cuenta?{" "}
        <Link
          to="/register"
          className="font-semibold text-tech underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-tech"
        >
          Regístrate
        </Link>
      </p>
    </AuthLayout>
  );
}