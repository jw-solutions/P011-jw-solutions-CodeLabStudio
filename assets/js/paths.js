import { el, clearNode, loadStoredSet } from './dom-safe.js';
import { lang, loadContentTranslations, t } from './i18n.js';

const STORAGE_KEY = 'cls_completed_steps_v1';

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
  };
}

export async function initPaths() {
  const gridEl = document.getElementById('paths-grid');
  if (!gridEl) return;

  const manifestUrl = gridEl.getAttribute('data-manifest') || 'data/learning-paths.json';
  const response = await fetch(manifestUrl, { headers: { Accept: 'application/json' } });
  if (!response.ok) return;

  const data = await response.json();
  const rawPaths = Array.isArray(data?.paths) ? data.paths : [];
  if (rawPaths.length === 0) return;

  let completed = loadStoredSet(STORAGE_KEY);
  let contentTr = await loadContentTranslations(lang);

  function renderCards() {
    const paths = rawPaths.map((p) => localizePath(p, contentTr));
    clearNode(gridEl);

    for (const path of paths) {
      const slug = path.slug || path.id;
      const roadmap = Array.isArray(path.roadmap) ? path.roadmap : [];
      const totalSteps = roadmap.length;
      const doneSteps = roadmap.filter((step) => completed.has(step.id)).length;
      const isComplete = totalSteps > 0 && doneSteps === totalSteps;

      const card = el(
        'a',
        {
          className: isComplete ? 'path-card is-complete' : 'path-card',
          href: `rutas/${encodeURIComponent(slug)}/index.html`,
          'data-path-id': path.id,
        },
        el(
          'div',
          { className: 'path-tab-head' },
          el('span', { className: 'path-code', textContent: `${path.code} · ${path.badge}` }),
          el('span', { className: 'path-hours', textContent: t('hoursShort', { hours: path.estimatedHours }) })
        ),
        el('h3', { className: 'path-tab-title', textContent: path.title }),
        el('p', { className: 'path-tab-summary', textContent: path.summary }),
        el(
          'div',
          { className: 'path-card-footer' },
          el('span', {
            className: 'path-card-progress',
            textContent: t('certStatusProgress', { done: doneSteps, total: totalSteps }),
          }),
          el('span', {
            className: 'path-card-cta',
            textContent: t('explorePathCta'),
          })
        )
      );

      gridEl.appendChild(card);
    }
  }

  renderCards();

  document.addEventListener('cls:lang', async () => {
    contentTr = await loadContentTranslations(lang);
    renderCards();
  });

  const syncProgress = () => {
    completed = loadStoredSet(STORAGE_KEY);
    renderCards();
  };

  document.addEventListener('cls:progress-changed', syncProgress);
  document.addEventListener('cls:progress-synced', syncProgress);
  window.addEventListener('storage', (ev) => {
    if (ev.key === STORAGE_KEY) syncProgress();
  });
}
