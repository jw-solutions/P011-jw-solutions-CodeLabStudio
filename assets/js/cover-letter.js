/**
 * Generador de Carta de Presentación Adaptable al Perfil Personal (100% en cliente).
 * - Cero procesos backend, cero almacenamiento de PII en servidor/repositorio.
 * - Cero innerHTML, cero estilos inline, accesible WCAG 2.2 AA en los 7 idiomas.
 * - Plan Básico ($0): vista previa estructurada acotada + acceso claro a Trial/Pro.
 * - Plan Pro / Trial activo: generación completa adaptada al tono y al idioma activo.
 */

import { getAuthState } from './account-pro.js';
import { lang, t } from './i18n.js';

function cleanInput(raw, maxLen = 280) {
  return String(raw || '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function buildLetterText(fields, isPro) {
  const name = fields.fullName || t('coverPlaceholderName');
  const role = fields.targetRole || t('coverPlaceholderRole');
  const stack = fields.techStack || t('coverPlaceholderStack');
  const projects = fields.githubProjects || t('coverPlaceholderProjects');
  const company = fields.targetCompany || t('coverPlaceholderCompany');
  const toneKey = fields.tone === 'executive'
    ? 'coverToneIntroExecutive'
    : fields.tone === 'entry'
      ? 'coverToneIntroEntry'
      : 'coverToneIntroTechnical';

  const greeting = t('coverTplGreeting', { company });
  const opening = t(toneKey, { role, company, stack });
  const body = t('coverTplBody', { projects, stack });
  const closing = t('coverTplClosing', { role, company });
  const signoff = t('coverTplSignoff', { name });

  if (!isPro) {
    return [
      `[${t('coverPreviewTag')}]`,
      '',
      greeting,
      '',
      opening,
      '',
      `— ${t('coverPreviewLockedBody')}`,
      `— ${t('coverPreviewStructureHint')}`,
      '',
      signoff,
    ].join('\n');
  }

  return [greeting, '', opening, '', body, '', closing, '', signoff].join('\n');
}

export function initCoverLetter() {
  const form = document.getElementById('cls-cover-form');
  const outputEl = document.getElementById('cls-cover-output');
  const statusEl = document.getElementById('cls-cover-status');
  const copyBtn = document.getElementById('cls-cover-copy');
  const clearBtn = document.getElementById('cls-cover-clear');
  const modeBadge = document.getElementById('cls-cover-mode-badge');
  const unlockBtn = document.getElementById('cls-cover-unlock');

  if (!form || !outputEl) return;

  let lastGenerated = '';
  let lastStatusKey = '';

  function setStatus(key, vars = {}) {
    lastStatusKey = key || '';
    if (statusEl) {
      statusEl.textContent = key ? t(key, vars) : '';
    }
  }

  function readFields() {
    return {
      fullName: cleanInput(form.elements.fullName?.value, 120),
      targetRole: cleanInput(form.elements.targetRole?.value, 120),
      techStack: cleanInput(form.elements.techStack?.value, 220),
      githubProjects: cleanInput(form.elements.githubProjects?.value, 320),
      targetCompany: cleanInput(form.elements.targetCompany?.value, 120),
      tone: String(form.elements.tone?.value || 'technical'),
    };
  }

  function syncAccessUI() {
    const { proActive } = getAuthState();
    if (modeBadge) {
      modeBadge.textContent = proActive ? t('coverModePro') : t('coverModeFree');
      modeBadge.classList.toggle('cert-badge--ready', proActive);
    }
    if (unlockBtn) {
      unlockBtn.hidden = proActive;
    }
  }

  function generate() {
    const { proActive } = getAuthState();
    const fields = readFields();
    lastGenerated = buildLetterText(fields, proActive);
    outputEl.textContent = lastGenerated;
    if (proActive) setStatus('coverGeneratedPro', { lang: lang.toUpperCase() });
    else setStatus('coverGeneratedPreview');
  }

  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    generate();
  });

  copyBtn?.addEventListener('click', async () => {
    if (!lastGenerated.trim()) {
      setStatus('coverEmptyCopy');
      return;
    }
    try {
      await navigator.clipboard.writeText(lastGenerated);
      setStatus('coverCopyOk');
    } catch {
      setStatus('copyFallback');
    }
  });

  clearBtn?.addEventListener('click', () => {
    form.reset();
    lastGenerated = '';
    outputEl.textContent = t('coverOutputPlaceholder');
    setStatus('coverCleared');
  });

  syncAccessUI();
  outputEl.textContent = t('coverOutputPlaceholder');

  document.addEventListener('cls:auth-changed', () => {
    syncAccessUI();
    if (lastGenerated) generate();
  });

  document.addEventListener('cls:lang', () => {
    syncAccessUI();
    if (lastGenerated) {
      generate();
    } else {
      outputEl.textContent = t('coverOutputPlaceholder');
      if (lastStatusKey) setStatus(lastStatusKey);
    }
  });
}
