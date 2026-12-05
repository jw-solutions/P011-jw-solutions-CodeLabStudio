/** Cuenta, Planes Pro, Certificados verificables y Pagos (0 innerHTML, 0 inline styles). */
import { el, clearNode, safeUrl, loadStoredSet, saveStoredSet } from './dom-safe.js';
import { getJson, postJson } from './api-client.js';
import { lang, loadContentTranslations, t } from './i18n.js';

const STORAGE_KEY = 'cls_completed_steps_v1';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TX_RE = /^[A-Za-z0-9_-]{6,80}$/;
const CERT_CODE_RE = /^[A-Za-z0-9_-]{4,64}$/;
const $ = (id) => document.getElementById(id);
const setTxt = (node, text) => { if (node) node.textContent = text; };

const PLAN_CATALOG = {
  pro_30d: { price: '12.00', days: 30, benefits: ['planBenSync', 'planBenPortfolioCv', 'planBenCert30', 'planBenStack'] },
  pro_90d: { price: '30.00', days: 90, benefits: ['planBenCert90', 'planBenLinkedIn', 'planBenStack90'] },
  pro_365d: { price: '99.00', days: 365, benefits: ['planBenCert365', 'planBenBilingual', 'planBenPortfolio'] },
};

const CHANNEL_MAP = {
  binance_p2p: 'binance_p2p',
  crypto_gateway: 'crypto_gateway',
  card_checkout: 'paypal_checkout',
};

let authState = { authenticated: false, email: '', plan: 'free', proActive: false };
let selectedPlan = 'pro_90d';
let selectedChannel = 'binance_p2p';
let activeOrder = null;
let cachedPaths = [];
let activePreviewId = '';
let previewTriggerBtn = null;

export function getAuthState() {
  return { ...authState };
}

const loadLocalSteps = () => [...loadStoredSet(STORAGE_KEY)];
const saveLocalSteps = (steps) => saveStoredSet(STORAGE_KEY, new Set(steps));

async function computeFingerprint() {
  const parts = [navigator.userAgent || '', navigator.language || '', `${screen?.width || 0}x${screen?.height || 0}`, Intl.DateTimeFormat().resolvedOptions().timeZone || ''].join('|');
  try {
    if (globalThis.crypto?.subtle) {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(parts));
      return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
    }
  } catch {}
  return parts.slice(0, 64);
}

function updateHeaderAuthUI() {
  const openBtn = $('cls-btn-account');
  const logoutBtn = $('cls-btn-logout');
  const badge = $('cls-user-badge');
  const syncBadge = $('cls-sync-status');
  const certAuthBar = $('cls-cert-auth-bar');

  if (openBtn) openBtn.hidden = authState.authenticated;
  if (logoutBtn) logoutBtn.hidden = !authState.authenticated;
  if (badge) {
    const cleanEmail = String(authState.email || '').trim();
    if (authState.authenticated && cleanEmail) {
      const label = authState.proActive ? `${cleanEmail} · PRO` : cleanEmail;
      badge.textContent = label;
      badge.setAttribute('title', label);
      badge.hidden = false;
    } else {
      badge.textContent = '';
      badge.removeAttribute('title');
      badge.hidden = true;
    }
  }
  setTxt(syncBadge, authState.authenticated ? t('progressSyncOnline') : t('progressSyncLocal'));
  if (certAuthBar) certAuthBar.hidden = authState.authenticated;
  document.dispatchEvent(new CustomEvent('cls:auth-changed', { detail: { ...authState } }));
}

async function syncProgressWithServer(pushLocal = false) {
  if (!authState.authenticated) return;
  const localSteps = loadLocalSteps();
  try {
    const res = pushLocal ? await postJson('/api/academy/sync', { completed: localSteps }) : await getJson('/api/academy/progress');
    if (!res.ok || !res.data) return;
    const remote = Array.isArray(res.data.completed) ? res.data.completed : [];
    const merged = [...new Set([...localSteps, ...remote])];
    saveLocalSteps(merged);
    if (typeof res.data.is_pro === 'boolean') {
      authState.proActive = res.data.is_pro;
      updateHeaderAuthUI();
    }
    document.dispatchEvent(new CustomEvent('cls:progress-synced', { detail: { completed: merged } }));
  } catch {}
}

async function checkSession() {
  try {
    const res = await getJson('/api/me');
    if (res.ok && res.data?.email) {
      authState = { authenticated: true, email: String(res.data.email), plan: res.data.pro_active ? 'pro' : (res.data.plan || 'free'), proActive: Boolean(res.data.pro_active || res.data.plan === 'pro') };
      updateHeaderAuthUI();
      await syncProgressWithServer(false);
      return authState;
    }
  } catch {}
  authState = { authenticated: false, email: '', plan: 'free', proActive: false };
  updateHeaderAuthUI();
  return authState;
}

function openDialog(dialog) {
  if (!dialog) return;
  if (typeof dialog.showModal === 'function') { if (!dialog.open) dialog.showModal(); } else { dialog.hidden = false; }
}

function closeDialog(dialog) {
  if (!dialog) return;
  if (typeof dialog.close === 'function' && dialog.open) dialog.close(); else dialog.hidden = true;
}

function bindDialogClose(dialog) {
  dialog.querySelectorAll('[data-cls-close]').forEach((b) => b.addEventListener('click', () => closeDialog(dialog)));
  dialog.addEventListener('click', (ev) => { if (ev.target === dialog) closeDialog(dialog); });
}

function openAuthWithNotice(msgKey) {
  if (msgKey) setTxt($('cls-auth-status'), t(msgKey));
  openDialog($('cls-auth-modal'));
}

function goToPlans() {
  window.location.hash = '#planes';
  $('planes')?.scrollIntoView({ behavior: 'smooth' });
}

function initAuthDialog() {
  const dialog = $('cls-auth-modal');
  if (!dialog) return;
  const form = $('cls-auth-form');
  const statusEl = $('cls-auth-status');
  const submitBtn = $('cls-auth-submit');
  const hintEl = $('cls-auth-hint');
  const tabs = [...dialog.querySelectorAll('[data-cls-auth-tab]')];
  let mode = 'register';

  function setMode(next) {
    mode = next === 'login' ? 'login' : 'register';
    tabs.forEach((b) => b.setAttribute('aria-selected', String(b.dataset.clsAuthTab === mode)));
    if (form?.elements?.password) form.elements.password.autocomplete = mode === 'register' ? 'new-password' : 'current-password';
    if (hintEl) hintEl.hidden = mode !== 'register';
    setTxt(submitBtn, t(mode === 'register' ? 'authSubmitRegister' : 'authSubmitLogin'));
    setTxt(statusEl, '');
  }

  tabs.forEach((b) => b.addEventListener('click', () => setMode(b.dataset.clsAuthTab)));
  bindDialogClose(dialog);
  $('cls-btn-account')?.addEventListener('click', () => { setMode('register'); openDialog(dialog); });
  document.querySelectorAll('[data-cls-open-auth]').forEach((b) => b.addEventListener('click', () => { setMode(b.dataset.clsOpenAuth === 'login' ? 'login' : 'register'); openDialog(dialog); }));

  $('cls-btn-logout')?.addEventListener('click', async () => {
    try { await postJson('/api/auth/logout', {}); } catch {}
    authState = { authenticated: false, email: '', plan: 'free', proActive: false };
    updateHeaderAuthUI();
    renderCertificatesGrid().catch(() => {});
  });

  form?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const email = String(form.elements.email?.value || '').trim().toLowerCase();
    const password = String(form.elements.password?.value || '');
    if (!EMAIL_RE.test(email) || password.length < 10) { setTxt(statusEl, t('authErrInvalidInput')); return; }
    if (submitBtn) submitBtn.disabled = true;
    setTxt(statusEl, t('authProcessing'));
    try {
      const endpoint = mode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const payload = mode === 'register' ? { email, password, device_fingerprint: await computeFingerprint() } : { email, password };
      const res = await postJson(endpoint, payload);
      if (res.ok) {
        setTxt(statusEl, t('authSuccess'));
        await checkSession();
        await syncProgressWithServer(true);
        await renderCertificatesGrid();
        closeDialog(dialog);
      } else if (res.status === 409) setTxt(statusEl, t('authErrExists'));
      else if (res.status === 401) setTxt(statusEl, t('authErrCredentials'));
      else if (res.status === 429) setTxt(statusEl, t('authErrRate'));
      else setTxt(statusEl, t('authErrGeneric'));
    } catch { setTxt(statusEl, t('apiOfflineNotice')); }
    finally { if (submitBtn) submitBtn.disabled = false; }
  });

  setMode('register');
  document.addEventListener('cls:lang', () => setMode(mode));
}

function renderPlanBenefits(planId) {
  const listEl = $('cls-plan-benefits');
  if (!listEl) return;
  const spec = PLAN_CATALOG[planId] || PLAN_CATALOG.pro_90d;
  clearNode(listEl);
  for (const key of spec.benefits) listEl.appendChild(el('li', { textContent: t(key) }));
}

function renderOrderMeta() {
  const metaBox = $('cls-order-meta');
  if (!metaBox) return;
  if (!activeOrder) { metaBox.hidden = true; return; }
  metaBox.hidden = false;
  setTxt($('cls-order-code'), activeOrder.order_code || '');
  setTxt($('cls-order-status'), String(activeOrder.status || 'PENDING').toUpperCase());
  setTxt($('cls-order-amount'), `$${activeOrder.amount_usd || PLAN_CATALOG[selectedPlan].price} ${activeOrder.currency || 'USD'}`);
  const extraEl = $('cls-order-instructions');
  if (extraEl) {
    clearNode(extraEl);
    if (activeOrder.binance_uid && activeOrder.holder_name) extraEl.append(el('span', { textContent: `${t('payBinanceUid')}: ${activeOrder.binance_uid} · ${t('payBinanceHolder')}: ${activeOrder.holder_name}` }));
    else if (activeOrder.pricing?.total_amount) extraEl.append(el('span', { textContent: `${t('payTotalWithFees')}: $${activeOrder.pricing.total_amount} ${activeOrder.pricing.currency || 'USD'}` }));
  }
  const link = $('cls-order-checkout-link');
  if (link) {
    if (activeOrder.checkout_url) { link.href = safeUrl(activeOrder.checkout_url); link.hidden = false; }
    else link.hidden = true;
  }
}

function initProAndPaymentsDialog() {
  const dialog = $('cls-pro-modal');
  if (!dialog) return;
  const planBtns = [...dialog.querySelectorAll('[data-cls-plan]')];
  const payTabs = [...dialog.querySelectorAll('[data-cls-pay-tab]')];
  const trialBtn = $('cls-trial-btn');
  const trialStatus = $('cls-trial-status');
  const createOrderBtn = $('cls-create-order-btn');
  const checkOrderBtn = $('cls-check-order-btn');
  const payStatusEl = $('cls-pay-status');
  const reportForm = $('cls-tx-report-form');
  const reportStatus = $('cls-tx-status');
  const panes = { binance_p2p: $('cls-pay-pane-binance'), crypto_gateway: $('cls-pay-pane-crypto'), card_checkout: $('cls-pay-pane-card') };

  function selectPlan(planId) {
    if (!PLAN_CATALOG[planId]) return;
    selectedPlan = planId;
    planBtns.forEach((b) => { const a = b.dataset.clsPlan === planId; b.classList.toggle('is-active', a); b.setAttribute('aria-pressed', String(a)); });
    renderPlanBenefits(planId);
  }

  function selectChannel(ch) {
    if (!CHANNEL_MAP[ch]) return;
    selectedChannel = ch;
    payTabs.forEach((b) => { const a = b.dataset.clsPayTab === ch; b.classList.toggle('is-active', a); b.setAttribute('aria-selected', String(a)); });
    Object.entries(panes).forEach(([k, p]) => { if (p) p.hidden = k !== ch; });
  }

  planBtns.forEach((b) => b.addEventListener('click', () => selectPlan(b.dataset.clsPlan)));
  payTabs.forEach((b) => b.addEventListener('click', () => selectChannel(b.dataset.clsPayTab)));
  bindDialogClose(dialog);
  document.querySelectorAll('[data-cls-open-pro]').forEach((b) => b.addEventListener('click', () => {
    const preset = b.dataset.clsOpenPro;
    if (preset && PLAN_CATALOG[preset]) selectPlan(preset);
    openDialog(dialog);
  }));

  trialBtn?.addEventListener('click', async () => {
    if (!authState.authenticated) { setTxt(trialStatus, t('payRequireAuth')); closeDialog(dialog); openAuthWithNotice('payRequireAuth'); return; }
    trialBtn.disabled = true;
    setTxt(trialStatus, t('authProcessing'));
    try {
      const res = await postJson('/api/subscriptions/trial', { device_fingerprint: await computeFingerprint() });
      if (res.ok) { setTxt(trialStatus, t('trialActivated')); await checkSession(); await renderCertificatesGrid(); }
      else if (res.status === 409) setTxt(trialStatus, t('trialAlreadyUsed'));
      else setTxt(trialStatus, t('authErrGeneric'));
    } catch { setTxt(trialStatus, t('apiOfflineNotice')); }
    finally { trialBtn.disabled = false; }
  });

  createOrderBtn?.addEventListener('click', async () => {
    if (!authState.authenticated) { setTxt(payStatusEl, t('payRequireAuth')); closeDialog(dialog); openAuthWithNotice('payRequireAuth'); return; }
    createOrderBtn.disabled = true;
    setTxt(payStatusEl, t('payCreatingOrder'));
    try {
      const res = await postJson('/api/payments/orders', { plan_id: selectedPlan, channel: CHANNEL_MAP[selectedChannel] });
      if (res.ok && res.data?.order_code) { activeOrder = res.data; renderOrderMeta(); setTxt(payStatusEl, t('payOrderReady')); }
      else if (res.status === 503) setTxt(payStatusEl, t('payChannelUnavailable'));
      else setTxt(payStatusEl, t('authErrGeneric'));
    } catch { setTxt(payStatusEl, t('apiOfflineNotice')); }
    finally { createOrderBtn.disabled = false; }
  });

  checkOrderBtn?.addEventListener('click', async () => {
    if (!activeOrder?.order_code) { setTxt(payStatusEl, t('payCreateOrderFirst')); return; }
    checkOrderBtn.disabled = true;
    try {
      const res = await getJson(`/api/payments/orders/${encodeURIComponent(activeOrder.order_code)}`);
      if (res.ok && res.data) {
        activeOrder = res.data;
        renderOrderMeta();
        if (String(res.data.status).toUpperCase() === 'PAID') { setTxt(payStatusEl, t('payVerifiedSuccess')); await checkSession(); await renderCertificatesGrid(); }
        else setTxt(payStatusEl, t('payStillPending'));
      } else if (res.status === 401 || res.status === 403) setTxt(payStatusEl, t('payRequireAuth'));
      else setTxt(payStatusEl, t('authErrGeneric'));
    } catch { setTxt(payStatusEl, t('apiOfflineNotice')); }
    finally { checkOrderBtn.disabled = false; }
  });

  reportForm?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const txid = String(reportForm.elements.txid?.value || '').trim();
    if (!TX_RE.test(txid)) { setTxt(reportStatus, t('payTxInvalid')); return; }
    if (!activeOrder?.order_code) { setTxt(reportStatus, t('payCreateOrderFirst')); return; }
    const submitBtn = reportForm.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;
    setTxt(reportStatus, t('authProcessing'));
    try {
      const res = await postJson(`/api/payments/orders/${encodeURIComponent(activeOrder.order_code)}/report`, { txid });
      if (res.ok) {
        setTxt(reportStatus, res.data?.activated ? t('payVerifiedSuccess') : t('payTxReported'));
        if (res.data?.activated) { await checkSession(); await renderCertificatesGrid(); }
      } else if (res.status === 401 || res.status === 403) setTxt(reportStatus, t('payRequireAuth'));
      else setTxt(reportStatus, t('authErrGeneric'));
    } catch { setTxt(reportStatus, t('apiOfflineNotice')); }
    finally { if (submitBtn) submitBtn.disabled = false; }
  });

  selectPlan(selectedPlan);
  selectChannel(selectedChannel);
  document.addEventListener('cls:lang', () => { renderPlanBenefits(selectedPlan); renderOrderMeta(); });
}

async function loadPathsCatalog() {
  if (cachedPaths.length > 0) return cachedPaths;
  const manifestUrl = $('paths-selector')?.getAttribute('data-manifest') || 'data/learning-paths.json';
  try {
    const res = await fetch(manifestUrl, { headers: { Accept: 'application/json' } });
    if (!res.ok) return [];
    const doc = await res.json();
    cachedPaths = Array.isArray(doc?.paths) ? doc.paths : [];
  } catch { cachedPaths = []; }
  return cachedPaths;
}

async function issueCertificateForPath(path, feedbackEl) {
  if (!authState.authenticated) { setTxt(feedbackEl, t('payRequireAuth')); openAuthWithNotice('payRequireAuth'); return; }
  if (!authState.proActive) { setTxt(feedbackEl, t('certRequiresPro')); goToPlans(); return; }
  try {
    const res = await postJson('/api/academy/certificates/issue', { cert_type: 'path', target_slug: path.id, language_code: lang, ui_locale: lang });
    if (res.ok && res.data?.cert_code) setTxt(feedbackEl, t('certIssuedOk', { code: res.data.cert_code }));
    else setTxt(feedbackEl, t('certIssuePendingBackend'));
  } catch { setTxt(feedbackEl, t('apiOfflineNotice')); }
}

async function renderCertPreviewModal(pathId) {
  const dialog = $('cls-cert-preview-modal');
  const body = $('cls-cert-pv-body');
  if (!dialog || !body) return;
  const path = (await loadPathsCatalog()).find((p) => p.id === pathId);
  if (!path) return;
  const tr = await loadContentTranslations(lang);
  const pTr = tr?.paths?.[path.id] || {};
  const title = pTr.title || path.title;
  const code = pTr.code || path.code;
  const doneSet = loadStoredSet(STORAGE_KEY);
  const total = (path.roadmap || []).length;
  const done = (path.roadmap || []).filter((s) => doneSet.has(s.id)).length;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  const isEligible = total > 0 && done >= total;
  const routeHref = safeUrl(`rutas/${path.slug || path.id}/index.html`);
  const holder = authState.authenticated && authState.email ? authState.email : t('certPvGuest');
  const feedbackEl = $('cls-cert-action-status');

  const verifyLink = el('a', { className: 'cls-detail-link', href: '#cls-cert-verify-form', textContent: `${t('certPvVerifyLink')} · codelab.jw-solutions.com/#certificados` });
  verifyLink.addEventListener('click', () => { closeDialog(dialog); $('cls-cert-code-input')?.focus(); });

  const actions = el('div', { className: 'cert-card-actions' });
  if (!isEligible) {
    actions.appendChild(el('a', { className: 'btn btn--primary', href: routeHref, textContent: t('certPvGoPath') }));
    if (!authState.authenticated) {
      const b = el('button', { type: 'button', className: 'btn btn--secondary', textContent: t('certPvLoginSave') });
      b.addEventListener('click', () => { closeDialog(dialog); openAuthWithNotice('payRequireAuth'); });
      actions.appendChild(b);
    }
  } else if (!authState.authenticated) {
    const b = el('button', { type: 'button', className: 'btn btn--primary', textContent: t('certPvLoginIssue') });
    b.addEventListener('click', () => { closeDialog(dialog); openAuthWithNotice('payRequireAuth'); });
    actions.appendChild(b);
  } else if (!authState.proActive) {
    const b = el('button', { type: 'button', className: 'btn btn--primary', textContent: t('certPvSeePlans') });
    b.addEventListener('click', () => { closeDialog(dialog); goToPlans(); });
    actions.appendChild(b);
  } else {
    const b = el('button', { type: 'button', className: 'btn btn--primary', textContent: t('certPvIssueOfficial') });
    b.addEventListener('click', () => { closeDialog(dialog); issueCertificateForPath(path, feedbackEl); });
    actions.appendChild(b);
  }

  clearNode(body);
  body.append(
    el('div', { className: 'cert-diploma' },
      el('div', { className: 'cert-card-head' }, el('span', { className: 'path-code', textContent: `CodeLabStudio · ${code}` }), el('span', { className: 'cert-badge cert-badge--ready', textContent: 'HMAC-SHA256' })),
      el('h3', { className: 'cert-card-title', textContent: title }),
      el('p', { className: 'cert-diploma-holder', textContent: holder }),
      el('div', { className: 'cert-card-head' }, el('span', { className: 'cert-badge', textContent: t('certStatusProgress', { done, total }) }), verifyLink),
      el('progress', { className: 'cls-progress', value: String(pct), max: '100', 'aria-label': t('progressAria', { title, pct }) })
    ),
    actions
  );
}

function initCertPreviewDialog() {
  const dialog = $('cls-cert-preview-modal');
  if (!dialog) return;
  bindDialogClose(dialog);
  dialog.addEventListener('close', () => { previewTriggerBtn?.focus(); });
}

async function renderCertificatesGrid() {
  const grid = $('cls-cert-grid');
  const feedbackEl = $('cls-cert-action-status');
  if (!grid) return;
  const paths = await loadPathsCatalog();
  const tr = await loadContentTranslations(lang);
  const doneSet = loadStoredSet(STORAGE_KEY);

  clearNode(grid);
  for (const path of paths) {
    const pTr = tr?.paths?.[path.id] || {};
    const title = pTr.title || path.title;
    const code = pTr.code || path.code;
    const total = (path.roadmap || []).length;
    const done = (path.roadmap || []).filter((s) => doneSet.has(s.id)).length;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    const isEligible = total > 0 && done >= total;
    const routeHref = safeUrl(`rutas/${path.slug || path.id}/index.html`);

    const previewBtn = el('button', { type: 'button', className: 'btn btn--secondary', textContent: t('certPreviewBtn') });
    previewBtn.addEventListener('click', async () => {
      activePreviewId = path.id;
      previewTriggerBtn = previewBtn;
      await renderCertPreviewModal(path.id);
      openDialog($('cls-cert-preview-modal'));
    });

    const primaryAction = isEligible
      ? el('button', { type: 'button', className: 'btn btn--primary', textContent: t('certIssueBtn') })
      : el('a', { className: 'btn btn--secondary', href: routeHref, textContent: t('certCompleteFirst') });
    if (isEligible) primaryAction.addEventListener('click', () => issueCertificateForPath(path, feedbackEl));

    grid.appendChild(
      el('article', { className: isEligible ? 'cert-card cert-card--ready' : 'cert-card' },
        el('div', { className: 'cert-card-head' }, el('span', { className: 'path-code', textContent: code }), el('span', { className: isEligible ? 'cert-badge cert-badge--ready' : 'cert-badge', textContent: isEligible ? t('certStatusReady') : t('certStatusProgress', { done, total }) })),
        el('h3', { className: 'cert-card-title', textContent: title }),
        el('progress', { className: 'cls-progress', value: String(pct), max: '100', 'aria-label': t('progressAria', { title, pct }) }),
        el('div', { className: 'cert-card-actions' }, previewBtn, primaryAction)
      )
    );
  }
}

function initCertificateVerifier() {
  const form = $('cls-cert-verify-form');
  const statusEl = $('cls-cert-verify-status');
  if (!form || !statusEl) return;
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const code = String(form.elements.certCode?.value || '').trim();
    if (!CERT_CODE_RE.test(code)) { statusEl.textContent = t('certVerifyInvalid'); return; }
    statusEl.textContent = t('authProcessing');
    try {
      const res = await getJson(`/api/academy/certificates/verify/${encodeURIComponent(code)}`);
      if (res.ok && res.data) statusEl.textContent = t('certVerifyValid', { code, holder: res.data.holder_full_name || '—', status: String(res.data.status || 'valid').toUpperCase() });
      else if (res.status === 404) statusEl.textContent = t('certVerifyNotFound');
      else statusEl.textContent = t('authErrGeneric');
    } catch { statusEl.textContent = t('apiOfflineNotice'); }
  });
}

export async function initAccountAndPro() {
  initAuthDialog();
  initProAndPaymentsDialog();
  initCertPreviewDialog();
  initCertificateVerifier();
  await renderCertificatesGrid();
  await checkSession();
  document.addEventListener('cls:progress-changed', () => { renderCertificatesGrid().catch(() => {}); syncProgressWithServer(true).catch(() => {}); });
  document.addEventListener('cls:lang', () => {
    updateHeaderAuthUI();
    renderCertificatesGrid().catch(() => {});
    if (activePreviewId && $('cls-cert-preview-modal')?.open) renderCertPreviewModal(activePreviewId).catch(() => {});
  });
}
