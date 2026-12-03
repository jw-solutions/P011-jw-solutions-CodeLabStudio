import { el, clearNode, safeUrl } from './dom-safe.js';
import { lang, loadContentTranslations, t } from './i18n.js';

export async function initEcosystem() {
  const gridEl = document.getElementById('ecosystem-network-grid');
  if (!gridEl) return;

  const manifestUrl = gridEl.getAttribute('data-manifest') || 'data/ecosystem.json';
  const response = await fetch(manifestUrl, { headers: { Accept: 'application/json' } });
  if (!response.ok) return;

  const data = await response.json();
  const sites = Array.isArray(data?.sites) ? data.sites : [];
  if (sites.length === 0) return;

  const homeHref = safeUrl(gridEl.getAttribute('data-home-href') || '#inicio');

  async function render() {
    const tr = await loadContentTranslations(lang);
    const ecoTr = tr?.ecosystem || {};

    clearNode(gridEl);
    for (const site of sites) {
      const isCurrent = Boolean(site.current);
      const local = ecoTr[site.id] || {};
      const tagText = local.tag || site.tag;
      const summaryText = local.summary || site.summary;

      const linkAttrs = isCurrent
        ? {
            href: homeHref,
            className: 'network-site-name',
            'aria-current': 'page',
            textContent: site.name,
          }
        : {
            href: safeUrl(site.url),
            className: 'network-site-name',
            target: '_blank',
            rel: 'noopener noreferrer',
          };

      const linkNode = isCurrent
        ? el('a', linkAttrs)
        : el(
            'a',
            linkAttrs,
            `${site.name} ↗`,
            el('span', { className: 'sr-only', textContent: ` ${t('opensNewTab')}` })
          );

      const card = el(
        'article',
        { className: isCurrent ? 'network-card network-card--current' : 'network-card' },
        el(
          'div',
          { className: 'network-card-top' },
          linkNode,
          el('span', { className: 'network-tag', textContent: tagText })
        ),
        el('p', { className: 'network-desc', textContent: summaryText })
      );

      gridEl.appendChild(card);
    }
  }

  await render();
  document.addEventListener('cls:lang', () => {
    render().catch(() => {});
  });
}
