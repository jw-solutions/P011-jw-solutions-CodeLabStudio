import { el, clearNode, safeUrl, formatDateLocalized } from './dom-safe.js';
import { lang, loadContentTranslations, t } from './i18n.js';
import { setDisclosureOpen } from './disclosure.js';

function localizeTip(tip, contentTr) {
  const tr = contentTr?.tips?.[tip.slug];
  if (!tr) return tip;
  return {
    ...tip,
    week: tr.week || tip.week,
    categoryLabel: tr.category || contentTr?.categories?.[tip.category] || tip.category,
    title: tr.title || tip.title,
    excerpt: tr.excerpt || tip.excerpt,
    coverAlt: tr.coverAlt || tip.coverAlt,
    takeaway: tr.takeaway || tip.takeaway,
  };
}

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
  const rawTips = Array.isArray(data?.tips) ? data.tips : [];
  if (rawTips.length === 0) return;

  const categories = Array.isArray(data?.categories)
    ? data.categories
    : [...new Set(rawTips.map((item) => item.category))];

  let activeCategory = 'all';
  let lastTrigger = null;
  let currentSnippet = '';
  let activeModalSlug = null;
  let contentTr = await loadContentTranslations(lang);

  function getCategoryLabel(catKey) {
    return contentTr?.categories?.[catKey] || catKey;
  }

  function getLocalizedTips() {
    return rawTips.map((item) => localizeTip(item, contentTr));
  }

  function populateModal(tip) {
    currentSnippet = tip.codeSnippet || '';
    const catLabel = tip.categoryLabel || getCategoryLabel(tip.category);
    modalTitleEl.textContent = tip.title;
    if (modalMetaEl) {
      clearNode(modalMetaEl);
      modalMetaEl.append(
        el('span', { className: 'cls-cat-badge', textContent: catLabel }),
        el('span', { textContent: `${tip.week} · ${formatDateLocalized(tip.date, lang)}` }),
        el('span', { textContent: t('readTimeMin', { min: tip.readTime || 4 }) })
      );
    }
    if (modalExcerptEl) modalExcerptEl.textContent = tip.excerpt;
    if (modalCodeEl) modalCodeEl.textContent = currentSnippet;
    if (modalTakeawayEl) {
      clearNode(modalTakeawayEl);
      modalTakeawayEl.append(
        el('strong', { textContent: `${t('takeawayLabel')} ` }),
        document.createTextNode(tip.takeaway)
      );
    }
    if (modalFullLink) {
      modalFullLink.setAttribute('href', `tips/${encodeURIComponent(tip.slug)}/`);
      modalFullLink.textContent = t('openDedicatedPage');
    }
  }

  function openTipModal(tip, triggerEl) {
    if (!modalEl || !modalTitleEl) return;
    lastTrigger = triggerEl || document.activeElement;
    activeModalSlug = tip.slug;
    populateModal(tip);
    if (copyFeedbackEl) copyFeedbackEl.textContent = '';

    modalEl.hidden = false;
    modalCloseBtn?.focus();
  }

  function closeTipModal() {
    if (!modalEl || modalEl.hidden) return;
    modalEl.hidden = true;
    activeModalSlug = null;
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
      if (copyFeedbackEl) copyFeedbackEl.textContent = t('copySuccess');
    } catch {
      if (copyFeedbackEl) copyFeedbackEl.textContent = t('copyFallback');
    }
  });

  function createMetaRow(tip) {
    const catLabel = tip.categoryLabel || getCategoryLabel(tip.category);
    return el(
      'div',
      { className: 'cls-meta' },
      el('span', { className: 'cls-cat-badge', textContent: catLabel }),
      el('time', { datetime: tip.date, textContent: `${tip.week} · ${formatDateLocalized(tip.date, lang)}` }),
      el('span', { textContent: t('readTimeMin', { min: tip.readTime || 4 }) })
    );
  }

  function createLeadCard(tip) {
    const mediaBtn = el(
      'button',
      {
        type: 'button',
        className: 'cls-media-btn',
        'aria-label': t('openTipAria', { title: tip.title }),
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
      textContent: t('viewSnippetGuide'),
    });

    const detailLink = el('a', {
      className: 'cls-detail-link',
      href: `tips/${encodeURIComponent(tip.slug)}/`,
      textContent: t('dedicatedPage'),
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
        'aria-label': t('openTipAria', { title: tip.title }),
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
      textContent: t('openTipBtn'),
    });

    const detailLink = el('a', {
      className: 'cls-detail-link',
      href: `tips/${encodeURIComponent(tip.slug)}/`,
      textContent: t('pageShort'),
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

    const options = [
      { key: 'all', label: t('filterAll') },
      ...categories.map((c) => ({ key: c, label: getCategoryLabel(c) })),
    ];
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
        setDisclosureOpen('weekly-tips-panel', true);
        renderFilters();
        renderShowcase();
        filtersEl.querySelector(`[data-category="${opt.key}"]`)?.focus();
      });

      filtersEl.appendChild(btn);
    }
  }

  function renderShowcase() {
    const allTips = getLocalizedTips();
    const filtered =
      activeCategory === 'all'
        ? allTips
        : allTips.filter((item) => item.category === activeCategory);

    if (statusEl) {
      statusEl.textContent =
        activeCategory === 'all'
          ? t('tipsStatusAll', { count: filtered.length })
          : t('tipsStatusCategory', {
              count: filtered.length,
              category: getCategoryLabel(activeCategory),
            });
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
      const catLabel = tip.categoryLabel || getCategoryLabel(tip.category);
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
            el('span', { className: 'cls-cat-badge', textContent: `${tip.week} · ${catLabel}` }),
            el('h4', { className: 'cls-top-title' }, titleBtn)
          )
        )
      );
    });

    if (activeModalSlug && modalEl && !modalEl.hidden) {
      const currentTip = allTips.find((item) => item.slug === activeModalSlug);
      if (currentTip) populateModal(currentTip);
    }
  }

  renderFilters();
  renderShowcase();

  document.addEventListener('cls:lang', async () => {
    contentTr = await loadContentTranslations(lang);
    renderFilters();
    renderShowcase();
  });
}
