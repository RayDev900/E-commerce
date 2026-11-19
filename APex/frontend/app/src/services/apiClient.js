const API_URL = import.meta.env.VITE_API_URL;

let accessToken = null;
let refreshPromise = null;

export const setAccessToken = (token) => { accessToken = token; };

export const getAccessToken = () => accessToken;

async function parse(res) {
  if (res.status === 204) return null;
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

export async function refreshSession() {
  // Evita varios refresh simultáneos (útil con StrictMode)
  if (!refreshPromise) {
    refreshPromise = fetch(`${API_URL}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    })
      .then(async (res) => {
        const data = await parse(res);
        if (!res.ok) throw new Error(data?.error || 'Sesión expirada');
        accessToken = data.accessToken;
        return data;
      })
      .finally(() => { refreshPromise = null; });
  }
  return refreshPromise;
}

export async function request(path, options = {}, retry = true) {
  const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;

  const res = await fetch(`${API_URL}${path}`, {
    credentials: 'include',
    ...options,
    headers: {
      // Con FormData el navegador pone el boundary; no fijar Content-Type manualmente
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...(accessToken && { Authorization: `Bearer ${accessToken}` }),
      ...options.headers,
    },
  });

  // Token vencido: renueva y reintenta una vez
  if (res.status === 401 && retry && path !== '/auth/login') {
    try {
      await refreshSession();
      return request(path, options, false);
    } catch {
      setAccessToken(null);
    }
  }

  const data = await parse(res);
  if (!res.ok) throw new Error(data?.error || data?.message || 'Error en la petición');
  return data;
}