const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const TOKEN_KEY = 'nexamart_auth_token';
const USER_KEY = 'nexamart_auth_user';

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch (e) {
    console.error('Failed to set auth token in localStorage', e);
  }
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setStoredUser(user) {
  try {
    if (user) {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(USER_KEY);
    }
  } catch (e) {
    console.error('Failed to set auth user in localStorage', e);
  }
}

export function clearStoredAuth() {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  } catch (e) {
    console.error('Failed to clear auth from localStorage', e);
  }
}

// Core fetch helper
async function apiFetch(endpoint, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {})
  };

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const errorMsg = data.message || (data.errors && data.errors[0]) || `Request failed with status ${response.status}`;
    const error = new Error(errorMsg);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

// Product APIs
export async function getProducts({ category, search, sort, deals, bestsellers } = {}) {
  const params = new URLSearchParams();
  if (category && category !== 'all') params.append('category', category);
  if (search && search.trim()) params.append('search', search.trim());
  if (sort && sort !== 'featured') params.append('sort', sort);
  if (deals) params.append('deals', 'true');
  if (bestsellers) params.append('bestsellers', 'true');

  const query = params.toString() ? `?${params.toString()}` : '';
  const data = await apiFetch(`/products${query}`);
  return data.products;
}

export async function getDeals() {
  const data = await apiFetch('/products/deals');
  return data.products;
}

export async function getProductById(id) {
  const data = await apiFetch(`/products/${id}`);
  return data.product;
}

export async function getCategoryCounts() {
  const data = await apiFetch('/products/categories');
  return data.counts;
}

// Auth APIs
export async function registerUser({ fullName, email, password }) {
  const data = await apiFetch('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ fullName, email, password })
  });

  if (data.token && data.user) {
    setStoredToken(data.token);
    setStoredUser(data.user);
  }

  return data;
}

export async function loginUser({ email, password }) {
  const data = await apiFetch('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password })
  });

  if (data.token && data.user) {
    setStoredToken(data.token);
    setStoredUser(data.user);
  }

  return data;
}

export async function getCurrentUser() {
  const data = await apiFetch('/auth/me');
  if (data.user) {
    setStoredUser(data.user);
  }
  return data.user;
}

// Order APIs
export async function createOrder(orderPayload) {
  const data = await apiFetch('/orders', {
    method: 'POST',
    body: JSON.stringify(orderPayload)
  });
  return data.order;
}

export async function getUserOrders() {
  const data = await apiFetch('/orders');
  return data.orders;
}

export async function getOrderById(id) {
  const data = await apiFetch(`/orders/${id}`);
  return data.order;
}

export async function trackOrder(id) {
  const data = await apiFetch(`/orders/${id}/track`);
  return data;
}

// User-isolated Cart Persistence
export function getStoredCart(userId) {
  try {
    const key = `nexamart_cart_${userId || 'guest'}`;
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function setStoredCart(userId, cart) {
  try {
    const key = `nexamart_cart_${userId || 'guest'}`;
    localStorage.setItem(key, JSON.stringify(cart || []));
  } catch (e) {
    console.error('Failed to save cart to localStorage', e);
  }
}

export function clearStoredCart(userId) {
  try {
    const key = `nexamart_cart_${userId || 'guest'}`;
    localStorage.removeItem(key);
  } catch (e) {
    console.error('Failed to clear cart', e);
  }
}
