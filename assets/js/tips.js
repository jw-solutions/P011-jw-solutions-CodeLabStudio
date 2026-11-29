import { el, clearNode, safeUrl, formatDateEs } from './dom-safe.js';

export async function initWeeklyTips() {
  const filtersEl = document.getElementById('tips-filters');
  const statusEl = document.getElementById('tips-status');
  const bentoEl = document.getElementById('weekly-tips-bento');
  const topListEl = document.getElementById('weekly-tips-top-list');
  const modalEl = document.getElementById('tip-modal');
  const modalTitleEl = document.getElementById('tip-modal-title');
  const modalMetaEl = document.getElementById('tip-modal-meta');
  const modalExcerptEl = document.getElementById('tip-modal-excerpt');
  const modalCodeEl = document.getElementById('tip-modal-code');
  const modalTakeawayEl = document.getElementById('tip-modal-takeaway');
  const modalCloseBtn = document.getElementById('tip-modal-close');
  const modalCopyBtn = document.getElementById('tip-modal-copy');
  const modalFullLink = document.getElementById('tip-modal-full-link');
  const copyFeedbackEl = document.getElementById('tip-copy-feedback');

  if (!bentoEl || !topListEl) return;

  const manifestUrl = bentoEl.getAttribute('data-manifest') || 'data/weekly-tips.json';
  const response = await fetch(manifestUrl, { headers: { Accept: 'application/json' } });
  if (!response.ok) return;

  const data = await response.json();
  const allTips = Array.isArray(data?.tips) ? data.tips : [];
  if (allTips.length === 0) return;

  const categories = Array.isArray(data?.categories)
    ? data.categories
    : [...new Set(allTips.map((t) => t.category))];

  let activeCategory = 'all';
  let lastTrigger = null;
  let currentSnippet = '';

  function openTipModal(tip, triggerEl) {
    if (!modalEl || !modalTitleEl) return;
    lastTrigger = triggerEl || document.activeElement;
    currentSnippet = tip.codeSnippet || '';

    modalTitleEl.textContent = tip.title;
    if (modalMetaEl) {
      clearNode(modalMetaEl);
      modalMetaEl.append(
        el('span', { className: 'cls-cat-badge', textContent: tip.category }),
        el('span', { textContent: `${tip.week} · ${formatDateEs(tip.date)}` }),
        el('span', { textContent: `${tip.readTime || 4} min lectura` })
      );
    }
    if (modalExcerptEl) modalExcerptEl.textContent = tip.excerpt;
    if (modalCodeEl) modalCodeEl.textContent = currentSnippet;
    if (modalTakeawayEl) modalTakeawayEl.textContent = `Regla clave: ${tip.takeaway}`;
    if (modalFullLink) modalFullLink.setAttribute('href', `tips/${encodeURIComponent(tip.slug)}/`);
    if (copyFeedbackEl) copyFeedbackEl.textContent = '';

    modalEl.hidden = false;
    modalCloseBtn?.focus();
  }

  function closeTipModal() {
    if (!modalEl || modalEl.hidden) return;
    modalEl.hidden = true;
    if (lastTrigger && typeof lastTrigger.focus === 'function') {
      lastTrigger.focus();
    }
  }

  modalCloseBtn?.addEventListener('click', closeTipModal);
  modalEl?.addEventListener('click', (ev) => {
    if (ev.target === modalEl) closeTipModal();
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && modalEl && !modalEl.hidden) {
      closeTipModal();
    }
  });

  modalCopyBtn?.addEventListener('click', async () => {
    if (!currentSnippet) return;
    try {
      await navigator.clipboard.writeText(currentSnippet);
      if (copyFeedbackEl) copyFeedbackEl.textContent = 'Código copiado al portapapeles.';
    } catch {
      if (copyFeedbackEl) copyFeedbackEl.textContent = 'Selecciona y copia el bloque manualmente.';
    }
  });

  function createMetaRow(tip) {
    return el(
      'div',
      { className: 'cls-meta' },
      el('span', { className: 'cls-cat-badge', textContent: tip.category }),
      el('time', { datetime: tip.date, textContent: `${tip.week} · ${formatDateEs(tip.date)}` }),
      el('span', { textContent: `${tip.readTime || 4} min lectura` })
    );
  }

  function createLeadCard(tip) {
    const mediaBtn = el(
      'button',
      {
        type: 'button',
        className: 'cls-media-btn',
        'aria-label': `Abrir tip completo: ${tip.title}`,
      },
      el('img', {
        className: 'cls-media-img',
        src: safeUrl(tip.cover),
        alt: tip.coverAlt || tip.title,
        width: '1200',
        height: '675',
        loading: 'lazy',
        decoding: 'async',
      })
    );

    const titleBtn = el('button', {
      type: 'button',
      className: 'cls-title-trigger',
      textContent: tip.title,
    });

    const readBtn = el('button', {
      type: 'button',
      className: 'cls-read-btn',
      textContent: 'Ver snippet y guía →',
    });

    const detailLink = el('a', {
      className: 'cls-detail-link',
      href: `tips/${encodeURIComponent(tip.slug)}/`,
      textContent: 'Página dedicada ↗',
    });

    const openHandler = (ev) => openTipModal(tip, ev.currentTarget);
    mediaBtn.addEventListener('click', openHandler);
    titleBtn.addEventListener('click', openHandler);
    readBtn.addEventListener('click', openHandler);

    return el(
      'article',
      { className: 'cls-bento-lead' },
      mediaBtn,
      el(
        'div',
        { className: 'cls-bento-body' },
        createMetaRow(tip),
        el('h3', { className: 'cls-lead-title' }, titleBtn),
        el('p', { className: 'cls-excerpt', textContent: tip.excerpt }),
        el('div', { className: 'cls-card-actions' }, readBtn, detailLink)
      )
    );
  }

  function createSubCard(tip) {
    const mediaBtn = el(
      'button',
      {
        type: 'button',
        className: 'cls-media-btn',
        'aria-label': `Abrir tip completo: ${tip.title}`,
      },
      el('img', {
        className: 'cls-media-img',
        src: safeUrl(tip.cover),
        alt: tip.coverAlt || tip.title,
        width: '1200',
        height: '675',
        loading: 'lazy',
        decoding: 'async',
      })
    );

    const titleBtn = el('button', {
      type: 'button',
      className: 'cls-title-trigger',
      textContent: tip.title,
    });

    const readBtn = el('button', {
      type: 'button',
      className: 'cls-read-btn',
      textContent: 'Abrir tip →',
    });

    const detailLink = el('a', {
      className: 'cls-detail-link',
      href: `tips/${encodeURIComponent(tip.slug)}/`,
      textContent: 'Página ↗',
    });

    const openHandler = (ev) => openTipModal(tip, ev.currentTarget);
    mediaBtn.addEventListener('click', openHandler);
    titleBtn.addEventListener('click', openHandler);
    readBtn.addEventListener('click', openHandler);

    return el(
      'article',
      { className: 'cls-bento-subcard' },
      mediaBtn,
      el(
        'div',
        { className: 'cls-sub-body' },
        createMetaRow(tip),
        el('h3', { className: 'cls-sub-title' }, titleBtn),
        el('div', { className: 'cls-card-actions' }, readBtn, detailLink)
      )
    );
  }

  function renderFilters() {
    if (!filtersEl) return;
    clearNode(filtersEl);

    const options = [{ key: 'all', label: 'Todos' }, ...categories.map((c) => ({ key: c, label: c }))];
    for (const opt of options) {
      const btn = el('button', {
        type: 'button',
        className: 'cls-pill',
        'data-category': opt.key,
        'aria-pressed': String(activeCategory === opt.key),
        textContent: opt.label,
      });

      btn.addEventListener('click', () => {
        activeCategory = opt.key;
        renderFilters();
        renderShowcase();
      });

      filtersEl.appendChild(btn);
    }
  }

  function renderShowcase() {
    const filtered =
      activeCategory === 'all'
        ? allTips
        : allTips.filter((t) => t.category === activeCategory);

    if (statusEl) {
      statusEl.textContent =
        activeCategory === 'all'
          ? `Mostrando ${filtered.length} Weekly Tips activos.`
          : `Mostrando ${filtered.length} tip(s) en la categoría ${activeCategory}.`;
    }

    clearNode(bentoEl);
    if (filtered.length > 0) {
      bentoEl.appendChild(createLeadCard(filtered[0]));
      const subItems = filtered.slice(1, 3);
      if (subItems.length > 0) {
        const stack = el('div', { className: 'cls-bento-stack' });
        for (const item of subItems) {
          stack.appendChild(createSubCard(item));
        }
        bentoEl.appendChild(stack);
      }
    }

    clearNode(topListEl);
    const ranked = filtered.slice(0, Math.min(filtered.length, 5));
    ranked.forEach((tip, index) => {
      const titleBtn = el('button', {
        type: 'button',
        className: 'cls-title-trigger',
        textContent: tip.title,
      });
      titleBtn.addEventListener('click', (ev) => openTipModal(tip, ev.currentTarget));

      topListEl.appendChild(
        el(
          'li',
          { className: 'cls-top-item' },
          el('span', { className: 'cls-top-rank', 'aria-hidden': 'true', textContent: String(index + 1) }),
          el('img', {
            className: 'cls-top-thumb',
            src: safeUrl(tip.cover),
            alt: '',
            width: '1200',
            height: '675',
            loading: 'lazy',
            decoding: 'async',
          }),
          el(
            'div',
            { className: 'cls-top-content' },
            el('span', { className: 'cls-cat-badge', textContent: `${tip.week} · ${tip.category}` }),
            el('h4', { className: 'cls-top-title' }, titleBtn)
          )
        )
      );
    });
  }

  renderFilters();
  renderShowcase();
}
