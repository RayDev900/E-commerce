/**
 * Cliente HTTP único del frontend.
 *
 * Toda llamada a la API pasa por aquí:
 *  - API_URL / API_ORIGIN se leen una sola vez de VITE_API_URL.
 *  - fetchWithWakeUp() muestra un aviso si el backend tarda > 3 s en responder
 *    (cold start del plan gratuito) y reintenta hasta 3 veces con espera creciente.
 *
 * Los componentes no necesitan cambios: los servicios siguen importando
 * `request` desde src/services/apiClient.js, que reexporta este módulo.
 */

/**
 * Base de la API en un solo lugar.
 * - Producción: SOLO import.meta.env.VITE_API_URL (nunca un localhost horneado).
 * - Desarrollo: fallback a http://localhost:4000 si no hay variable.
 * - Se normaliza para terminar en un único "/api", con o sin barra final.
 */
const DEV_FALLBACK = "http://localhost:4000";
const configured = String(import.meta.env.VITE_API_URL ?? "").trim();

function normalizeApiBase(raw) {
  const base = String(raw ?? "").trim().replace(/\/+$/, "");
  if (!base) return "";
  // Quita repeticiones de /api al final y deja una sola.
  const normalized = base.replace(/(?:\/api)+$/i, "/api");
  return normalized.toLowerCase().endsWith("/api") ? normalized : `${normalized}/api`;
}

export const API_URL = normalizeApiBase(configured || (import.meta.env.DEV ? DEV_FALLBACK : ""));

if (!configured && import.meta.env.PROD) {
  console.warn("VITE_API_URL no configurado: las llamadas a la API no tienen base absoluta.");
}

/** Origen del backend sin el sufijo /api (para imágenes y OAuth) */
export const API_ORIGIN = API_URL.replace(/\/api\/?$/, "");

export function buildApiUrl(path = "") {
  return `${API_URL}${String(path).startsWith("/") ? path : `/${path}`}`;
}

/* ------------------------------------------------------------------ */
/*  Aviso de "servidor despertando"                                    */
/* ------------------------------------------------------------------ */

const WAKE_DELAY_MS = 3000;
const MAX_ATTEMPTS = 4; // primer intento + 3 reintentos
const RETRY_DELAYS_MS = [1000, 2000, 4000];
const ATTEMPT_TIMEOUT_MS = 15000;

let wakeBanner = null;
let slowRequests = 0;

function showWakeBanner() {
  if (typeof document === "undefined") return;
  slowRequests += 1;
  if (wakeBanner) return;

  const el = document.createElement("div");
  el.setAttribute("role", "status");
  el.setAttribute("aria-live", "polite");
  el.className =
    "fixed bottom-5 left-1/2 z-[9999] flex -translate-x-1/2 items-center gap-3 rounded-xl bg-slate-900/95 px-4 py-3 text-sm text-white shadow-xl ring-1 ring-white/10";
  el.innerHTML = `
    <svg class="animate-spin h-5 w-5 shrink-0 text-white" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
      <path class="opacity-90" fill="currentColor" d="M4 12a8 8 0 0 1 8-8v4a4 4 0 0 0-4 4H4z"></path>
    </svg>
    <span>Despertando el servidor (plan gratuito), un momento...</span>
  `;
  document.body.appendChild(el);
  wakeBanner = el;
}

function hideWakeBanner() {
  slowRequests = Math.max(0, slowRequests - 1);
  if (slowRequests === 0 && wakeBanner) {
    wakeBanner.remove();
    wakeBanner = null;
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * fetch con aviso de cold start y reintentos automáticos.
 * Reintenta ante errores de red/timeout y ante 5xx en peticiones seguras (GET/HEAD).
 */
export async function fetchWithWakeUp(path, options = {}) {
  let bannerVisible = false;
  const markSlow = () => {
    if (!bannerVisible) {
      showWakeBanner();
      bannerVisible = true;
    }
  };
  const method = String(options.method ?? "GET").toUpperCase();
  const safeToRetry = method === "GET" || method === "HEAD" || method === "OPTIONS";

  try {
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
      const controller = new AbortController();
      const onExternalAbort = () => controller.abort();
      if (options.signal) {
        if (options.signal.aborted) controller.abort();
        else options.signal.addEventListener("abort", onExternalAbort, { once: true });
      }

      const timeoutId = setTimeout(() => controller.abort(), ATTEMPT_TIMEOUT_MS);
      const slowTimer = attempt === 0 ? setTimeout(markSlow, WAKE_DELAY_MS) : null;
      const canRetry = attempt < MAX_ATTEMPTS - 1;

      try {
        const res = await fetch(buildApiUrl(path), { ...options, signal: controller.signal });
        if (res.status >= 500 && safeToRetry && canRetry) {
          markSlow();
          await sleep(RETRY_DELAYS_MS[attempt]);
          continue;
        }
        return res;
      } catch (error) {
        // Si el llamador canceló la petición, no reintentamos.
        if (error?.name === "AbortError" && options.signal?.aborted) throw error;
        if (!canRetry) throw error;
        markSlow();
        await sleep(RETRY_DELAYS_MS[attempt]);
      } finally {
        clearTimeout(timeoutId);
        if (slowTimer) clearTimeout(slowTimer);
        if (options.signal) options.signal.removeEventListener("abort", onExternalAbort);
      }
    }
  } finally {
    if (bannerVisible) hideWakeBanner();
  }
}

/* ------------------------------------------------------------------ */
/*  Sesión (access token) y requests del app                           */
/* ------------------------------------------------------------------ */

let accessToken = null;
let refreshPromise = null;

export const setAccessToken = (token) => {
  accessToken = token;
};

export const getAccessToken = () => accessToken;

async function parse(res) {
  if (res.status === 204) return null;
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

export async function refreshSession() {
  // Evita varios refresh simultáneos (útil con StrictMode)
  if (!refreshPromise) {
    refreshPromise = fetchWithWakeUp("/auth/refresh", {
      method: "POST",
      credentials: "include",
    })
      .then(async (res) => {
        const data = await parse(res);
        if (!res.ok) throw new Error(data?.error || "Sesión expirada");
        accessToken = data.accessToken;
        return data;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

export async function request(path, options = {}, retry = true) {
  const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;

  const res = await fetchWithWakeUp(path, {
    ...options,
    // Las cookies del refresh token se envían siempre.
    credentials: "include",
    headers: {
      // Con FormData el navegador pone el boundary; no fijar Content-Type manualmente
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
      ...(accessToken && { Authorization: `Bearer ${accessToken}` }),
      ...options.headers,
    },
  });

  // Token vencido: renueva y reintenta una vez
  if (res.status === 401 && retry && path !== "/auth/login") {
    try {
      await refreshSession();
      return request(path, options, false);
    } catch {
      setAccessToken(null);
    }
  }

  const data = await parse(res);
  if (!res.ok) throw new Error(data?.error || data?.message || "Error en la petición");
  return data;
}
