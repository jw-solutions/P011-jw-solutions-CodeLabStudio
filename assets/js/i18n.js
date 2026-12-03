// Motor i18n reactivo para CodeLabStudio en 7 idiomas: es, en, pt-BR, pt-PT, fr, de, it.
// Replicado de la arquitectura modular de Code Formatter con carga bajo demanda y 0 innerHTML.
export const SUPPORTED_LANGS = ['es', 'en', 'pt-BR', 'pt-PT', 'fr', 'de', 'it'];
export const LANG_OPTIONS = [
  ['es', 'ES · Español'],
  ['en', 'EN · English'],
  ['pt-BR', 'PT-BR · Português (Brasil)'],
  ['pt-PT', 'PT-PT · Português (Portugal)'],
  ['fr', 'FR · Français'],
  ['de', 'DE · Deutsch'],
  ['it', 'IT · Italiano'],
];

const UI_KEY = 'cls.ui_lang';
const FALLBACK_KEYS = ['p12.ui_lang', 'jw_lang'];

export function normalizeLang(raw) {
  const v = String(raw || '').trim().toLowerCase();
  if (!v) return null;
  if (v === 'pt' || v === 'pt-br') return 'pt-BR';
  if (v === 'pt-pt') return 'pt-PT';
  const base = v.split('-')[0];
  return (
    SUPPORTED_LANGS.find((l) => l.toLowerCase() === v) ||
    (['es', 'en', 'fr', 'de', 'it'].includes(base) ? base : null)
  );
}

function resolveLang() {
  if (typeof location !== 'undefined') {
    try {
      const q = normalizeLang(new URLSearchParams(location.search).get('lang'));
      if (q) return q;
    } catch {
      /* ignorar */
    }
  }
  if (typeof localStorage !== 'undefined') {
    try {
      const saved = normalizeLang(localStorage.getItem(UI_KEY));
      if (saved) return saved;
      for (const key of FALLBACK_KEYS) {
        const inherited = normalizeLang(localStorage.getItem(key));
        if (inherited) return inherited;
      }
    } catch {
      /* ignorar */
    }
  }
  if (typeof navigator !== 'undefined') {
    return normalizeLang(navigator.language) || 'es';
  }
  return 'es';
}

export let lang = resolveLang();
export let intlLocale = lang;

const es = (await import('./locales/es.js')).default;
const initial = lang === 'es' ? es : (await import(`./locales/${lang}.js`)).default;
const messages = { ...es, ...initial };
const contentCache = new Map();

export const t = (key, vars = {}) =>
  String(messages[key] ?? key).replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''));

export function getContentRoot() {
  if (typeof document === 'undefined') return '';
  return document.documentElement.getAttribute('data-i18n-root') || '';
}

export async function loadContentTranslations(targetLang = lang) {
  const l = normalizeLang(targetLang) || 'es';
  if (l === 'es') return null;
  if (contentCache.has(l)) return contentCache.get(l);
  const root = getContentRoot();
  const url = `${root}data/i18n/${l}.json`;
  try {
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!res.ok) return null;
    const data = await res.json();
    contentCache.set(l, data);
    return data;
  } catch {
    return null;
  }
}

export async function setLang(next) {
  const l = normalizeLang(next);
  if (!l || l === lang) return false;
  const bundle = l === 'es' ? es : (await import(`./locales/${l}.js`)).default;
  Object.keys(messages).forEach((k) => delete messages[k]);
  Object.assign(messages, es, bundle);
  lang = l;
  intlLocale = l;
  try {
    localStorage.setItem(UI_KEY, l);
  } catch {
    /* ignorar */
  }
  try {
    const url = new URL(location.href);
    if (l === 'es') url.searchParams.delete('lang');
    else url.searchParams.set('lang', l);
    history.replaceState(history.state, '', url);
  } catch {
    /* ignorar */
  }
  applyI18n();
  document.dispatchEvent(new CustomEvent('cls:lang', { detail: { lang: l } }));
  return true;
}

export function applyI18n(root = document) {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = lang;
  const pageTitleKey = document.documentElement.getAttribute('data-page-title-key');
  if (pageTitleKey) {
    document.title = t(pageTitleKey);
  }
  root.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (key) el.textContent = t(key);
  });
  root.querySelectorAll('[data-i18n-aria]').forEach((el) => {
    const key = el.getAttribute('data-i18n-aria');
    if (key) el.setAttribute('aria-label', t(key));
  });
  root.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    const key = el.getAttribute('data-i18n-placeholder');
    if (key) el.setAttribute('placeholder', t(key));
  });
  const select = document.getElementById('cls-ui-lang');
  if (select && select.value !== lang) {
    select.value = lang;
  }
}

export function setupLangSelector(select = document.getElementById('cls-ui-lang')) {
  if (!select) return;
  const options = LANG_OPTIONS.map(([code, label]) => {
    const opt = document.createElement('option');
    opt.value = code;
    opt.textContent = label;
    opt.selected = code === lang;
    return opt;
  });
  select.replaceChildren(...options);
  select.setAttribute('aria-label', t('uiLang'));
  if (!select.dataset.i18nBound) {
    select.dataset.i18nBound = '1';
    select.addEventListener('change', () => {
      setLang(select.value).catch(() => {});
    });
  }
}
