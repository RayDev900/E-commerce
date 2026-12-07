import { request } from './apiClient.js';

// Prefijo con el que montaste `profileRouter` en tu app de Express
// (por ejemplo app.use('/profile', profileRouter)). Cámbialo si usas otro.
const BASE = '/profile';

export const getAddresses = () => request(`${BASE}/addresses`);

export const createAddress = (address) =>
  request(`${BASE}/addresses`, { method: 'POST', body: JSON.stringify(address) });

export const updateAddress = (id, address) =>
  request(`${BASE}/addresses/${id}`, { method: 'PUT', body: JSON.stringify(address) });

export const deleteAddress = (id) => request(`${BASE}/addresses/${id}`, { method: 'DELETE' });

export const setDefaultAddress = (id) => request(`${BASE}/addresses/${id}/default`, { method: 'PATCH' });


export const getOrders = () => request(`${BASE}/orders`);

export const getOrderById = (id) => request(`${BASE}/orders/${id}`);

export const createOrder = ({ addressId, deliveryType, notes, paymentMethod } = {}) =>
  request(`${BASE}/orders`, {
    method: 'POST',
    body: JSON.stringify({ addressId, deliveryType, notes, paymentMethod }),
  });

/* ==================== CUENTA ==================== */

export const updateProfile = ({ name, phone }) =>
  request(`${BASE}/me`, {
    method: 'PATCH',
    body: JSON.stringify({ name, phone }),
  });

export const changePassword = ({ currentPassword, newPassword }) =>
  request(`${BASE}/password`, {
    method: 'PATCH',
    body: JSON.stringify({ currentPassword, newPassword }),
  });


export const getFavorites = () => request(`${BASE}/favorites`);

export const addFavorite = (productId) =>
  request(`${BASE}/favorites`, { method: 'POST', body: JSON.stringify({ productId }) });

export const removeFavorite = (productId) => request(`${BASE}/favorites/${productId}`, { method: 'DELETE' });

export const checkFavorite = (productId) => request(`${BASE}/favorites/${productId}/check`);


export const toArray = (data, ...keys) => {
  if (Array.isArray(data)) return data;
  for (const k of [...keys, 'data', 'items', 'results']) {
    if (Array.isArray(data?.[k])) return data[k];
  }
  return [];
};

/* ==================== RESEÑAS (TIENDA) ==================== */

/** Estadísticas e items aprobados de un producto (endpoint público) */
export const getProductReviews = (productId) => request(`/reviews/products/${productId}`);

/** Mis reseñas (para prellenar la ficha si ya reseñé) */
export const getMyReviews = () => request(`${BASE}/reviews`);

/** Crear o actualizar mi reseña de un producto */
export const submitReview = ({ productId, rating, title, comment }) =>
  request(`${BASE}/reviews`, {
    method: 'POST',
    body: JSON.stringify({ productId, rating, title, comment }),
  });

export const normalizeAddress = (a) => ({
  id: a.id,
  label: a.label || 'Casa',
  recipient: a.recipient ?? '',
  phone: a.phone ?? '',
  street: a.street ?? '',
  sector: a.sector ?? '',
  city: a.city ?? '',
  province: a.province ?? '',
  reference: a.reference ?? '',
  isDefault: Boolean(a.isDefault ?? a.is_default),
});

const STATUS_ALIASES = {
  pending: 'pending',
  paid: 'processing',
  confirmed: 'processing',
  processing: 'processing',
  preparing: 'processing',
  shipped: 'shipped',
  in_transit: 'shipped',
  delivered: 'delivered',
  completed: 'delivered',
  cancelled: 'cancelled',
  canceled: 'cancelled',
};

export const normalizeOrder = (o) => {
  const status = String(o.status ?? '').toLowerCase();
  const items = o.items ?? o.orderItems ?? o.products ?? [];
  return {
    id: o.id,
    number: o.orderNumber ?? o.number ?? o.code ?? String(o.id ?? '').slice(0, 8).toUpperCase(),
    createdAt: o.createdAt ?? o.created_at ?? null,
    status: STATUS_ALIASES[status] ?? status,
    total: Number(o.total ?? o.totalAmount ?? o.total_amount ?? 0),
    items: items.map((i) => ({
      name: i.name ?? i.productName ?? i.product?.name ?? 'Producto',
      qty: Number(i.quantity ?? i.qty ?? 1),
      price: Number(i.price ?? i.unitPrice ?? i.unit_price ?? i.product?.price ?? 0),
    })),
  };
};