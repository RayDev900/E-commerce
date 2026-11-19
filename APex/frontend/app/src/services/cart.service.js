import { request } from "./apiClient.js";
import { resolveImageUrl } from "../utils/products.js";

const BASE = "/cart";

/** Obtener el carrito del usuario autenticado */
export const getCart = () => request(`${BASE}/`);

/** Obtener resumen del carrito (cantidad de items, subtotal) */
export const getCartSummary = () => request(`${BASE}/summary`);

/** Agregar un producto al carrito */
export const addToCart = ({ productId, quantity = 1 }) =>
  request(`${BASE}/items`, {
    method: "POST",
    body: JSON.stringify({ productId, quantity }),
  });

/** Actualizar la cantidad de un item en el carrito */
export const updateCartItem = (productId, quantity) =>
  request(`${BASE}/items/${productId}`, {
    method: "PUT",
    body: JSON.stringify({ quantity }),
  });

/** Remover un producto del carrito */
export const removeFromCart = (productId) =>
  request(`${BASE}/items/${productId}`, { method: "DELETE" });

/** Vaciar todo el carrito */
export const clearCart = () => request(`${BASE}/`, { method: "DELETE" });

/** Normaliza un item del carrito para el frontend (formato que espera el Navbar/ProductCard) */
export const normalizeCartItem = (item) => ({
  id: item.productId,
  name: item.product?.name ?? "Producto",
  price: Number(item.product?.price ?? 0),
  qty: item.quantity,
  image: resolveImageUrl(item.product?.images?.[0]?.url),
  slug: item.product?.slug ?? null,
  stock: item.product?.inventory
    ? item.product.inventory.quantity - item.product.inventory.reserved
    : null,
});

/** Normaliza el carrito completo (tolera respuesta { message, data } o el objeto directo) */
export const normalizeCart = (response) => {
  const cart = response?.data ?? response; // la API envuelve en { message, data }
  if (!cart) return { items: [], itemCount: 0, subtotal: 0 };
  const items = (Array.isArray(cart.items) ? cart.items : []).map(normalizeCartItem);
  const itemCount = items.reduce((acc, i) => acc + i.qty, 0);
  const subtotal = items.reduce((acc, i) => acc + i.price * i.qty, 0);
  return { items, itemCount, subtotal };
};
