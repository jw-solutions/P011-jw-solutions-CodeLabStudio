const SAFE_PROTOCOLS = new Set(['https:', 'http:']);
export const MAX_INPUT_UTF8_BYTES = 16384;
const UTF8_ENC = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;

export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false || k === 'style') continue;
    if (k === 'className') node.className = String(v);
    else if (k === 'textContent') node.textContent = String(v);
    else if (v === true) node.setAttribute(k, '');
    else node.setAttribute(k, String(v));
  }
  for (const c of children) {
    if (c !== null && c !== undefined) node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
  }
  return node;
}

export function clearNode(container) {
  while (container.firstChild) container.removeChild(container.firstChild);
}

export function safeUrl(rawUrl) {
  const v = String(rawUrl || '').trim();
  if (!v) return '#';
  if (v.startsWith('#') || v.startsWith('/') || /^[a-zA-Z0-9._-]+\//.test(v)) return v;
  try {
    const p = new URL(v, window.location.origin);
    if (SAFE_PROTOCOLS.has(p.protocol)) return p.href;
  } catch { /* ignore */ }
  return '#';
}

export function formatDateEs(isoDate) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate || ''));
  if (!m) return String(isoDate || '');
  const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  return `${m[3]} ${months[Number(m[2]) - 1] || m[2]} ${m[1]}`;
}

export function formatDateLocalized(isoDate, locale = 'es') {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate || ''));
  if (!m) return String(isoDate || '');
  if (locale === 'es') return formatDateEs(isoDate);
  try {
    return new Intl.DateTimeFormat(locale, { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(
      new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))),
    );
  } catch {
    return formatDateEs(isoDate);
  }
}

export function truncateUtf8Bytes(raw, maxBytes = MAX_INPUT_UTF8_BYTES) {
  const s = String(raw || '');
  const byteLen = (x) => (UTF8_ENC ? UTF8_ENC.encode(x).length : unescape(encodeURIComponent(x)).length);
  if (byteLen(s) <= maxBytes) return s;
  let lo = 0, hi = s.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (byteLen(s.slice(0, mid)) <= maxBytes) lo = mid;
    else hi = mid - 1;
  }
  return s.slice(0, lo);
}

export function cleanInput(raw, maxLen = 280, maxBytes = MAX_INPUT_UTF8_BYTES) {
  return truncateUtf8Bytes(raw, maxBytes).replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

export function loadStoredSet(key) {
  try {
    const p = JSON.parse(window.localStorage.getItem(key) || '[]');
    return new Set(Array.isArray(p) ? p.filter((x) => typeof x === 'string') : []);
  } catch {
    return new Set();
  }
}

export function saveStoredSet(key, set) {
  try { window.localStorage.setItem(key, JSON.stringify([...set])); } catch { /* ignore */ }
}
