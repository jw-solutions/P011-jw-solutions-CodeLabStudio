import { el, clearNode, safeUrl } from './dom-safe.js';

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

  clearNode(gridEl);
  for (const site of sites) {
    const isCurrent = Boolean(site.current);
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
          textContent: `${site.name} ↗`,
        };

    const card = el(
      'article',
      { className: isCurrent ? 'network-card network-card--current' : 'network-card' },
      el(
        'div',
        { className: 'network-card-top' },
        el('a', linkAttrs),
        el('span', { className: 'network-tag', textContent: site.tag })
      ),
      el('p', { className: 'network-desc', textContent: site.summary })
    );

    gridEl.appendChild(card);
  }
}
