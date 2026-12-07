import { el, clearNode, safeUrl } from './dom-safe.js';
import { lang, loadContentTranslations, t } from './i18n.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

const ICON_SHAPES = {
  hub: [
    ['polygon', { points: '12 2 22 8.5 22 15.5 12 22 2 15.5 2 8.5 12 2' }],
    ['line', { x1: '12', y1: '22', x2: '12', y2: '15.5' }],
    ['polyline', { points: '22 8.5 12 15.5 2 8.5' }],
  ],
  academy: [
    ['rect', { x: '3', y: '4', width: '18', height: '14', rx: '2' }],
    ['polyline', { points: '9 9 6 11 9 13' }],
    ['polyline', { points: '15 9 18 11 15 13' }],
    ['line', { x1: '8', y1: '21', x2: '16', y2: '21' }],
  ],
  formatter: [
    ['rect', { x: '2', y: '2', width: '20', height: '20', rx: '5', 'stroke-width': '1.6' }],
    ['path', { d: 'M8 7C6.6 7 6.3 7.8 6.3 9v1.5c0 .9-.6 1.3-1.3 1.5.7.2 1.3.6 1.3 1.5V15c0 1.2.3 2 1.7 2', 'stroke-width': '1.6' }],
    ['path', { d: 'M16 7c1.4 0 1.7.8 1.7 2v1.5c0 .9.6 1.3 1.3 1.5-.7.2-1.3.6-1.3 1.5V15c0 1.2-.3 2-1.7 2', 'stroke-width': '1.6' }],
    ['text', { x: '12', y: '12.4', 'text-anchor': 'middle', 'dominant-baseline': 'central', fill: 'currentColor', stroke: 'none', 'font-size': '6.4', 'font-weight': '800', textContent: 'CF' }],
  ],
  calculator: [
    ['rect', { x: '3', y: '3', width: '18', height: '18', rx: '4' }],
    ['path', { d: 'M11.5 6.8v10.4M14 9.6a3 3 0 1 0 0 4.8', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }],
    ['circle', { cx: '16.8', cy: '12', r: '1.1', fill: 'currentColor', stroke: 'none' }],
  ],
};

function createEcoIcon(iconKey) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', 'eco-logo');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('aria-hidden', 'true');

  const shapes = ICON_SHAPES[iconKey] || ICON_SHAPES.hub;
  for (const [tag, attrs] of shapes) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'textContent') {
        node.textContent = v;
      } else {
        node.setAttribute(k, v);
      }
    }
    svg.appendChild(node);
  }
  return svg;
}

export async function initEcosystem() {
  const stripEl = document.getElementById('ecosystem-strip');
  if (!stripEl) return;

  const manifestUrl = stripEl.getAttribute('data-manifest') || 'data/ecosystem.json';
  const response = await fetch(manifestUrl, { headers: { Accept: 'application/json' } });
  if (!response.ok) return;

  const data = await response.json();
  const sites = Array.isArray(data?.sites) ? data.sites : [];
  if (sites.length === 0) return;

  const homeHref = safeUrl(stripEl.getAttribute('data-home-href') || '#inicio');

  async function render() {
    const tr = await loadContentTranslations(lang);
    const ecoTr = tr?.ecosystem || {};

    clearNode(stripEl);
    for (const site of sites) {
      const isCurrent = Boolean(site.current);
      const local = ecoTr[site.id] || {};
      const tagText = local.tag || site.tag;
      const summaryText = local.summary || site.summary;
      const tooltipId = `eco-tip-${site.id}`;

      const linkAttrs = isCurrent
        ? {
            className: 'eco-link',
            href: homeHref,
            'aria-current': 'page',
            'aria-describedby': tooltipId,
          }
        : {
            className: 'eco-link',
            href: safeUrl(site.url),
            target: '_blank',
            rel: 'noopener noreferrer',
            'aria-describedby': tooltipId,
          };

      const leftGroup = el(
        'span',
        { className: 'eco-left' },
        createEcoIcon(site.icon || 'hub'),
        el('span', { className: 'eco-name', textContent: site.name })
      );

      const linkChildren = [
        leftGroup,
        el('span', { className: 'eco-tag', textContent: tagText }),
      ];

      if (!isCurrent) {
        linkChildren.push(
          el('span', { className: 'sr-only', textContent: ` ${t('opensNewTab')}` })
        );
      }

      const item = el(
        'div',
        { className: isCurrent ? 'eco-item is-current' : 'eco-item' },
        el('a', linkAttrs, ...linkChildren),
        el('div', {
          className: 'eco-tooltip',
          id: tooltipId,
          role: 'tooltip',
          textContent: summaryText,
        })
      );

      stripEl.appendChild(item);
    }
  }

  await render();
  document.addEventListener('cls:lang', () => {
    render().catch(() => {});
  });
}
