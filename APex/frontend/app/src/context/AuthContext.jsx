import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { logout as apiLogout, restoreSession } from "../services/auth.service.js";

const AuthContext = createContext(null);

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth debe usarse dentro de <AuthProvider>");
  return ctx;
};

/* ------------------------------------------------------------------ */
/*  Da forma al usuario a partir de la respuesta de tu API             */
/*                                                                     */
/*  Tu login devuelve `data` con `accessToken`. Si además trae `user`, */
/*  se usa. Si no, se leen nombre y correo del propio token (JWT).     */
/*  Ajusta `userFrom` si tus campos se llaman distinto.                */
/* ------------------------------------------------------------------ */

function decodeJwt(token) {
  try {
    const b64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
}

export function userFrom(data) {
  if (!data) return null;
  const claims = data.accessToken ? decodeJwt(data.accessToken) : null;
  const raw = data.user ?? data.data?.user ?? (claims ? { id: claims.sub ?? claims.id, name: claims.name, email: claims.email, role: claims.role } : null);
  if (!raw) return null;

  return {
    id: raw.id ?? raw._id ?? null,
    name: raw.name ?? raw.fullName ?? raw.username ?? raw.email?.split("@")[0] ?? "Usuario",
    email: raw.email ?? "",
    phone: raw.phone ?? "",
    avatar: raw.avatar ?? raw.picture ?? null,
    role: raw.role ?? claims?.role ?? "CUSTOMER",
    createdAt: raw.createdAt ?? raw.created_at ?? null,
  };
}

/* ------------------------------------------------------------------ */
/*  Provider                                                           */
/* ------------------------------------------------------------------ */

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState("loading"); // loading | ready

  // Al abrir la app intenta recuperar la sesión con el refresh de tu apiClient
  useEffect(() => {
    let ignore = false;
    restoreSession()
      .then((data) => !ignore && setUser(userFrom(data)))
      .catch(() => !ignore && setUser(null))
      .finally(() => !ignore && setStatus("ready"));
    return () => {
      ignore = true;
    };
  }, []);

  // Pásala como `onAuthenticated` a LoginPage y RegisterPage
  const signIn = useCallback((data) => setUser(userFrom(data)), []);

  const signOut = useCallback(async () => {
    try {
      await apiLogout();
    } finally {
      setUser(null);
    }
  }, []);

  const updateUser = useCallback((patch) => setUser((u) => (u ? { ...u, ...patch } : u)), []);

  const value = useMemo(
    () => ({ user, status, isAuthenticated: !!user, signIn, signOut, updateUser }),
    [user, status, signIn, signOut, updateUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}