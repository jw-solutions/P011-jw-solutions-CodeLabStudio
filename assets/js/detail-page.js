import { initEcosystem } from './ecosystem.js';
import { initAccountAndPro } from './account-pro.js';
import { initCoverLetter } from './cover-letter.js';
import { initIncidentLab } from './incident-lab.js';
import { initGitReviewLab } from './git-review-lab.js';
import { initCiAutomationLab } from './ci-automation-lab.js';
import { initFoundationLab } from './foundation-lab.js';
import { initDisclosures } from './disclosure.js';
import { initGa4Consent } from './ga4-consent.js';
import { formatDateLocalized } from './dom-safe.js';
import { applyI18n, getContentRoot, lang, loadContentTranslations, setupLangSelector, t } from './i18n.js';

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

function initRoadmapAccordion() {
  const toggleBtn = document.getElementById('roadmap-toggle-btn');
  const panel = document.getElementById('roadmap-panel-content');
  if (!toggleBtn || !panel) return null;

  const labelEl = toggleBtn.querySelector('.roadmap-toggle-label');

  function syncLabel() {
    const isOpen = toggleBtn.getAttribute('aria-expanded') !== 'false';
    if (labelEl) {
      labelEl.textContent = isOpen ? t('roadmapCollapse') : t('roadmapExpand');
    }
  }

  toggleBtn.addEventListener('click', () => {
    const isOpen = toggleBtn.getAttribute('aria-expanded') !== 'false';
    const nextOpen = !isOpen;
    toggleBtn.setAttribute('aria-expanded', String(nextOpen));
    panel.hidden = !nextOpen;
    panel.classList.toggle('is-collapsed', !nextOpen);
    syncLabel();
  });

  syncLabel();
  return { syncLabel };
}

function initPathDetailProgress() {
  const buttons = [...document.querySelectorAll('[data-step-toggle]')];
  if (buttons.length === 0) return null;

  const progressText = document.getElementById('detail-progress-text');
  const progressBar = document.getElementById('detail-progress-bar');
  const statusEl = document.getElementById('detail-status');
  const titleEl = document.getElementById('detail-title');
  const completed = loadCompletedSteps();

  function syncUI() {
    let doneCount = 0;
    for (const btn of buttons) {
      const stepId = btn.getAttribute('data-step-toggle') || '';
      const isDone = completed.has(stepId);
      if (isDone) doneCount += 1;
      btn.setAttribute('aria-pressed', String(isDone));
      btn.textContent = isDone ? t('stepDone') : t('stepMarkDone');
      const stepRow = btn.closest('.roadmap-step');
      if (stepRow) {
        stepRow.classList.toggle('is-done', isDone);
      }
    }

    const total = buttons.length;
    const pct = total > 0 ? Math.round((doneCount / total) * 100) : 0;
    if (progressText) progressText.textContent = `${doneCount}/${total} (${pct}%)`;
    if (progressBar) {
      progressBar.setAttribute('value', String(pct));
      const pathTitle = titleEl?.textContent || '';
      progressBar.setAttribute('aria-label', t('progressAria', { title: pathTitle, pct }));
    }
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
      document.dispatchEvent(new CustomEvent('cls:progress-changed', { detail: { completed: [...completed] } }));
      syncUI();
      if (statusEl) {
        statusEl.textContent = completed.has(stepId)
          ? t('detailStepMarkedDone')
          : t('detailStepMarkedPending');
      }
    });
  }

  syncUI();
  document.addEventListener('cls:progress-synced', () => {
    completed.clear();
    for (const id of loadCompletedSteps()) completed.add(id);
    syncUI();
  });
  return { syncUI };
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
      if (feedbackEl) feedbackEl.textContent = t('copySuccess');
    } catch {
      if (feedbackEl) feedbackEl.textContent = t('copyFallback');
    }
  });
}

async function hydrateDetailPageContent() {
  const root = getContentRoot();
  const pathBox = document.getElementById('detail-progress-box');
  const tipArticle = document.querySelector('[data-tip-slug]');
  const tr = await loadContentTranslations(lang);

  if (pathBox) {
    const pathId = pathBox.getAttribute('data-path-id');
    if (!pathId) return;
    try {
      const res = await fetch(`${root}data/learning-paths.json`, { headers: { Accept: 'application/json' } });
      if (!res.ok) return;
      const doc = await res.json();
      const basePath = (doc.paths || []).find((p) => p.id === pathId);
      if (!basePath) return;
      const pTr = tr?.paths?.[pathId] || {};

      const code = pTr.code || basePath.code;
      const badge = pTr.badge || basePath.badge;
      const level = pTr.level || basePath.level;
      const title = pTr.title || basePath.title;
      const summary = pTr.summary || basePath.summary;
      const outcomes = pTr.learningOutcomes || basePath.learningOutcomes || [];
      const roles = pTr.targetRoles || basePath.targetRoles || [];

      document.title = `${title} (${code}) | CodeLabStudio`;
      const bcCurrent = document.querySelector('.breadcrumb-list [aria-current="page"]');
      if (bcCurrent) bcCurrent.textContent = code;
      const codeBadge = document.getElementById('detail-path-code');
      if (codeBadge) codeBadge.textContent = `${code} · ${badge}`;
      const levelPill = document.getElementById('detail-path-level');
      if (levelPill) levelPill.textContent = level;
      const hoursPill = document.getElementById('detail-path-hours');
      if (hoursPill) hoursPill.textContent = t('hoursEstimated', { hours: basePath.estimatedHours });
      const stagesPill = document.getElementById('detail-path-stages');
      if (stagesPill) stagesPill.textContent = t('stagesCount', { count: (basePath.roadmap || []).length });
      const titleEl = document.getElementById('detail-title');
      if (titleEl) titleEl.textContent = title;
      const summaryEl = document.getElementById('detail-summary');
      if (summaryEl) summaryEl.textContent = summary;
      const outcomesCountEl = document.getElementById('detail-outcomes-count');
      if (outcomesCountEl) outcomesCountEl.textContent = t('outcomesCount', { count: outcomes.length });

      const outcomeSpans = [...document.querySelectorAll('.outcomes-list .outcome-item span:last-child')];
      outcomeSpans.forEach((node, idx) => {
        if (outcomes[idx]) node.textContent = outcomes[idx];
      });

      const rolePills = [...document.querySelectorAll('.roles-list .meta-pill')];
      rolePills.forEach((node, idx) => {
        if (roles[idx]) node.textContent = roles[idx];
      });

      for (const stage of basePath.roadmap || []) {
        const sTr = pTr.roadmap?.[stage.id] || {};
        const stepEl = document.querySelector(`.roadmap-step[data-step-id="${stage.id}"]`);
        if (!stepEl) continue;
        const stTitle = stepEl.querySelector('.step-title');
        if (stTitle) stTitle.textContent = sTr.title || stage.title;
        const stDeliv = stepEl.querySelector('.step-deliverable');
        if (stDeliv) stDeliv.textContent = t('deliverablePrefix', { text: sTr.deliverable || stage.deliverable });
        const topics = sTr.topics || stage.topics || [];
        const topicNodes = [...stepEl.querySelectorAll('.topic-chip')];
        topicNodes.forEach((node, idx) => {
          if (topics[idx]) node.textContent = topics[idx];
        });
      }

      document.querySelectorAll('.detail-nav-card[data-other-path-id]').forEach((card) => {
        const oid = card.getAttribute('data-other-path-id');
        const otherBase = (doc.paths || []).find((p) => p.id === oid);
        if (!otherBase) return;
        const oTr = tr?.paths?.[oid] || {};
        const codeNode = card.querySelector('.path-code');
        const titleNode = card.querySelector('.detail-nav-title');
        if (codeNode) {
          codeNode.textContent = `${oTr.code || otherBase.code} · ${t('hoursShort', { hours: otherBase.estimatedHours })}`;
        }
        if (titleNode) {
          titleNode.textContent = oTr.title || otherBase.title;
        }
      });
    } catch {
      /* mantener contenido estático */
    }
    return;
  }

  if (tipArticle) {
    const slug = tipArticle.getAttribute('data-tip-slug');
    if (!slug) return;
    try {
      const res = await fetch(`${root}data/weekly-tips.json`, { headers: { Accept: 'application/json' } });
      if (!res.ok) return;
      const doc = await res.json();
      const baseTip = (doc.tips || []).find((item) => item.slug === slug);
      if (!baseTip) return;
      const tTr = tr?.tips?.[slug] || {};

      const week = tTr.week || baseTip.week;
      const category = tTr.category || tr?.categories?.[baseTip.category] || baseTip.category;
      const title = tTr.title || baseTip.title;
      const excerpt = tTr.excerpt || baseTip.excerpt;
      const takeaway = tTr.takeaway || baseTip.takeaway;

      document.title = `${title} | Weekly Tips · CodeLabStudio`;
      const bcCurrent = document.querySelector('.breadcrumb-list [aria-current="page"]');
      if (bcCurrent) bcCurrent.textContent = week;
      const catEl = document.getElementById('detail-tip-category');
      if (catEl) catEl.textContent = category;
      const dateEl = document.getElementById('detail-tip-date');
      if (dateEl) dateEl.textContent = `${week} · ${formatDateLocalized(baseTip.date, lang)}`;
      const readEl = document.getElementById('detail-tip-readtime');
      if (readEl) readEl.textContent = t('readTimeMin', { min: baseTip.readTime || 4 });
      const titleEl = document.getElementById('tip-page-title');
      if (titleEl) titleEl.textContent = title;
      const excerptEl = document.getElementById('detail-tip-excerpt');
      if (excerptEl) excerptEl.textContent = excerpt;
      const takeawayText = document.getElementById('detail-tip-takeaway-text');
      if (takeawayText) takeawayText.textContent = takeaway;

      document.querySelectorAll('.detail-nav-card[data-nav-tip-slug]').forEach((card) => {
        const navSlug = card.getAttribute('data-nav-tip-slug');
        const dir = card.getAttribute('data-nav-dir');
        const navBase = (doc.tips || []).find((item) => item.slug === navSlug);
        if (!navBase) return;
        const nTr = tr?.tips?.[navSlug] || {};
        const codeNode = card.querySelector('.path-code');
        const titleNode = card.querySelector('.detail-nav-title');
        const navWeek = nTr.week || navBase.week;
        if (codeNode) {
          codeNode.textContent =
            dir === 'prev'
              ? `${t('prevLabel')} · ${navWeek}`
              : `${navWeek} · ${t('nextLabel')}`;
        }
        if (titleNode) {
          titleNode.textContent = nTr.title || navBase.title;
        }
      });
    } catch {
      /* mantener contenido estático */
    }
  }
}

async function bootstrapDetail() {
  setupLangSelector();
  applyI18n();
  initMobileNav();
  const accordion = initRoadmapAccordion();
  const progress = initPathDetailProgress();
  initDetailCopy();
  await Promise.allSettled([initEcosystem(), hydrateDetailPageContent(), initAccountAndPro()]);
  initCoverLetter();
  await initIncidentLab();
  await initGitReviewLab();
  await initCiAutomationLab();
  await initFoundationLab();
  initDisclosures();
  progress?.syncUI();
  accordion?.syncLabel();
  import('./seasonal-ambient.js').then((m) => m.initSeasonalAmbient()).catch(() => {});

  document.addEventListener('cls:lang', async () => {
    await hydrateDetailPageContent();
    progress?.syncUI();
    accordion?.syncLabel();
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrapDetail);
} else {
  bootstrapDetail();
}

initGa4Consent();
