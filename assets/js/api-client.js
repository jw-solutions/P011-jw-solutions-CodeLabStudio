/**
 * Cliente HTTP desacoplado para CodeLabStudio.
 * - Base configurable vía <meta name="cls-api-base" content="https://api.jw-solutions.com">.
 * - Cookies HttpOnly (credentials: 'include') y token CSRF estrictamente en memoria.
 * - Timeout controlado con AbortController (8 s) para evitar bloqueos de UI.
 * - Cero credenciales ni tokens en localStorage.
 */

const REQUEST_TIMEOUT_MS = 8000;
let csrfToken = null;

export function getApiBase() {
  if (typeof document === 'undefined') return '';
  const meta = document.querySelector('meta[name="cls-api-base"]');
  return (meta?.getAttribute('content') || '').trim().replace(/\/+$/, '');
}

export function apiUrl(path) {
  const base = getApiBase();
  return `${base}${path}`;
}

async function fetchWithTimeout(url, options = {}, timeoutMs = REQUEST_TIMEOUT_MS) {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    return await fetch(url, controller ? { ...options, signal: controller.signal } : options);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function fetchCsrf() {
  try {
    const res = await fetchWithTimeout(apiUrl('/api/csrf'), { credentials: 'include', cache: 'no-store' });
    csrfToken = res.ok ? ((await res.json()).csrf_token || null) : null;
  } catch {
    csrfToken = null;
  }
  return csrfToken;
}

async function sendPost(path, body, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['X-CSRF-Token'] = token;
  return fetchWithTimeout(apiUrl(path), {
    method: 'POST',
    credentials: 'include',
    headers,
    body: JSON.stringify(body),
  });
}

export async function getJson(path) {
  const res = await fetchWithTimeout(apiUrl(path), {
    method: 'GET',
    credentials: 'include',
    cache: 'no-store',
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  return { status: res.status, ok: res.ok, data };
}

export async function postJson(path, body = {}) {
  const isAuth = path.startsWith('/api/auth/') && !path.endsWith('/logout');
  let res = await sendPost(path, body, isAuth ? null : (csrfToken || await fetchCsrf()));
  if (res.status === 403 && !isAuth) {
    csrfToken = null;
    res = await sendPost(path, body, await fetchCsrf());
  }
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (isAuth) {
    csrfToken = res.ok ? (data?.csrf_token || null) : null;
  }
  if (path.endsWith('/logout') && res.ok) {
    csrfToken = null;
  }
  return { status: res.status, ok: res.ok, data };
}
