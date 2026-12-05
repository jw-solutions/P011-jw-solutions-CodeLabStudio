import { applyI18n, setupLangSelector } from './i18n.js';
import { initPaths } from './paths.js';
import { initWeeklyTips } from './tips.js';
import { initEcosystem } from './ecosystem.js';
import { initAccountAndPro } from './account-pro.js';
import { initCoverLetter } from './cover-letter.js';
import { initDisclosures } from './disclosure.js';
import { initGa4Consent } from './ga4-consent.js';

function initMobileNav() {
  const toggleBtn = document.getElementById('nav-toggle');
  const navEl = document.getElementById('site-nav');
  if (!toggleBtn || !navEl) return;

  toggleBtn.addEventListener('click', () => {
    const isOpen = navEl.classList.toggle('is-open');
    toggleBtn.setAttribute('aria-expanded', String(isOpen));
  });

  navEl.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      navEl.classList.remove('is-open');
      toggleBtn.setAttribute('aria-expanded', 'false');
    });
  });

  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && navEl.classList.contains('is-open')) {
      navEl.classList.remove('is-open');
      toggleBtn.setAttribute('aria-expanded', 'false');
      toggleBtn.focus();
    }
  });
}

async function bootstrap() {
  setupLangSelector();
  applyI18n();
  initMobileNav();
  await Promise.allSettled([initPaths(), initWeeklyTips(), initEcosystem(), initAccountAndPro()]);
  initCoverLetter();
  initDisclosures();
  import('./seasonal-ambient.js').then((m) => m.initSeasonalAmbient()).catch(() => {});
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}

initGa4Consent();
