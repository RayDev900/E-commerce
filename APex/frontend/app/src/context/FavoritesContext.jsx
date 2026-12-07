import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

import { useAuth } from "./AuthContext";
import { addFavorite, getFavorites, removeFavorite, toArray } from "../services/profile";
import { normalize } from "../utils/products";

/* ------------------------------------------------------------------ */
/*  Favoritos compartidos                                              */
/*                                                                     */
/*  - Con sesión: los productos con id UUID viajan a la API            */
/*    (POST/DELETE /profile/favorites). Tu backend exige UUID.         */
/*  - Sin sesión, o productos de ejemplo con id de texto (como los     */
/*    destacados del carrusel): se guardan solo en este navegador.     */
/*  - Al iniciar sesión, los favoritos locales con UUID se suben.      */
/* ------------------------------------------------------------------ */

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const LOCAL_KEY = "apex:favorites:local";

const FavoritesContext = createContext(null);

// Versión que no lanza error: ProductCard funciona con o sin provider
export const useFavoritesMaybe = () => useContext(FavoritesContext);

export const useFavorites = () => {
  const ctx = useContext(FavoritesContext);
  if (!ctx) throw new Error("useFavorites debe usarse dentro de <FavoritesProvider>");
  return ctx;
};

// El almacenamiento solo guarda datos serializables (sin la ilustración `art`)
const clean = ({ art, ...rest }) => rest;
const toProducts = (data) => toArray(data, "favorites").map((f) => normalize(f.product ?? f));

function readLocal() {
  try {
    const list = JSON.parse(localStorage.getItem(LOCAL_KEY));
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function FavoritesProvider({ children }) {
  const { user, status } = useAuth();
  const [serverItems, setServerItems] = useState([]);
  const [localItems, setLocalItems] = useState(readLocal);

  const localRef = useRef(localItems);
  localRef.current = localItems;

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_KEY, JSON.stringify(localItems.map(clean)));
    } catch {
      /* almacenamiento no disponible */
    }
  }, [localItems]);

  // Con sesión: trae los favoritos del servidor y sube los locales válidos
  useEffect(() => {
    if (status !== "ready") return;
    if (!user) {
      setServerItems([]);
      return;
    }
    let ignore = false;
    (async () => {
      try {
        let list = toProducts(await getFavorites());
        const pending = localRef.current.filter(
          (p) => UUID_RE.test(String(p.id)) && !list.some((s) => String(s.id) === String(p.id))
        );
        if (pending.length) {
          await Promise.allSettled(pending.map((p) => addFavorite(p.id)));
          list = toProducts(await getFavorites());
          setLocalItems((l) => l.filter((p) => !UUID_RE.test(String(p.id))));
        }
        if (!ignore) setServerItems(list);
      } catch {
        if (!ignore) setServerItems([]);
      }
    })();
    return () => {
      ignore = true;
    };
  }, [user?.id, user?.email, status]);

  const items = useMemo(() => {
    const seen = new Set(serverItems.map((p) => String(p.id)));
    return [...serverItems, ...localItems.filter((p) => !seen.has(String(p.id)))];
  }, [serverItems, localItems]);

  const ids = useMemo(() => new Set(items.map((p) => String(p.id))), [items]);
  const has = useCallback((id) => ids.has(String(id)), [ids]);

  const toggle = useCallback(
    async (product) => {
      const id = String(product.id);
      const isFav = ids.has(id);

      if (user && UUID_RE.test(id)) {
        // Cambio optimista; se revierte si la API falla
        const prev = serverItems;
        setServerItems(isFav ? prev.filter((p) => String(p.id) !== id) : [...prev, clean(product)]);
        setLocalItems((l) => l.filter((p) => String(p.id) !== id));
        try {
          await (isFav ? removeFavorite(id) : addFavorite(id));
        } catch {
          setServerItems(prev);
        }
      } else {
        setLocalItems((l) => (isFav ? l.filter((p) => String(p.id) !== id) : [...l, clean(product)]));
      }
    },
    [ids, user, serverItems]
  );

  const value = useMemo(() => ({ items, count: items.length, has, toggle }), [items, has, toggle]);

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}