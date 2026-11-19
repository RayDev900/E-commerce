import { request, refreshSession, setAccessToken } from './apiClient.js';

const API_URL = import.meta.env.VITE_API_URL;

export const register = async ({ name, email, password }) => {
  return request('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name, email, password }),
  });
};

export const login = async (email, password) => {
  const data = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  setAccessToken(data.accessToken);
  return data;
};

export const logout = async () => {
  try {
    await request('/auth/logout', { method: 'POST' });
  } finally {
    setAccessToken(null);
  }
};

export const restoreSession = () => refreshSession();

export const loginWithGoogle = () => {
  window.location.href = `${API_URL}/auth/google`;
};

export const forgotPassword = (email) =>
  request('/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });

export const resetPassword = ({ token, password }) =>
  request('/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({ token, password }),
  });