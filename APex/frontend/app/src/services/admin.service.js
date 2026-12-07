import { request } from "./apiClient.js";

const BASE = "/admin";

export const createUserAdmin = ({ name, email, password, role } = {}) =>
  request(`${BASE}/users`, {
    method: "POST",
    body: JSON.stringify({ name, email, password, role }),
  });

export const deleteUserAdmin = (id) =>
  request(`${BASE}/users/${id}`, { method: "DELETE" });

export const createOrderAdmin = ({ userId, deliveryType = "PICKUP", addressId, items, notes, paymentMethod = "CASH", status = "PENDING" } = {}) =>
  request(`${BASE}/orders`, {
    method: "POST",
    body: JSON.stringify({ userId, deliveryType, addressId, items, notes, paymentMethod, status }),
  });

/* ==================== DASHBOARD ==================== */

export const getDashboardStats = () => request(`${BASE}/dashboard/stats`);

/* ==================== USUARIOS ==================== */

export const getAllUsers = ({ page, limit, search, role } = {}) => {
  const qs = new URLSearchParams();
  if (page) qs.set("page", page);
  if (limit) qs.set("limit", limit);
  if (search) qs.set("search", search);
  if (role) qs.set("role", role);
  return request(`${BASE}/users?${qs.toString()}`);
};

export const getUserById = (id) => request(`${BASE}/users/${id}`);

export const updateUserRole = (id, role) =>
  request(`${BASE}/users/${id}/role`, {
    method: "PATCH",
    body: JSON.stringify({ role }),
  });

/* ==================== PRODUCTOS ==================== */

export const getAllProductsAdmin = ({ page, limit, search, isActive, categoryId } = {}) => {
  const qs = new URLSearchParams();
  if (page) qs.set("page", page);
  if (limit) qs.set("limit", limit);
  if (search) qs.set("search", search);
  if (isActive !== undefined) qs.set("isActive", isActive);
  if (categoryId) qs.set("categoryId", categoryId);
  return request(`${BASE}/products?${qs.toString()}`);
};

export const toggleProductStatus = (productId) =>
  request(`${BASE}/products/${productId}/status`, {
    method: "PATCH",
  });

export const getProductById = (productId) =>
  request(`/products/${productId}`);

export const createProduct = (data) =>
  request("/products", {
    method: "POST",
    body: JSON.stringify(data),
  });

export const updateProduct = (id, data) =>
  request(`/products/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });

export const deleteProduct = (id) =>
  request(`/products/${id}`, { method: "DELETE" });

/* ==================== IMÁGENES DE PRODUCTO ==================== */

/** Sube una o varias imágenes (campo multipart "images") */
export const uploadProductImages = (productId, files) => {
  const formData = new FormData();
  for (const file of files) formData.append("images", file);
  return request(`/products/${productId}/images`, {
    method: "POST",
    body: formData,
  });
};

export const deleteProductImage = (productId, imageId) =>
  request(`/products/${productId}/images/${imageId}`, { method: "DELETE" });

export const setPrimaryProductImage = (productId, imageId) =>
  request(`/products/${productId}/images/${imageId}/primary`, { method: "PATCH" });

export const updateProductImageAlt = (productId, imageId, altText) =>
  request(`/products/${productId}/images/${imageId}`, {
    method: "PATCH",
    body: JSON.stringify({ altText }),
  });

/* ==================== ÓRDENES ==================== */

export const getAllOrdersAdmin = ({ page, limit, status, userId, deliveryType, search } = {}) => {
  const qs = new URLSearchParams();
  if (page) qs.set("page", page);
  if (limit) qs.set("limit", limit);
  if (status) qs.set("status", status);
  if (userId) qs.set("userId", userId);
  if (deliveryType) qs.set("deliveryType", deliveryType);
  if (search) qs.set("search", search);
  return request(`${BASE}/orders?${qs.toString()}`);
};

export const getOrderByIdAdmin = (id) => request(`${BASE}/orders/${id}`);

export const updateOrderStatus = (id, status, note) =>
  request(`${BASE}/orders/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status, note }),
  });

/** Pago simulado: aprobación manual desde el panel */
export const updateOrderPayment = (id, status) =>
  request(`${BASE}/orders/${id}/payment`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });

/* ==================== CATEGORÍAS ==================== */

export const getAllCategoriesAdmin = () => request(`${BASE}/categories`);

export const createCategory = (data) =>
  request(`${BASE}/categories`, {
    method: "POST",
    body: JSON.stringify(data),
  });

export const updateCategory = (id, data) =>
  request(`${BASE}/categories/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });

export const deleteCategory = (id) =>
  request(`${BASE}/categories/${id}`, { method: "DELETE" });

/* ==================== INVENTARIO ==================== */

/** Ajustar stock/mínimo de un producto (registra StockMovement ADJUSTMENT en backend) */
export const updateProductInventory = (productId, { quantity, minStock, note } = {}) => {
  const body = {};
  if (quantity !== undefined) body.quantity = Number(quantity);
  if (minStock !== undefined) body.minStock = Number(minStock);
  if (note && String(note).trim()) body.note = String(note).trim();
  return request(`${BASE}/products/${productId}/inventory`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
};

/* ==================== MARCAS Y ATRIBUTOS ==================== */

export const getBrandsAdmin = () => request(`${BASE}/brands`);

export const getCategoryAttributesAdmin = (categoryId) =>
  request(`${BASE}/categories/${categoryId}/attributes`);

/* ==================== RESEÑAS ==================== */

export const deleteReviewAdmin = (id) =>
  request(`${BASE}/reviews/${id}`, { method: "DELETE" });

export const getAllReviewsAdmin = ({ page, limit, isApproved, search } = {}) => {
  const qs = new URLSearchParams();
  if (page) qs.set("page", page);
  if (limit) qs.set("limit", limit);
  if (isApproved !== undefined) qs.set("isApproved", isApproved);
  if (search) qs.set("search", search);
  return request(`${BASE}/reviews?${qs.toString()}`);
};

export const approveReview = (id, isApproved) =>
  request(`${BASE}/reviews/${id}/approve`, {
    method: "PATCH",
    body: JSON.stringify({ isApproved }),
  });
