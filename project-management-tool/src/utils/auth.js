const API_BASE_URL = 'http://localhost:5001/api/auth';
const TOKEN_STORAGE_KEY = 'taskflow_auth_token';

export function getStoredToken() {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function saveStoredToken(token) {
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    }
  } catch {
    // Ignore storage quota/privacy mode failures safely.
  }
}

export function clearStoredToken() {
  try {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage errors safely.
  }
}

export function getInitials(name) {
  if (!name || typeof name !== 'string') return 'U';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function formatAuthenticatedUser(apiUser) {
  const safeName = apiUser?.name || 'User';
  return {
    id: apiUser.id,
    name: safeName,
    email: apiUser.email || '',
    role: 'Workspace Member',
    initials: getInitials(safeName),
    avatarColor: '#2563eb',
  };
}

async function parseJsonSafe(response) {
  try {
    return await response.json();
  } catch {
    return {};
  }
}

export async function loginUser({ email, password }) {
  const response = await fetch(`${API_BASE_URL}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });

  const data = await parseJsonSafe(response);
  if (!response.ok) {
    throw new Error(data.error || 'Unable to sign in. Please try again.');
  }
  return data;
}

export async function registerUser({ name, email, password }) {
  const response = await fetch(`${API_BASE_URL}/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, password }),
  });

  const data = await parseJsonSafe(response);
  if (!response.ok) {
    throw new Error(data.error || 'Unable to create account. Please try again.');
  }
  return data;
}

export async function fetchCurrentUser(token) {
  const response = await fetch(`${API_BASE_URL}/me`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await parseJsonSafe(response);
  if (!response.ok) {
    const error = new Error(data.error || 'Session expired.');
    error.status = response.status;
    throw error;
  }
  return data.user;
}
