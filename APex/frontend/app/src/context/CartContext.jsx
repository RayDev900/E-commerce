import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { useAuth } from "./AuthContext";

import {
  addToCart as apiAddToCart,
  clearCart as apiClearCart,
  getCart as apiGetCart,
  getCartSummary as apiGetCartSummary,
  removeFromCart as apiRemoveFromCart,
  updateCartItem as apiUpdateCartItem,
  normalizeCart,
} from "../services/cart.service";

const CartContext = createContext(null);

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart debe usarse dentro de <CartProvider>");
  return ctx;
};

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [itemCount, setItemCount] = useState(0);
  const [subtotal, setSubtotal] = useState(0);
  const [status, setStatus] = useState("idle"); // idle | loading | ready | error
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    if (!user) {
      setItems([]);
      setItemCount(0);
      setSubtotal(0);
      setStatus("idle");
      return;
    }
    setStatus("loading");
    try {
      const data = await apiGetCart();
      const normalized = normalizeCart(data);
      setItems(normalized.items);
      setItemCount(normalized.itemCount);
      setSubtotal(normalized.subtotal);
      setStatus("ready");
    } catch (err) {
      setStatus("error");
      setError(err?.message || "No se pudo cargar el carrito");
    }
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const addItem = useCallback(
    async ({ productId, quantity = 1 }) => {
      try {
        await apiAddToCart({ productId, quantity });
        await refresh();
        setError(""); // operación exitosa: descarta avisos previos
        return true;
      } catch (err) {
        setError(err?.message || "No se pudo agregar al carrito");
        return false;
      }
    },
    [refresh]
  );

  const updateItem = useCallback(
    async (productId, quantity) => {
      if (quantity < 1) return;
      try {
        await apiUpdateCartItem(productId, quantity);
        await refresh();
        setError("");
      } catch (err) {
        setError(err?.message || "No se pudo actualizar la cantidad");
      }
    },
    [refresh]
  );

  const removeItem = useCallback(
    async (productId) => {
      try {
        await apiRemoveFromCart(productId);
        await refresh();
        setError("");
      } catch (err) {
        setError(err?.message || "No se pudo eliminar el producto");
      }
    },
    [refresh]
  );

  const clear = useCallback(async () => {
    try {
      await apiClearCart();
      setItems([]);
      setItemCount(0);
      setSubtotal(0);
      setError("");
    } catch (err) {
      setError(err?.message || "No se pudo vaciar el carrito");
    }
  }, []);

  const getSummary = useCallback(async () => {
    try {
      return await apiGetCartSummary();
    } catch (err) {
      setError(err?.message || "No se pudo obtener el resumen");
      return null;
    }
  }, []);

  const clearError = useCallback(() => setError(""), []);

  const value = useMemo(
    () => ({
      items,
      itemCount,
      subtotal,
      status,
      error,
      refresh,
      addItem,
      updateItem,
      removeItem,
      clear,
      getSummary,
      clearError,
    }),
    [items, itemCount, subtotal, status, error, refresh, addItem, updateItem, removeItem, clear, getSummary, clearError]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
