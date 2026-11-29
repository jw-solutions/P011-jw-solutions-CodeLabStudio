import { initPaths } from './paths.js';
import { initWeeklyTips } from './tips.js';
import { initEcosystem } from './ecosystem.js';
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
}

async function bootstrap() {
  initMobileNav();
  await Promise.allSettled([initPaths(), initWeeklyTips(), initEcosystem()]);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}

initGa4Consent();
