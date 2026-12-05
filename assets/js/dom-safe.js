/**
 * Utilidades seguras de construcción DOM para CodeLabStudio.
 * Política estricta: 0 innerHTML con datos externos, 0 estilos inline,
 * validación explícita de protocolos en URLs.
 */

const SAFE_PROTOCOLS = new Set(['https:', 'http:']);

/**
 * Crea un elemento DOM con atributos seguros y texto/hijos.
 * @param {string} tag
 * @param {Record<string, string | boolean | null | undefined>} [attrs]
 * @param {...(Node | string | null | undefined)} children
 * @returns {HTMLElement}
 */
export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === null || value === undefined || value === false) continue;
    if (key === 'className') {
      node.className = String(value);
    } else if (key === 'textContent') {
      node.textContent = String(value);
    } else if (key === 'style') {
      // Bloqueado intencionalmente por política CSP sin unsafe-inline
      continue;
    } else if (value === true) {
      node.setAttribute(key, '');
    } else {
      node.setAttribute(key, String(value));
    }
  }
  for (const child of children) {
    if (child === null || child === undefined) continue;
    if (typeof child === 'string') {
      node.appendChild(document.createTextNode(child));
    } else {
      node.appendChild(child);
    }
  }
  return node;
}

/**
 * Limpia de forma segura todos los nodos hijos de un contenedor.
 * @param {Element} container
 */
export function clearNode(container) {
  while (container.firstChild) {
    container.removeChild(container.firstChild);
  }
}

/**
 * Valida que una URL sea relativa segura o utilice https:/http:.
 * @param {string} rawUrl
 * @returns {string}
 */
export function safeUrl(rawUrl) {
  const value = String(rawUrl || '').trim();
  if (!value) return '#';
  if (value.startsWith('#') || value.startsWith('/') || /^[a-zA-Z0-9._-]+\//.test(value)) {
    return value;
  }
  try {
    const parsed = new URL(value, window.location.origin);
    if (SAFE_PROTOCOLS.has(parsed.protocol)) {
      return parsed.href;
    }
  } catch {
    return '#';
  }
  return '#';
}

/**
 * Formatea una fecha ISO YYYY-MM-DD a texto legible en español.
 * @param {string} isoDate
 * @returns {string}
 */
export function formatDateEs(isoDate) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate || ''));
  if (!match) return String(isoDate || '');
  const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  const monthIdx = Number(match[2]) - 1;
  const monthLabel = months[monthIdx] || match[2];
  return `${match[3]} ${monthLabel} ${match[1]}`;
}

/**
 * Formatea una fecha ISO YYYY-MM-DD respetando el idioma activo.
 * @param {string} isoDate
 * @param {string} [locale]
 * @returns {string}
 */
export function formatDateLocalized(isoDate, locale = 'es') {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate || ''));
  if (!match) return String(isoDate || '');
  if (locale === 'es') return formatDateEs(isoDate);
  try {
    const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
    return new Intl.DateTimeFormat(locale, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(date);
  } catch {
    return formatDateEs(isoDate);
  }
}

/**
 * Normaliza y acota texto de entrada de usuario para salidas cliente seguras.
 * @param {unknown} raw
 * @param {number} [maxLen]
 * @returns {string}
 */
export function cleanInput(raw, maxLen = 280) {
  return String(raw || '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

/**
 * Lee un conjunto de cadenas desde localStorage con degradación segura.
 * @param {string} storageKey
 * @returns {Set<string>}
 */
export function loadStoredSet(storageKey) {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return new Set(Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : []);
  } catch {
    return new Set();
  }
}

/**
 * Persiste un conjunto de cadenas en localStorage sin lanzar si está bloqueado.
 * @param {string} storageKey
 * @param {Set<string>} set
 */
export function saveStoredSet(storageKey, set) {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify([...set]));
  } catch {
    /* almacenamiento bloqueado */
  }
}
