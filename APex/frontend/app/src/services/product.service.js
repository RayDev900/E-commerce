import { request } from './apiClient.js';

// Usa el apiClient compartido: adjunta el accessToken y refresca la sesión si vence.

export const getAllProducts = () => request('/products');

export const getFeaturedProducts = () => request('/products/featured');

export const getProductById = (id) => request(`/products/${id}`);

export const getProductsByCategory = (categoryId) =>
  request(`/products/category/${categoryId}`);

export const getProductBySlug = (slug) =>
  request(`/products/slug/${slug}`);

export const getProductsBySpecs = (specs) => {
  const query = new URLSearchParams(specs).toString();
  return request(`/products/specs?${query}`);
};

export const createProduct = (product) =>
  request('/products', { method: 'POST', body: JSON.stringify(product) });

export const updateProduct = (id, product) =>
  request(`/products/${id}`, { method: 'PUT', body: JSON.stringify(product) });

export const deleteProduct = (id) =>
  request(`/products/${id}`, { method: 'DELETE' });
