import { useState } from "react";
import { Link } from "react-router-dom";
import { Lock, Mail, KeyRound } from "lucide-react";

import { forgotPassword, resetPassword } from "../../services/auth.service.js";
import AuthLayout, { EMAIL_RE, Field, Notice, SubmitButton } from "./Authlayout";

/**
 * Proyecto académico: no hay servicio de correo. El backend devuelve
 * `devToken` en desarrollo y lo imprime en consola; con él se completa el
 * segundo paso. En producción el token no se expone y habría que enviarlo
 * por email (punto de integración pendiente documentado).
 */
export default function RecuperarPage() {
  const [step, setStep] = useState("request"); // request | reset | done
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const emailError = !email.trim()
    ? "Ingresa tu correo"
    : !EMAIL_RE.test(email.trim())
    ? "Escribe un correo válido"
    : "";

  const passwordError = password.length < 8 ? "Usa al menos 8 caracteres" : "";
  const confirmError = password !== confirm ? "Las contraseñas no coinciden" : "";

  const handleRequest = async (e) => {
    e.preventDefault();
    if (emailError || loading) return;
    setLoading(true);
    setError("");
    try {
      const data = await forgotPassword(email.trim());
      setNotice(data?.devToken ? `Token de prueba: ${data.devToken}` : "");
      setToken(data?.devToken ?? "");
      setStep("reset");
    } catch (err) {
      setError(err?.message || "No se pudo solicitar el enlace");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    if (!token.trim() || passwordError || confirmError || loading) return;
    setLoading(true);
    setError("");
    try {
      await resetPassword({ token: token.trim(), password });
      setStep("done");
    } catch (err) {
      setError(err?.message || "No se pudo actualizar la contraseña");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      aside={{
        title: "Recupera tu cuenta.",
        text: "Solicita un enlace de recuperación y elige una nueva contraseña para volver a comprar.",
      }}
    >
      <h1 className="text-center text-3xl font-extrabold tracking-tight">
        {step === "done" ? "Contraseña actualizada" : "Recuperar contraseña"}
      </h1>

      <div className="mt-6 space-y-3">
        {error && <Notice>{error}</Notice>}
        {notice && <Notice tone="success">{notice}</Notice>}
      </div>

      {step === "request" && (
        <form onSubmit={handleRequest} noValidate className="mt-6 space-y-4">
          <Field
            label="Correo electrónico"
            icon={Mail}
            type="email"
            autoComplete="email"
            placeholder="tucorreo@ejemplo.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={emailError && email ? emailError : ""}
          />
          <SubmitButton loading={loading}>{loading ? "Enviando..." : "Enviar enlace"}</SubmitButton>
        </form>
      )}

      {step === "reset" && (
        <form onSubmit={handleReset} noValidate className="mt-6 space-y-4">
          <Field
            label="Token de recuperación"
            icon={KeyRound}
            placeholder="Pega aquí el token recibido"
            value={token}
            onChange={(e) => setToken(e.target.value)}
          />
          <Field
            label="Nueva contraseña"
            icon={Lock}
            type="password"
            autoComplete="new-password"
            placeholder="Mínimo 8 caracteres"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={password ? passwordError : ""}
          />
          <Field
            label="Confirmar contraseña"
            icon={Lock}
            type="password"
            autoComplete="new-password"
            placeholder="Repite la contraseña"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            error={confirm ? confirmError : ""}
          />
          <SubmitButton loading={loading}>{loading ? "Guardando..." : "Cambiar contraseña"}</SubmitButton>
        </form>
      )}

      {step === "done" && (
        <div className="mt-6 space-y-4 text-center">
          <Notice tone="success">Tu contraseña se actualizó correctamente.</Notice>
          <Link
            to="/login"
            className="inline-block rounded-full bg-primary px-8 py-3 text-sm font-semibold text-white transition hover:bg-primary-hover"
          >
            Ir a iniciar sesión
          </Link>
        </div>
      )}

      <p className="mt-7 text-center text-sm text-slate-400">
        <Link to="/login" className="font-semibold text-tech hover:underline">
          Volver al inicio de sesión
        </Link>
      </p>
    </AuthLayout>
  );
}
