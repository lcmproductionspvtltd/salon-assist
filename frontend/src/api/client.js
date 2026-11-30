// Thin fetch wrapper: adds the JWT, turns FastAPI errors into readable messages.

function resolveBase() {
  let base = (import.meta.env.VITE_API_URL || 'http://localhost:8000').trim();
  // Render's blueprint hands us a bare service name ("salon-assist-api-xyz"),
  // which is only resolvable inside Render. Turn it into the public URL.
  if (!/^https?:\/\//.test(base)) {
    if (!base.includes('.')) base = `${base}.onrender.com`;
    base = `https://${base}`;
  }
  return base.replace(/\/+$/, '');
}

export const API_BASE = resolveBase();
const TOKEN_KEY = 'sa-token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

function readableError(data, status) {
  const detail = data?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail) && detail.length) {
    const first = detail[0];
    const field = Array.isArray(first.loc) ? first.loc[first.loc.length - 1] : '';
    return `${field ? `${field}: ` : ''}${(first.msg || 'Invalid value').replace(/^Value error, /, '')}`;
  }
  if (status === 0) return 'Cannot reach the server. Is the backend running?';
  return `Something went wrong (${status}).`;
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export async function request(path, { method = 'GET', body, query } = {}) {
  const url = new URL(API_BASE + path);
  Object.entries(query || {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, v);
  });
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(url, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
  } catch {
    throw new ApiError(readableError(null, 0), 0);
  }
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(readableError(data, res.status), res.status);
  return data;
}

export const api = {
  get: (path, query) => request(path, { query }),
  post: (path, body) => request(path, { method: 'POST', body: body ?? {} }),
  patch: (path, body) => request(path, { method: 'PATCH', body: body ?? {} }),
  del: (path) => request(path, { method: 'DELETE' }),
};
