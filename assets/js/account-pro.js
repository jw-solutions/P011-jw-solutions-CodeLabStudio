/**
 * Gestión desacoplada de:
 * 1) Suscripción / Cuenta y sincronización híbrida de avances (localStorage + API).
 * 2) Planes Básico y Pro (pases acumulables 30d/90d/365d + Bono Trial 7 días).
 * 3) Certificados verificables (progreso por ruta, vista previa, emisión y verificador público).
 * 4) Formas de pago (Binance Pay/P2P, Cripto Multi-Wallet, Tarjeta/Checkout Global) y consulta de verificación.
 *
 * Política estricta: 0 innerHTML, 0 estilos inline, 0 secretos/UIDs hardcodeados en cliente.
 */

import { el, clearNode, safeUrl } from './dom-safe.js';
import { getJson, postJson } from './api-client.js';
import { lang, loadContentTranslations, t } from './i18n.js';

const STORAGE_KEY = 'cls_completed_steps_v1';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TX_RE = /^[A-Za-z0-9_-]{6,80}$/;
const CERT_CODE_RE = /^[A-Za-z0-9_-]{4,64}$/;

const PLAN_CATALOG = {
  pro_30d: { price: '12.00', days: 30, benefits: ['planBenSync', 'planBenCert30', 'planBenStack'] },
  pro_90d: { price: '30.00', days: 90, benefits: ['planBenSync', 'planBenCert90', 'planBenLanguages', 'planBenLinkedIn'] },
  pro_365d: { price: '99.00', days: 365, benefits: ['planBenSync', 'planBenCert365', 'planBenBilingual', 'planBenPortfolio'] },
};

const CHANNEL_MAP = {
  binance_p2p: 'binance_p2p',
  crypto_gateway: 'crypto_gateway',
  card_checkout: 'paypal_checkout',
};

let authState = { authenticated: false, email: '', plan: 'free', proActive: false };

export function getAuthState() {
  return { ...authState };
}
let selectedPlan = 'pro_90d';
let selectedChannel = 'binance_p2p';
let activeOrder = null;
let cachedPaths = [];

function loadLocalSteps() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function saveLocalSteps(steps) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify([...new Set(steps)]));
  } catch {
    /* almacenamiento bloqueado */
  }
}

async function computeFingerprint() {
  const parts = [
    navigator.userAgent || '',
    navigator.language || '',
    `${screen?.width || 0}x${screen?.height || 0}`,
    Intl.DateTimeFormat().resolvedOptions().timeZone || '',
  ].join('|');
  try {
    if (globalThis.crypto?.subtle) {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(parts));
      return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
    }
  } catch {
    /* fallback */
  }
  return parts.slice(0, 64);
}

function updateHeaderAuthUI() {
  const openBtn = document.getElementById('cls-btn-account');
  const logoutBtn = document.getElementById('cls-btn-logout');
  const badge = document.getElementById('cls-user-badge');
  const syncBadge = document.getElementById('cls-sync-status');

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
  if (syncBadge) {
    syncBadge.textContent = authState.authenticated ? t('progressSyncOnline') : t('progressSyncLocal');
  }
  document.dispatchEvent(new CustomEvent('cls:auth-changed', { detail: { ...authState } }));
}

async function syncProgressWithServer(pushLocal = false) {
  if (!authState.authenticated) return;
  const localSteps = loadLocalSteps();
  try {
    const res = pushLocal
      ? await postJson('/api/academy/sync', { completed: localSteps })
      : await getJson('/api/academy/progress');
    if (!res.ok || !res.data) return;
    const remoteSteps = Array.isArray(res.data.completed) ? res.data.completed : [];
    const merged = [...new Set([...localSteps, ...remoteSteps])];
    saveLocalSteps(merged);
    if (typeof res.data.is_pro === 'boolean') {
      authState.proActive = res.data.is_pro;
      updateHeaderAuthUI();
    }
    document.dispatchEvent(new CustomEvent('cls:progress-synced', { detail: { completed: merged } }));
  } catch {
    /* modo offline: mantener progreso local */
  }
}

async function checkSession() {
  try {
    const res = await getJson('/api/me');
    if (res.ok && res.data?.email) {
      authState = {
        authenticated: true,
        email: String(res.data.email),
        plan: res.data.pro_active ? 'pro' : (res.data.plan || 'free'),
        proActive: Boolean(res.data.pro_active || res.data.plan === 'pro'),
      };
      updateHeaderAuthUI();
      await syncProgressWithServer(false);
      return authState;
    }
  } catch {
    /* API no disponible o sin sesión */
  }
  authState = { authenticated: false, email: '', plan: 'free', proActive: false };
  updateHeaderAuthUI();
  return authState;
}

function openDialog(dialog) {
  if (!dialog) return;
  if (typeof dialog.showModal === 'function') {
    if (!dialog.open) dialog.showModal();
  } else {
    dialog.hidden = false;
  }
}

function closeDialog(dialog) {
  if (!dialog) return;
  if (typeof dialog.close === 'function' && dialog.open) {
    dialog.close();
  } else {
    dialog.hidden = true;
  }
}

function initAuthDialog() {
  const dialog = document.getElementById('cls-auth-modal');
  const openBtn = document.getElementById('cls-btn-account');
  const logoutBtn = document.getElementById('cls-btn-logout');
  if (!dialog) return;

  const form = document.getElementById('cls-auth-form');
  const statusEl = document.getElementById('cls-auth-status');
  const submitBtn = document.getElementById('cls-auth-submit');
  const hintEl = document.getElementById('cls-auth-hint');
  const tabs = [...dialog.querySelectorAll('[data-cls-auth-tab]')];
  let mode = 'register';

  function setMode(next) {
    mode = next === 'login' ? 'login' : 'register';
    tabs.forEach((btn) => btn.setAttribute('aria-selected', String(btn.dataset.clsAuthTab === mode)));
    if (form?.elements?.password) {
      form.elements.password.autocomplete = mode === 'register' ? 'new-password' : 'current-password';
    }
    if (hintEl) hintEl.hidden = mode !== 'register';
    if (submitBtn) submitBtn.textContent = t(mode === 'register' ? 'authSubmitRegister' : 'authSubmitLogin');
    if (statusEl) statusEl.textContent = '';
  }

  tabs.forEach((btn) => btn.addEventListener('click', () => setMode(btn.dataset.clsAuthTab)));
  dialog.querySelectorAll('[data-cls-close]').forEach((btn) => btn.addEventListener('click', () => closeDialog(dialog)));
  dialog.addEventListener('click', (ev) => {
    if (ev.target === dialog) closeDialog(dialog);
  });

  openBtn?.addEventListener('click', () => {
    setMode('register');
    openDialog(dialog);
  });

  document.querySelectorAll('[data-cls-open-auth]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setMode(btn.dataset.clsOpenAuth === 'login' ? 'login' : 'register');
      openDialog(dialog);
    });
  });

  logoutBtn?.addEventListener('click', async () => {
    try {
      await postJson('/api/auth/logout', {});
    } catch {
      /* ignorar fallo de red */
    }
    authState = { authenticated: false, email: '', plan: 'free', proActive: false };
    updateHeaderAuthUI();
    renderCertificatesGrid().catch(() => {});
  });

  form?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const email = String(form.elements.email?.value || '').trim().toLowerCase();
    const password = String(form.elements.password?.value || '');
    if (!EMAIL_RE.test(email) || password.length < 10) {
      if (statusEl) statusEl.textContent = t('authErrInvalidInput');
      return;
    }
    if (submitBtn) submitBtn.disabled = true;
    if (statusEl) statusEl.textContent = t('authProcessing');
    try {
      const endpoint = mode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const payload = mode === 'register'
        ? { email, password, device_fingerprint: await computeFingerprint() }
        : { email, password };
      const res = await postJson(endpoint, payload);
      if (res.ok) {
        if (statusEl) statusEl.textContent = t('authSuccess');
        await checkSession();
        await syncProgressWithServer(true);
        await renderCertificatesGrid();
        closeDialog(dialog);
      } else if (res.status === 409) {
        if (statusEl) statusEl.textContent = t('authErrExists');
      } else if (res.status === 401) {
        if (statusEl) statusEl.textContent = t('authErrCredentials');
      } else if (res.status === 429) {
        if (statusEl) statusEl.textContent = t('authErrRate');
      } else {
        if (statusEl) statusEl.textContent = t('authErrGeneric');
      }
    } catch {
      if (statusEl) statusEl.textContent = t('apiOfflineNotice');
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });

  setMode('register');
  document.addEventListener('cls:lang', () => setMode(mode));
}

function renderPlanBenefits(planId) {
  const listEl = document.getElementById('cls-plan-benefits');
  if (!listEl) return;
  const spec = PLAN_CATALOG[planId] || PLAN_CATALOG.pro_90d;
  clearNode(listEl);
  for (const key of spec.benefits) {
    listEl.appendChild(el('li', { textContent: t(key) }));
  }
}

function renderOrderMeta() {
  const metaBox = document.getElementById('cls-order-meta');
  const codeEl = document.getElementById('cls-order-code');
  const statusEl = document.getElementById('cls-order-status');
  const amountEl = document.getElementById('cls-order-amount');
  const extraEl = document.getElementById('cls-order-instructions');
  const checkoutLink = document.getElementById('cls-order-checkout-link');
  if (!metaBox) return;

  if (!activeOrder) {
    metaBox.hidden = true;
    return;
  }
  metaBox.hidden = false;
  if (codeEl) codeEl.textContent = activeOrder.order_code || '';
  if (statusEl) statusEl.textContent = String(activeOrder.status || 'PENDING').toUpperCase();
  if (amountEl) {
    amountEl.textContent = `$${activeOrder.amount_usd || PLAN_CATALOG[selectedPlan].price} ${activeOrder.currency || 'USD'}`;
  }
  if (extraEl) {
    clearNode(extraEl);
    if (activeOrder.binance_uid && activeOrder.holder_name) {
      extraEl.append(
        el('span', { textContent: `${t('payBinanceUid')}: ${activeOrder.binance_uid} · ${t('payBinanceHolder')}: ${activeOrder.holder_name}` })
      );
    } else if (activeOrder.pricing?.total_amount) {
      extraEl.append(
        el('span', { textContent: `${t('payTotalWithFees')}: $${activeOrder.pricing.total_amount} ${activeOrder.pricing.currency || 'USD'}` })
      );
    }
  }
  if (checkoutLink) {
    if (activeOrder.checkout_url) {
      checkoutLink.href = safeUrl(activeOrder.checkout_url);
      checkoutLink.hidden = false;
    } else {
      checkoutLink.hidden = true;
    }
  }
}

function initProAndPaymentsDialog() {
  const dialog = document.getElementById('cls-pro-modal');
  if (!dialog) return;

  const planBtns = [...dialog.querySelectorAll('[data-cls-plan]')];
  const payTabs = [...dialog.querySelectorAll('[data-cls-pay-tab]')];
  const trialBtn = document.getElementById('cls-trial-btn');
  const trialStatus = document.getElementById('cls-trial-status');
  const createOrderBtn = document.getElementById('cls-create-order-btn');
  const checkOrderBtn = document.getElementById('cls-check-order-btn');
  const payStatusEl = document.getElementById('cls-pay-status');
  const reportForm = document.getElementById('cls-tx-report-form');
  const reportStatus = document.getElementById('cls-tx-status');
  const txPane = document.getElementById('cls-pay-pane-binance');
  const cryptoPane = document.getElementById('cls-pay-pane-crypto');
  const cardPane = document.getElementById('cls-pay-pane-card');

  function selectPlan(planId) {
    if (!PLAN_CATALOG[planId]) return;
    selectedPlan = planId;
    planBtns.forEach((b) => {
      const active = b.dataset.clsPlan === planId;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    renderPlanBenefits(planId);
  }

  function selectChannel(channelKey) {
    if (!CHANNEL_MAP[channelKey]) return;
    selectedChannel = channelKey;
    payTabs.forEach((b) => {
      const active = b.dataset.clsPayTab === channelKey;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-selected', String(active));
    });
    if (txPane) txPane.hidden = channelKey !== 'binance_p2p';
    if (cryptoPane) cryptoPane.hidden = channelKey !== 'crypto_gateway';
    if (cardPane) cardPane.hidden = channelKey !== 'card_checkout';
  }

  planBtns.forEach((b) => b.addEventListener('click', () => selectPlan(b.dataset.clsPlan)));
  payTabs.forEach((b) => b.addEventListener('click', () => selectChannel(b.dataset.clsPayTab)));
  dialog.querySelectorAll('[data-cls-close]').forEach((b) => b.addEventListener('click', () => closeDialog(dialog)));
  dialog.addEventListener('click', (ev) => {
    if (ev.target === dialog) closeDialog(dialog);
  });

  document.querySelectorAll('[data-cls-open-pro]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const preset = btn.dataset.clsOpenPro;
      if (preset && PLAN_CATALOG[preset]) selectPlan(preset);
      openDialog(dialog);
    });
  });

  trialBtn?.addEventListener('click', async () => {
    if (!authState.authenticated) {
      if (trialStatus) trialStatus.textContent = t('payRequireAuth');
      const authModal = document.getElementById('cls-auth-modal');
      closeDialog(dialog);
      openDialog(authModal);
      return;
    }
    trialBtn.disabled = true;
    if (trialStatus) trialStatus.textContent = t('authProcessing');
    try {
      const res = await postJson('/api/subscriptions/trial', {
        device_fingerprint: await computeFingerprint(),
      });
      if (res.ok) {
        if (trialStatus) trialStatus.textContent = t('trialActivated');
        await checkSession();
        await renderCertificatesGrid();
      } else if (res.status === 409) {
        if (trialStatus) trialStatus.textContent = t('trialAlreadyUsed');
      } else {
        if (trialStatus) trialStatus.textContent = t('authErrGeneric');
      }
    } catch {
      if (trialStatus) trialStatus.textContent = t('apiOfflineNotice');
    } finally {
      trialBtn.disabled = false;
    }
  });

  createOrderBtn?.addEventListener('click', async () => {
    if (!authState.authenticated) {
      if (payStatusEl) payStatusEl.textContent = t('payRequireAuth');
      const authModal = document.getElementById('cls-auth-modal');
      closeDialog(dialog);
      openDialog(authModal);
      return;
    }
    createOrderBtn.disabled = true;
    if (payStatusEl) payStatusEl.textContent = t('payCreatingOrder');
    try {
      const res = await postJson('/api/payments/orders', {
        plan_id: selectedPlan,
        channel: CHANNEL_MAP[selectedChannel],
      });
      if (res.ok && res.data?.order_code) {
        activeOrder = res.data;
        renderOrderMeta();
        if (payStatusEl) payStatusEl.textContent = t('payOrderReady');
      } else if (res.status === 503) {
        if (payStatusEl) payStatusEl.textContent = t('payChannelUnavailable');
      } else {
        if (payStatusEl) payStatusEl.textContent = t('authErrGeneric');
      }
    } catch {
      if (payStatusEl) payStatusEl.textContent = t('apiOfflineNotice');
    } finally {
      createOrderBtn.disabled = false;
    }
  });

  checkOrderBtn?.addEventListener('click', async () => {
    if (!activeOrder?.order_code) {
      if (payStatusEl) payStatusEl.textContent = t('payCreateOrderFirst');
      return;
    }
    checkOrderBtn.disabled = true;
    try {
      const res = await getJson(`/api/payments/orders/${encodeURIComponent(activeOrder.order_code)}`);
      if (res.ok && res.data) {
        activeOrder = res.data;
        renderOrderMeta();
        if (String(res.data.status).toUpperCase() === 'PAID') {
          if (payStatusEl) payStatusEl.textContent = t('payVerifiedSuccess');
          await checkSession();
          await renderCertificatesGrid();
        } else {
          if (payStatusEl) payStatusEl.textContent = t('payStillPending');
        }
      } else if (res.status === 401 || res.status === 403) {
        if (payStatusEl) payStatusEl.textContent = t('payRequireAuth');
      } else {
        if (payStatusEl) payStatusEl.textContent = t('authErrGeneric');
      }
    } catch {
      if (payStatusEl) payStatusEl.textContent = t('apiOfflineNotice');
    } finally {
      checkOrderBtn.disabled = false;
    }
  });

  reportForm?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const txid = String(reportForm.elements.txid?.value || '').trim();
    if (!TX_RE.test(txid)) {
      if (reportStatus) reportStatus.textContent = t('payTxInvalid');
      return;
    }
    if (!activeOrder?.order_code) {
      if (reportStatus) reportStatus.textContent = t('payCreateOrderFirst');
      return;
    }
    const submitBtn = reportForm.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;
    if (reportStatus) reportStatus.textContent = t('authProcessing');
    try {
      const res = await postJson(`/api/payments/orders/${encodeURIComponent(activeOrder.order_code)}/report`, { txid });
      if (res.ok) {
        if (reportStatus) {
          reportStatus.textContent = res.data?.activated ? t('payVerifiedSuccess') : t('payTxReported');
        }
        if (res.data?.activated) {
          await checkSession();
          await renderCertificatesGrid();
        }
      } else if (res.status === 401 || res.status === 403) {
        if (reportStatus) reportStatus.textContent = t('payRequireAuth');
      } else {
        if (reportStatus) reportStatus.textContent = t('authErrGeneric');
      }
    } catch {
      if (reportStatus) reportStatus.textContent = t('apiOfflineNotice');
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });

  selectPlan(selectedPlan);
  selectChannel(selectedChannel);
  document.addEventListener('cls:lang', () => {
    renderPlanBenefits(selectedPlan);
    renderOrderMeta();
  });
}

async function loadPathsCatalog() {
  if (cachedPaths.length > 0) return cachedPaths;
  const selectorEl = document.getElementById('paths-selector');
  const manifestUrl = selectorEl?.getAttribute('data-manifest') || 'data/learning-paths.json';
  try {
    const res = await fetch(manifestUrl, { headers: { Accept: 'application/json' } });
    if (!res.ok) return [];
    const doc = await res.json();
    cachedPaths = Array.isArray(doc?.paths) ? doc.paths : [];
  } catch {
    cachedPaths = [];
  }
  return cachedPaths;
}

async function renderCertificatesGrid() {
  const grid = document.getElementById('cls-cert-grid');
  const feedbackEl = document.getElementById('cls-cert-action-status');
  if (!grid) return;

  const paths = await loadPathsCatalog();
  const tr = await loadContentTranslations(lang);
  const doneSet = new Set(loadLocalSteps());

  clearNode(grid);
  for (const path of paths) {
    const pTr = tr?.paths?.[path.id] || {};
    const title = pTr.title || path.title;
    const code = pTr.code || path.code;
    const total = (path.roadmap || []).length;
    const done = (path.roadmap || []).filter((s) => doneSet.has(s.id)).length;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    const isEligible = total > 0 && done >= total;

    const previewBtn = el('button', {
      type: 'button',
      className: 'btn btn--secondary',
      textContent: t('certPreviewBtn'),
    });

    previewBtn.addEventListener('click', async () => {
      if (!authState.authenticated) {
        if (feedbackEl) feedbackEl.textContent = t('certPreviewLocal', { title, done, total });
        return;
      }
      try {
        const res = await postJson('/api/academy/certificates/preview', {
          cert_type: 'path',
          target_slug: path.id,
          language_code: lang,
        });
        if (res.ok && res.data) {
          if (feedbackEl) {
            feedbackEl.textContent = res.data.requirements_met
              ? t('certPreviewReady', { title })
              : t('certPreviewLocal', { title, done, total });
          }
        } else if (feedbackEl) {
          feedbackEl.textContent = t('certPreviewLocal', { title, done, total });
        }
      } catch {
        if (feedbackEl) feedbackEl.textContent = t('apiOfflineNotice');
      }
    });

    const issueBtn = el('button', {
      type: 'button',
      className: isEligible ? 'btn btn--primary' : 'btn btn--secondary',
      textContent: isEligible ? t('certIssueBtn') : t('certCompleteFirst'),
    });

    issueBtn.addEventListener('click', async () => {
      if (!isEligible) {
        if (feedbackEl) feedbackEl.textContent = t('certNeedAllStages', { title, done, total });
        return;
      }
      if (!authState.authenticated) {
        if (feedbackEl) feedbackEl.textContent = t('payRequireAuth');
        openDialog(document.getElementById('cls-auth-modal'));
        return;
      }
      if (!authState.proActive) {
        if (feedbackEl) feedbackEl.textContent = t('certRequiresPro');
        openDialog(document.getElementById('cls-pro-modal'));
        return;
      }
      try {
        const res = await postJson('/api/academy/certificates/issue', {
          cert_type: 'path',
          target_slug: path.id,
          language_code: lang,
          ui_locale: lang,
        });
        if (res.ok && res.data?.cert_code) {
          if (feedbackEl) feedbackEl.textContent = t('certIssuedOk', { code: res.data.cert_code });
        } else {
          if (feedbackEl) feedbackEl.textContent = t('certIssuePendingBackend');
        }
      } catch {
        if (feedbackEl) feedbackEl.textContent = t('apiOfflineNotice');
      }
    });

    grid.appendChild(
      el(
        'article',
        { className: isEligible ? 'cert-card cert-card--ready' : 'cert-card' },
        el(
          'div',
          { className: 'cert-card-head' },
          el('span', { className: 'path-code', textContent: code }),
          el('span', {
            className: isEligible ? 'cert-badge cert-badge--ready' : 'cert-badge',
            textContent: isEligible ? t('certStatusReady') : t('certStatusProgress', { done, total }),
          })
        ),
        el('h3', { className: 'cert-card-title', textContent: title }),
        el('progress', {
          className: 'cls-progress',
          value: String(pct),
          max: '100',
          'aria-label': t('progressAria', { title, pct }),
        }),
        el('div', { className: 'cert-card-actions' }, previewBtn, issueBtn)
      )
    );
  }
}

function initCertificateVerifier() {
  const form = document.getElementById('cls-cert-verify-form');
  const statusEl = document.getElementById('cls-cert-verify-status');
  if (!form || !statusEl) return;

  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const code = String(form.elements.certCode?.value || '').trim();
    if (!CERT_CODE_RE.test(code)) {
      statusEl.textContent = t('certVerifyInvalid');
      return;
    }
    statusEl.textContent = t('authProcessing');
    try {
      const res = await getJson(`/api/academy/certificates/verify/${encodeURIComponent(code)}`);
      if (res.ok && res.data) {
        const holder = res.data.holder_full_name || '—';
        const status = String(res.data.status || 'valid').toUpperCase();
        statusEl.textContent = t('certVerifyValid', { code, holder, status });
      } else if (res.status === 404) {
        statusEl.textContent = t('certVerifyNotFound');
      } else {
        statusEl.textContent = t('authErrGeneric');
      }
    } catch {
      statusEl.textContent = t('apiOfflineNotice');
    }
  });
}

export async function initAccountAndPro() {
  initAuthDialog();
  initProAndPaymentsDialog();
  initCertificateVerifier();
  await renderCertificatesGrid();
  await checkSession();

  document.addEventListener('cls:progress-changed', () => {
    renderCertificatesGrid().catch(() => {});
    syncProgressWithServer(true).catch(() => {});
  });

  document.addEventListener('cls:lang', () => {
    updateHeaderAuthUI();
    renderCertificatesGrid().catch(() => {});
  });
}
