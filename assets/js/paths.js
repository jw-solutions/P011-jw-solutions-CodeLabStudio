import { el, clearNode } from './dom-safe.js';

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
    // Almacenamiento bloqueado por privacidad del navegador: continuar en memoria
  }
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
  const paths = Array.isArray(data?.paths) ? data.paths : [];
  if (paths.length === 0) return;

  const completed = loadCompletedSteps();
  let activeId = paths[0].id;

  function renderSelector() {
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
          el('span', { className: 'path-hours', textContent: `${path.estimatedHours} h` })
        ),
        el('span', { className: 'path-tab-title', textContent: path.title }),
        el('span', { className: 'path-tab-summary', textContent: path.summary })
      );

      btn.addEventListener('click', () => {
        activeId = path.id;
        renderSelector();
        renderDetail();
        if (statusEl) {
          statusEl.textContent = `Ruta seleccionada: ${path.title} (${path.roadmap.length} etapas).`;
        }
      });

      selectorEl.appendChild(btn);
    }
  }

  function renderDetail() {
    const path = paths.find((p) => p.id === activeId) || paths[0];
    clearNode(detailEl);

    const totalSteps = path.roadmap.length;
    const doneSteps = path.roadmap.filter((s) => completed.has(s.id)).length;
    const pct = totalSteps > 0 ? Math.round((doneSteps / totalSteps) * 100) : 0;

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
          el('span', { className: 'meta-pill', textContent: `${path.estimatedHours} horas estimadas` }),
          el('span', { className: 'meta-pill', textContent: `${totalSteps} etapas` })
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
          el('span', { textContent: 'Progreso local' }),
          el('span', { textContent: `${doneSteps}/${totalSteps} (${pct}%)` })
        ),
        el('progress', {
          className: 'cls-progress',
          value: String(pct),
          max: '100',
          'aria-label': `Progreso en ${path.title}: ${pct}%`,
        })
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

    const rolesList = el('div', { className: 'roles-list', 'aria-label': 'Perfiles objetivo' });
    for (const role of path.targetRoles || []) {
      rolesList.appendChild(el('span', { className: 'meta-pill', textContent: role }));
    }

    const outcomesPanel = el(
      'aside',
      { className: 'outcomes-panel', 'aria-label': 'Lo que aprenderás en esta ruta' },
      el('h4', { className: 'outcomes-title', textContent: 'Lo que aprenderás al finalizar' }),
      outcomesList,
      rolesList,
      el('a', {
        className: 'btn btn--secondary',
        href: `rutas/${encodeURIComponent(path.id)}/`,
        textContent: 'Abrir página completa de la ruta →',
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
        'aria-pressed': String(isDone),
        textContent: isDone ? '✓ Etapa completada' : 'Marcar etapa como completada',
      });

      toggleBtn.addEventListener('click', () => {
        if (completed.has(stage.id)) {
          completed.delete(stage.id);
        } else {
          completed.add(stage.id);
        }
        saveCompletedSteps(completed);
        renderDetail();
        if (statusEl) {
          statusEl.textContent = completed.has(stage.id)
            ? `Etapa ${stage.step} marcada como completada.`
            : `Etapa ${stage.step} marcada como pendiente.`;
        }
      });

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
              el('span', { className: 'step-duration', textContent: stage.duration })
            ),
            el('p', { className: 'step-deliverable', textContent: `Entregable: ${stage.deliverable}` }),
            topicsWrap,
            toggleBtn
          )
        )
      );
    }

    const roadmapPanel = el(
      'div',
      {},
      el('h4', { className: 'roadmap-title', textContent: 'Mapa de ruta secuencial' }),
      roadmapList
    );

    detailEl.append(
      header,
      el('div', { className: 'path-detail-grid' }, outcomesPanel, roadmapPanel)
    );
  }

  renderSelector();
  renderDetail();
}
