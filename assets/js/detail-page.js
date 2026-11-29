import { initEcosystem } from './ecosystem.js';
import { initGa4Consent } from './ga4-consent.js';

const STORAGE_KEY = 'cls_completed_steps_v1';

function loadCompletedSteps() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return new Set(Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : []);
  } catch {
    return new Set();
  }
}

function saveCompletedSteps(stepSet) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify([...stepSet]));
  } catch {
    // Almacenamiento bloqueado por privacidad: continuar en memoria
  }
}

function initMobileNav() {
  const toggleBtn = document.getElementById('nav-toggle');
  const navEl = document.getElementById('site-nav');
  if (!toggleBtn || !navEl) return;

  toggleBtn.addEventListener('click', () => {
    const isOpen = navEl.classList.toggle('is-open');
    toggleBtn.setAttribute('aria-expanded', String(isOpen));
  });
}

function initPathDetailProgress() {
  const buttons = [...document.querySelectorAll('[data-step-toggle]')];
  if (buttons.length === 0) return;

  const progressText = document.getElementById('detail-progress-text');
  const progressBar = document.getElementById('detail-progress-bar');
  const statusEl = document.getElementById('detail-status');
  const completed = loadCompletedSteps();

  function syncUI() {
    let doneCount = 0;
    for (const btn of buttons) {
      const stepId = btn.getAttribute('data-step-toggle') || '';
      const isDone = completed.has(stepId);
      if (isDone) doneCount += 1;
      btn.setAttribute('aria-pressed', String(isDone));
      btn.textContent = isDone ? '✓ Etapa completada' : 'Marcar etapa como completada';
      const stepRow = btn.closest('.roadmap-step');
      if (stepRow) {
        stepRow.classList.toggle('is-done', isDone);
      }
    }

    const total = buttons.length;
    const pct = total > 0 ? Math.round((doneCount / total) * 100) : 0;
    if (progressText) progressText.textContent = `${doneCount}/${total} (${pct}%)`;
    if (progressBar) progressBar.setAttribute('value', String(pct));
  }

  for (const btn of buttons) {
    btn.addEventListener('click', () => {
      const stepId = btn.getAttribute('data-step-toggle') || '';
      if (!stepId) return;
      if (completed.has(stepId)) {
        completed.delete(stepId);
      } else {
        completed.add(stepId);
      }
      saveCompletedSteps(completed);
      syncUI();
      if (statusEl) {
        statusEl.textContent = completed.has(stepId)
          ? 'Etapa marcada como completada.'
          : 'Etapa marcada como pendiente.';
      }
    });
  }

  syncUI();
}

function initDetailCopy() {
  const copyBtn = document.getElementById('detail-copy-btn');
  const codeEl = document.getElementById('detail-code-snippet');
  const feedbackEl = document.getElementById('detail-copy-feedback');
  if (!copyBtn || !codeEl) return;

  copyBtn.addEventListener('click', async () => {
    const text = codeEl.textContent || '';
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      if (feedbackEl) feedbackEl.textContent = 'Código copiado al portapapeles.';
    } catch {
      if (feedbackEl) feedbackEl.textContent = 'Selecciona y copia el bloque manualmente.';
    }
  });
}

async function bootstrapDetail() {
  initMobileNav();
  initPathDetailProgress();
  initDetailCopy();
  await initEcosystem();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrapDetail);
} else {
  bootstrapDetail();
}

initGa4Consent();
