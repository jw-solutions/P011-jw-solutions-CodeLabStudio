import { el, clearNode } from './dom-safe.js';
import { lang, loadContentTranslations, t } from './i18n.js';

const STORAGE_KEY = 'cls_completed_steps_v1';
const FORMATTER_URL = 'https://formatter.jw-solutions.com/';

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
    // Almacenamiento bloqueado por privacidad del navegador: continuar en memoria
  }
}

function createFormatterCta() {
  return el(
    'a',
    {
      className: 'btn btn--primary btn--formatter',
      href: FORMATTER_URL,
      target: '_blank',
      rel: 'noopener noreferrer',
    },
    el('span', { textContent: t('practiceFormatter') }),
    el('span', { className: 'sr-only', textContent: ` ${t('opensNewTab')}` })
  );
}

function localizePath(path, contentTr) {
  const tr = contentTr?.paths?.[path.id];
  if (!tr) return path;
  return {
    ...path,
    code: tr.code || path.code,
    badge: tr.badge || path.badge,
    level: tr.level || path.level,
    title: tr.title || path.title,
    summary: tr.summary || path.summary,
    targetRoles: Array.isArray(tr.targetRoles) ? tr.targetRoles : path.targetRoles,
    learningOutcomes: Array.isArray(tr.learningOutcomes) ? tr.learningOutcomes : path.learningOutcomes,
    roadmap: (path.roadmap || []).map((stage) => {
      const stageTr = tr.roadmap?.[stage.id];
      if (!stageTr) return stage;
      return {
        ...stage,
        title: stageTr.title || stage.title,
        deliverable: stageTr.deliverable || stage.deliverable,
        topics: Array.isArray(stageTr.topics) ? stageTr.topics : stage.topics,
      };
    }),
  };
}

export async function initPaths() {
  const selectorEl = document.getElementById('paths-selector');
  const detailEl = document.getElementById('path-detail');
  const statusEl = document.getElementById('paths-status');
  if (!selectorEl || !detailEl) return;

  const manifestUrl = selectorEl.getAttribute('data-manifest') || 'data/learning-paths.json';
  const response = await fetch(manifestUrl, { headers: { Accept: 'application/json' } });
  if (!response.ok) return;

  const data = await response.json();
  const rawPaths = Array.isArray(data?.paths) ? data.paths : [];
  if (rawPaths.length === 0) return;

  const completed = loadCompletedSteps();
  const roadmapOpenState = new Map();
  const outcomesOpenState = new Map();
  let activeId = rawPaths[0].id;
  let contentTr = await loadContentTranslations(lang);

  function getLocalizedPaths() {
    return rawPaths.map((p) => localizePath(p, contentTr));
  }

  function renderSelector() {
    const paths = getLocalizedPaths();
    clearNode(selectorEl);
    for (const path of paths) {
      const isSelected = path.id === activeId;
      const btn = el(
        'button',
        {
          type: 'button',
          className: 'path-tab',
          'aria-pressed': String(isSelected),
          'data-path-id': path.id,
        },
        el(
          'div',
          { className: 'path-tab-head' },
          el('span', { className: 'path-code', textContent: `${path.code} · ${path.badge}` }),
          el('span', { className: 'path-hours', textContent: t('hoursShort', { hours: path.estimatedHours }) })
        ),
        el('span', { className: 'path-tab-title', textContent: path.title }),
        el('span', { className: 'path-tab-summary', textContent: path.summary })
      );

      btn.addEventListener('click', () => {
        activeId = path.id;
        renderSelector();
        renderDetail();
        if (statusEl) {
          statusEl.textContent = t('pathsSelectedStatus', {
            title: path.title,
            count: path.roadmap.length,
          });
        }
      });

      selectorEl.appendChild(btn);
    }
  }

  function renderDetail() {
    const paths = getLocalizedPaths();
    const path = paths.find((p) => p.id === activeId) || paths[0];
    clearNode(detailEl);

    const totalSteps = path.roadmap.length;
    const doneSteps = path.roadmap.filter((s) => completed.has(s.id)).length;
    const pct = totalSteps > 0 ? Math.round((doneSteps / totalSteps) * 100) : 0;
    const isRoadmapOpen = roadmapOpenState.has(path.id) ? Boolean(roadmapOpenState.get(path.id)) : false;
    const isOutcomesOpen = outcomesOpenState.has(path.id) ? Boolean(outcomesOpenState.get(path.id)) : false;
    const panelId = `roadmap-panel-${path.id}`;
    const outcomesPanelId = `outcomes-panel-${path.id}`;

    const header = el(
      'div',
      { className: 'path-detail-header' },
      el(
        'div',
        {},
        el(
          'div',
          { className: 'path-detail-meta' },
          el('span', { className: 'meta-pill meta-pill--accent', textContent: path.code }),
          el('span', { className: 'meta-pill', textContent: path.level }),
          el('span', { className: 'meta-pill', textContent: t('hoursEstimated', { hours: path.estimatedHours }) }),
          el('span', { className: 'meta-pill', textContent: t('stagesCount', { count: totalSteps }) })
        ),
        el('h3', { className: 'section-title', textContent: path.title }),
        el('p', { className: 'section-desc', textContent: path.summary })
      ),
      el(
        'div',
        { className: 'path-progress-box' },
        el(
          'div',
          { className: 'progress-label' },
          el('span', { textContent: t('localProgress') }),
          el('span', { textContent: `${doneSteps}/${totalSteps} (${pct}%)` })
        ),
        el('progress', {
          className: 'cls-progress',
          value: String(pct),
          max: '100',
          'aria-label': t('progressAria', { title: path.title, pct }),
        }),
        createFormatterCta()
      )
    );

    const outcomesList = el('ul', { className: 'outcomes-list' });
    for (const item of path.learningOutcomes) {
      outcomesList.appendChild(
        el(
          'li',
          { className: 'outcome-item' },
          el('span', { className: 'outcome-marker', 'aria-hidden': 'true', textContent: '✓' }),
          el('span', { textContent: item })
        )
      );
    }

    const rolesList = el('div', { className: 'roles-list', 'aria-label': t('rolesAria') });
    for (const role of path.targetRoles || []) {
      rolesList.appendChild(el('span', { className: 'meta-pill', textContent: role }));
    }

    const outcomesCollapse = el(
      'div',
      {
        className: isOutcomesOpen ? 'disclosure-panel is-open' : 'disclosure-panel',
        id: outcomesPanelId,
        hidden: !isOutcomesOpen,
      },
      outcomesList,
      rolesList
    );

    const outcomesToggleLabel = el('span', {
      className: 'disclosure-label',
      textContent: isOutcomesOpen ? t('outcomesCollapse') : t('outcomesExpand'),
    });

    const outcomesToggleBtn = el(
      'button',
      {
        type: 'button',
        className: isOutcomesOpen ? 'disclosure-toggle is-open' : 'disclosure-toggle',
        'aria-expanded': String(isOutcomesOpen),
        'aria-controls': outcomesPanelId,
      },
      outcomesToggleLabel,
      el('span', { className: 'disclosure-chevron', 'aria-hidden': 'true', textContent: '▾' })
    );

    outcomesToggleBtn.addEventListener('click', () => {
      const nextOpen = !(outcomesOpenState.has(path.id) ? Boolean(outcomesOpenState.get(path.id)) : false);
      outcomesOpenState.set(path.id, nextOpen);
      outcomesToggleBtn.setAttribute('aria-expanded', String(nextOpen));
      outcomesToggleBtn.classList.toggle('is-open', nextOpen);
      outcomesToggleLabel.textContent = nextOpen ? t('outcomesCollapse') : t('outcomesExpand');
      outcomesCollapse.hidden = !nextOpen;
      outcomesCollapse.classList.toggle('is-open', nextOpen);
    });

    const outcomesPanel = el(
      'aside',
      { className: 'outcomes-panel', 'aria-label': t('outcomesAria') },
      el(
        'div',
        { className: 'outcomes-header-row' },
        el('h4', { className: 'outcomes-title', textContent: t('outcomesTitle') }),
        el('span', { className: 'outcomes-count-pill', textContent: t('outcomesCount', { count: path.learningOutcomes.length }) })
      ),
      outcomesToggleBtn,
      outcomesCollapse,
      el('a', {
        className: 'btn btn--secondary',
        href: `rutas/${encodeURIComponent(path.id)}/`,
        textContent: t('openFullPath'),
      })
    );

    const roadmapList = el('ol', { className: 'roadmap-list' });
    for (const stage of path.roadmap) {
      const isDone = completed.has(stage.id);
      const topicsWrap = el('div', { className: 'step-topics' });
      for (const topic of stage.topics || []) {
        topicsWrap.appendChild(el('span', { className: 'topic-chip', textContent: topic }));
      }

      const toggleBtn = el('button', {
        type: 'button',
        className: 'step-toggle',
        'data-step-btn': stage.id,
        'aria-pressed': String(isDone),
        textContent: isDone ? t('stepDone') : t('stepMarkDone'),
      });

      toggleBtn.addEventListener('click', () => {
        if (completed.has(stage.id)) {
          completed.delete(stage.id);
        } else {
          completed.add(stage.id);
        }
        saveCompletedSteps(completed);
        document.dispatchEvent(new CustomEvent('cls:progress-changed', { detail: { completed: [...completed] } }));
        renderDetail();
        detailEl.querySelector(`[data-step-btn="${stage.id}"]`)?.focus();
        if (statusEl) {
          statusEl.textContent = completed.has(stage.id)
            ? t('stepMarkedDone', { step: stage.step })
            : t('stepMarkedPending', { step: stage.step });
        }
      });

      const tierBadge = stage.tier
        ? el('span', {
            className: stage.tier === 'pro' ? 'stage-tier-badge stage-tier-badge--pro' : 'stage-tier-badge stage-tier-badge--free',
            textContent: stage.tier === 'pro' ? t('stageTierPro') : t('stageTierFree'),
          })
        : null;

      const proHintLink = stage.tier === 'pro'
        ? el('a', {
            className: 'stage-pro-cta',
            href: '#planes',
            textContent: t('stageUnlockProCta'),
          })
        : null;

      roadmapList.appendChild(
        el(
          'li',
          { className: isDone ? 'roadmap-step is-done' : 'roadmap-step' },
          el('span', { className: 'step-badge', 'aria-hidden': 'true', textContent: stage.step }),
          el(
            'div',
            {},
            el(
              'div',
              { className: 'step-head' },
              el('h5', { className: 'step-title', textContent: stage.title }),
              el('div', { className: 'step-head-meta' }, tierBadge, el('span', { className: 'step-duration', textContent: stage.duration }))
            ),
            el('p', { className: 'step-deliverable', textContent: t('deliverablePrefix', { text: stage.deliverable }) }),
            topicsWrap,
            el('div', { className: 'step-actions-row' }, toggleBtn, proHintLink)
          )
        )
      );
    }

    const collapseWrap = el(
      'div',
      {
        className: isRoadmapOpen ? 'roadmap-collapse' : 'roadmap-collapse is-collapsed',
        id: panelId,
        hidden: !isRoadmapOpen,
      },
      roadmapList
    );

    const toggleLabel = el('span', {
      className: 'roadmap-toggle-label',
      textContent: isRoadmapOpen ? t('roadmapCollapse') : t('roadmapExpand'),
    });

    const roadmapToggleBtn = el(
      'button',
      {
        type: 'button',
        className: 'roadmap-toggle',
        'aria-expanded': String(isRoadmapOpen),
        'aria-controls': panelId,
      },
      toggleLabel,
      el('span', { className: 'roadmap-chevron', 'aria-hidden': 'true', textContent: '▾' })
    );

    roadmapToggleBtn.addEventListener('click', () => {
      const nextOpen = !(roadmapOpenState.has(path.id) ? Boolean(roadmapOpenState.get(path.id)) : false);
      roadmapOpenState.set(path.id, nextOpen);
      roadmapToggleBtn.setAttribute('aria-expanded', String(nextOpen));
      toggleLabel.textContent = nextOpen ? t('roadmapCollapse') : t('roadmapExpand');
      collapseWrap.hidden = !nextOpen;
      collapseWrap.classList.toggle('is-collapsed', !nextOpen);
    });

    const roadmapPanel = el(
      'div',
      { className: 'roadmap-panel' },
      el(
        'div',
        { className: 'roadmap-header' },
        el('h4', { className: 'roadmap-title', textContent: t('roadmapTitle') }),
        roadmapToggleBtn
      ),
      collapseWrap
    );

    const footerActions = el(
      'div',
      { className: 'detail-back-row' },
      el('a', {
        className: 'btn btn--secondary',
        href: `rutas/${encodeURIComponent(path.id)}/`,
        textContent: t('openFullPath'),
      }),
      createFormatterCta()
    );

    detailEl.append(
      header,
      el('div', { className: 'path-detail-grid' }, outcomesPanel, roadmapPanel),
      footerActions
    );
  }

  renderSelector();
  renderDetail();

  document.addEventListener('cls:lang', async () => {
    contentTr = await loadContentTranslations(lang);
    renderSelector();
    renderDetail();
  });

  document.addEventListener('cls:progress-synced', () => {
    completed.clear();
    for (const id of loadCompletedSteps()) completed.add(id);
    renderDetail();
  });
}
