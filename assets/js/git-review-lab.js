/**
 * Laboratorio Interactivo de Git, Conflictos de Merge y Code Review (100% cliente).
 * 1) Simulador de Conflictos y Code Review (#git-review-lab): 4 escenarios reales
 *    (Escenario 1 demo gratuita en Plan Básico; Escenarios 2-4 en Plan Pro con vista previa transparente).
 * 2) Generador de Checklist PR / Respuestas de Code Review & Viñeta CV (#review-notes-generator):
 *    Markdown PR/Review + Resumen CV/Entrevista en los 7 idiomas.
 *
 * Política estricta: 0 innerHTML, 0 estilos inline, 0 procesos backend, 0 PII almacenada.
 */

import { el, clearNode } from './dom-safe.js';
import { getAuthState } from './account-pro.js';
import { lang, loadContentTranslations, t } from './i18n.js';

const PR_CHECK_STORAGE_KEY = 'cls_git_pr_checks_v1';

const BASE_SCENARIOS = [
  {
    id: 'merge-conflict-dup',
    tier: 'free',
    tag: 'MERGE',
    title: 'Conflicto en archivo compartido y lógica duplicada en PR',
    symptom: 'Dos ramas modificaron la misma función de validación en utils.js y el merge preliminar dejó ramas duplicadas.',
    metrics: [
      { label: 'Archivos', value: '3 tocados' },
      { label: 'Conflictos', value: '2 bloques' },
      { label: 'Riesgo', value: 'Regresión' },
    ],
    events: [
      { level: 'CONFLICT', ts: 'src/utils.js:42', msg: '<<<<<<< HEAD vs feature/order-validation (duplicate guard block)' },
      { level: 'REVIEW', ts: 'PR #118', msg: 'Reviewer: ambas ramas validan límites; unificar en helper puro' },
      { level: 'HOOK', ts: 'pre-push', msg: 'tests/utils.test.js: 2 fallos por condición repetida' },
    ],
    actions: [
      {
        id: 'act-1',
        outcome: 'optimal',
        label: 'Unificar ambas reglas en un helper puro, eliminar duplicados y correr tests + diff --staged antes del commit',
        feedback: 'Correcto. Resolver el conflicto entendiendo ambas intenciones, eliminar duplicidad y verificar con tests y diff garantiza un merge limpio sin regresiones.',
      },
      {
        id: 'act-2',
        outcome: 'partial',
        label: 'Aceptar solo "ours" (HEAD) para destrabar el merge rápido y abrir un issue después',
        feedback: 'Mitigación parcial. Destraba el merge pero descarta cambios válidos de la otra rama e introduce una regresión silenciosa.',
      },
      {
        id: 'act-3',
        outcome: 'harmful',
        label: 'Hacer commit dejando ambos bloques pegados y desactivar el test que falla',
        feedback: 'Agrava el problema. Deja código muerto/contradictorio en producción y oculta el defecto al silenciar la suite.',
      },
    ],
  },
  {
    id: 'silent-behavior-pr',
    tier: 'pro',
    tag: 'REVIEW',
    title: 'PR extenso con cambio de comportamiento silencioso y falta de validación',
    symptom: 'Un PR de 1,400 líneas mezcla refactor de estilo con un cambio en el parser que acepta entradas vacías sin error.',
    metrics: [
      { label: 'Diff', value: '+920 / -480' },
      { label: 'Cobertura', value: '0 nuevos tests' },
      { label: 'Alcance', value: 'Mezclado' },
    ],
    events: [
      { level: 'REVIEW', ts: 'src/parser.js:88', msg: 'Cambio silencioso: input vacío retorna {} en vez de lanzar ValidationError' },
      { level: 'REVIEW', ts: 'PR #204', msg: 'Mezcla 18 archivos reformateados con 1 cambio crítico de contrato' },
      { level: 'HOOK', ts: 'ci-check', msg: 'Lint OK, pero ningún test cubre strings vacíos ni nulos' },
    ],
    actions: [
      {
        id: 'act-1',
        outcome: 'optimal',
        label: 'Solicitar dividir el PR (formato aparte), restaurar validación estricta y exigir test unitario del caso borde',
        feedback: 'Correcto. Separar formato de lógica reduce ruido en el diff, protege el contrato público y documenta el borde con prueba automatizada.',
      },
      {
        id: 'act-2',
        outcome: 'partial',
        label: 'Aprobar con comentario menor sugiriendo revisar la validación en otro sprint',
        feedback: 'Mitigación parcial. Permite que el cambio silencioso llegue a main y dificulta rastrear fallos posteriores.',
      },
      {
        id: 'act-3',
        outcome: 'harmful',
        label: 'Aprobar el PR completo sin leer el archivo de lógica porque el lint pasó en verde',
        feedback: 'Agrava el riesgo. El lint valida estilo, no contratos de negocio ni seguridad de entrada.',
      },
    ],
  },
  {
    id: 'secret-noise-commit',
    tier: 'pro',
    tag: 'HOOK',
    title: 'Commit accidental de archivo sensible o ruido de formato masivo',
    symptom: 'Antes de hacer push se detectan .env.local en staging y 45 archivos modificados solo por fin de línea CRLF/LF.',
    metrics: [
      { label: 'Staged', value: '46 archivos' },
      { label: 'Exposición', value: '.env.local' },
      { label: 'Ruido', value: 'CRLF/LF' },
    ],
    events: [
      { level: 'HOOK', ts: 'pre-commit', msg: 'BLOCKED: .env.local coincide con patrón de credenciales locales' },
      { level: 'CONFLICT', ts: 'git diff --stat', msg: '45 archivos con 100% líneas alteradas por cambio CRLF -> LF' },
      { level: 'REVIEW', ts: '.gitignore', msg: 'Falta regla explícita .env.* y .gitattributes para fin de línea' },
    ],
    actions: [
      {
        id: 'act-1',
        outcome: 'optimal',
        label: 'Sacar .env.local del staging (git restore --staged), blindar .gitignore/.gitattributes y normalizar solo archivos del cambio',
        feedback: 'Correcto. Retirar el secreto antes de publicar, reforzar .gitignore y configurar .gitattributes evita fugas y mantiene diffs revisables.',
      },
      {
        id: 'act-2',
        outcome: 'partial',
        label: 'Borrar .env.local en un segundo commit sin limpiar el commit anterior',
        feedback: 'Mitigación parcial. El secreto sigue visible en el historial Git del commit previo.',
      },
      {
        id: 'act-3',
        outcome: 'harmful',
        label: 'Usar git commit --no-verify para saltar el hook y subir todo junto',
        feedback: 'Agrava el incidente. Expone credenciales en el historial y satura el PR con ruido ilegible.',
      },
    ],
  },
  {
    id: 'messy-rebase-local',
    tier: 'pro',
    tag: 'HISTORY',
    title: 'Rebase/historial desordenado en rama de trabajo con cambios locales',
    symptom: 'La rama tiene 12 commits "wip/fix" y archivos sin guardar justo antes de sincronizar con main.',
    metrics: [
      { label: 'Commits', value: '12 WIP' },
      { label: 'Working tree', value: 'Dirty' },
      { label: 'Rama', value: 'Desfasada' },
    ],
    events: [
      { level: 'CONFLICT', ts: 'git rebase main', msg: 'error: cannot pull with rebase: You have unstaged changes' },
      { level: 'REVIEW', ts: 'git log --oneline', msg: '12 commits consecutivos: "wip", "fix2", "test", "final"' },
      { level: 'HOOK', ts: 'branch-guard', msg: 'Rama privada sin compartir; apta para limpieza antes de abrir PR' },
    ],
    actions: [
      {
        id: 'act-1',
        outcome: 'optimal',
        label: 'Resguardar con git stash -u, ejecutar rebase interactivo (squash a commits atómicos) y verificar pruebas tras aplicar stash',
        feedback: 'Correcto. Stash protege el trabajo local, el squash produce un historial atómico revisable y las pruebas confirman integridad.',
      },
      {
        id: 'act-2',
        outcome: 'partial',
        label: 'Abrir el PR con los 12 commits WIP y pedirle al revisor que los ignore',
        feedback: 'Mitigación parcial. Dificulta la revisión por commit y ensucia la trazabilidad si se necesita revertir.',
      },
      {
        id: 'act-3',
        outcome: 'harmful',
        label: 'Ejecutar git reset --hard origin/main y forzar push sobre una rama compartida',
        feedback: 'Agrava el incidente. Destruye cambios locales no respaldados y puede sobrescribir trabajo de compañeros.',
      },
    ],
  },
];

function cleanInput(raw, maxLen = 360) {
  return String(raw || '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function loadPrChecks() {
  try {
    const raw = window.localStorage.getItem(PR_CHECK_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return new Set(Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : []);
  } catch {
    return new Set();
  }
}

function savePrChecks(set) {
  try {
    window.localStorage.setItem(PR_CHECK_STORAGE_KEY, JSON.stringify([...set]));
  } catch {
    /* almacenamiento bloqueado */
  }
}

function localizeScenario(base, contentTr) {
  const sTr = contentTr?.gitScenarios?.[base.id];
  if (!sTr) return base;
  return {
    ...base,
    title: sTr.title || base.title,
    symptom: sTr.symptom || base.symptom,
    metrics: base.metrics.map((m, idx) => ({
      label: sTr.metrics?.[idx]?.label || m.label,
      value: sTr.metrics?.[idx]?.value || m.value,
    })),
    actions: base.actions.map((a, idx) => ({
      ...a,
      label: sTr.actions?.[idx]?.label || a.label,
      feedback: sTr.actions?.[idx]?.feedback || a.feedback,
    })),
  };
}

function buildReviewOutputs(fields, isPro) {
  const scope = fields.scope;
  const risks = fields.risks || t('gitGenSampleRisks');
  const review = fields.review;
  const checks = fields.checks || t('gitGenSampleChecks');
  const impact = fields.impact || t('gitGenSampleImpact');

  if (!isPro) {
    const mdPreview = [
      `# [${t('gitGenPreviewTag')}] PR & Code Review`,
      '',
      `## ${t('gitGenDocScope')}`,
      scope,
      '',
      `## ${t('gitGenDocReview')}`,
      review,
      '',
      `> ${t('gitGenPreviewLockedMd')}`,
    ].join('\n');

    const cvPreview = [
      `[${t('gitGenPreviewTag')}]`,
      '',
      `• ${t('gitGenCvLead', { scope })}`,
      '',
      `— ${t('gitGenPreviewLockedCv')}`,
    ].join('\n');

    return { md: mdPreview, cv: cvPreview };
  }

  const mdFull = [
    `## ${t('gitGenDocScope')}`,
    scope,
    '',
    `## ${t('gitGenDocRisks')}`,
    risks,
    '',
    `## ${t('gitGenDocReview')}`,
    `- ${t('gitGenBlockingTag')}: ${review}`,
    `- ${t('gitGenNonBlockingTag')}: ${t('gitGenFormatNote')}`,
    '',
    `## ${t('gitGenDocChecklist')}`,
    `- [x] ${checks}`,
    `- [x] ${t('gitGenNoSecretsItem')}`,
    `- [x] ${t('gitGenAtomicItem')}`,
  ].join('\n');

  const cvFull = [
    `### ${t('gitGenCvHeading')}`,
    `• ${t('gitGenCvBullet1', { scope, impact })}`,
    `• ${t('gitGenCvBullet2', { review, checks })}`,
    '',
    `### ${t('gitGenInterviewHeading')}`,
    `${t('gitGenInterviewContext')}: ${scope}`,
    `${t('gitGenInterviewFinding')}: ${review}`,
    `${t('gitGenInterviewResult')}: ${impact}`,
  ].join('\n');

  return { md: mdFull, cv: cvFull };
}

function initPrChecklist() {
  const listEl = document.getElementById('git-pr-checklist');
  const statusEl = document.getElementById('git-pr-check-status');
  if (!listEl) return null;

  const checks = loadPrChecks();
  const itemKeys = ['gitPrCheck1', 'gitPrCheck2', 'gitPrCheck3', 'gitPrCheck4'];

  function render() {
    clearNode(listEl);
    itemKeys.forEach((key, idx) => {
      const id = `git-pr-check-${idx + 1}`;
      const checked = checks.has(id);
      const input = el('input', {
        type: 'checkbox',
        id,
        className: 'inc-check-input',
        checked,
      });
      input.addEventListener('change', () => {
        if (input.checked) checks.add(id);
        else checks.delete(id);
        savePrChecks(checks);
        if (statusEl) {
          statusEl.textContent = t('gitPrCheckProgress', { done: checks.size, total: itemKeys.length });
        }
      });
      listEl.appendChild(
        el(
          'li',
          { className: 'inc-triage-item' },
          el('label', { className: 'inc-check-label', for: id }, input, el('span', { textContent: t(key) }))
        )
      );
    });
    if (statusEl) {
      statusEl.textContent = t('gitPrCheckProgress', { done: checks.size, total: itemKeys.length });
    }
  }

  render();
  return { render };
}

function initGitSimulator() {
  const tabsEl = document.getElementById('git-sim-tabs');
  const stageEl = document.getElementById('git-sim-stage');
  const statusEl = document.getElementById('git-sim-status');
  if (!tabsEl || !stageEl) return null;

  let activeScenarioId = BASE_SCENARIOS[0].id;
  let activeFilter = 'ALL';
  let selectedActionId = '';
  let contentTr = null;

  async function refreshTranslations() {
    contentTr = await loadContentTranslations(lang);
  }

  function render() {
    const { proActive } = getAuthState();
    const scenarios = BASE_SCENARIOS.map((s) => localizeScenario(s, contentTr));
    const current = scenarios.find((s) => s.id === activeScenarioId) || scenarios[0];

    clearNode(tabsEl);
    scenarios.forEach((sc, index) => {
      const isActive = sc.id === current.id;
      const isFree = sc.tier === 'free';
      const tabBtn = el(
        'button',
        {
          type: 'button',
          className: isActive ? 'inc-scen-tab is-active' : 'inc-scen-tab',
          'aria-pressed': String(isActive),
          'data-git-scen': sc.id,
        },
        el(
          'span',
          { className: 'inc-scen-tab-top' },
          el('span', { className: 'path-code', textContent: `0${index + 1} · ${sc.tag}` }),
          el('span', {
            className: isFree ? 'stage-tier-badge stage-tier-badge--free' : 'stage-tier-badge stage-tier-badge--pro',
            textContent: isFree ? t('incSimDemoBadge') : t('stageTierPro'),
          })
        ),
        el('span', { className: 'inc-scen-tab-title', textContent: sc.title })
      );

      tabBtn.addEventListener('click', () => {
        activeScenarioId = sc.id;
        activeFilter = 'ALL';
        selectedActionId = '';
        render();
        tabsEl.querySelector(`[data-git-scen="${sc.id}"]`)?.focus();
        if (statusEl) {
          statusEl.textContent = t('gitSimSelectedStatus', { title: sc.title });
        }
      });

      tabsEl.appendChild(tabBtn);
    });

    clearNode(stageEl);

    const metricsRow = el('div', { className: 'inc-metrics-row', 'aria-label': t('gitSimMetricsAria') });
    for (const metric of current.metrics) {
      metricsRow.appendChild(
        el(
          'div',
          { className: 'inc-metric-card' },
          el('span', { className: 'inc-metric-label', textContent: metric.label }),
          el('strong', { className: 'inc-metric-val', textContent: metric.value })
        )
      );
    }

    const headerBlock = el(
      'div',
      { className: 'inc-stage-head' },
      el(
        'div',
        {},
        el('span', { className: 'inc-sev-pill', textContent: current.tag }),
        el('h3', { className: 'outcomes-title', textContent: current.title }),
        el('p', { className: 'section-desc', textContent: current.symptom })
      ),
      metricsRow
    );

    const locked = current.tier === 'pro' && !proActive;
    if (locked) {
      const lockBox = el(
        'div',
        { className: 'inc-pro-gate' },
        el('span', { className: 'stage-tier-badge stage-tier-badge--pro', textContent: t('stageTierPro') }),
        el('h4', { className: 'outcomes-title', textContent: t('gitSimLockedTitle') }),
        el('p', { className: 'section-desc', textContent: t('gitSimLockedDesc') }),
        el(
          'ul',
          { className: 'plan-list' },
          el('li', { textContent: t('gitSimUnlockItem1') }),
          el('li', { textContent: t('gitSimUnlockItem2') }),
          el('li', { textContent: t('gitSimUnlockItem3') })
        ),
        el(
          'div',
          { className: 'cert-card-actions' },
          el('a', {
            className: 'btn btn--primary',
            href: '../../index.html#planes',
            textContent: t('incUnlockProBtn'),
          }),
          el('a', {
            className: 'btn btn--secondary',
            href: '../../index.html#certificados',
            textContent: t('incCertLinkBtn'),
          })
        )
      );
      stageEl.append(headerBlock, lockBox);
      return;
    }

    const filterLevels = ['ALL', 'CONFLICT', 'REVIEW', 'HOOK'];
    const filterBar = el('div', {
      className: 'inc-log-filters',
      role: 'group',
      'aria-label': t('gitSimFilterAria'),
    });
    for (const lvl of filterLevels) {
      const btn = el('button', {
        type: 'button',
        className: 'cls-pill',
        'data-git-filter': lvl,
        'aria-pressed': String(activeFilter === lvl),
        textContent: lvl === 'ALL' ? t('filterAll') : lvl,
      });
      btn.addEventListener('click', () => {
        activeFilter = lvl;
        render();
        stageEl.querySelector(`[data-git-filter="${lvl}"]`)?.focus();
      });
      filterBar.appendChild(btn);
    }

    const filteredEvents = activeFilter === 'ALL'
      ? current.events
      : current.events.filter((entry) => entry.level === activeFilter);

    const eventList = el('ul', { className: 'inc-log-stream', 'aria-label': t('gitSimEventsAria') });
    for (const entry of filteredEvents) {
      eventList.appendChild(
        el(
          'li',
          { className: `inc-log-line inc-log-line--${entry.level.toLowerCase()}` },
          el('span', { className: 'inc-log-ts', textContent: entry.ts }),
          el('span', { className: 'inc-log-lvl', textContent: entry.level }),
          el('code', { className: 'inc-log-msg', textContent: entry.msg })
        )
      );
    }

    const actionsWrap = el('div', { className: 'inc-actions-list' });
    for (const action of current.actions) {
      const isChosen = selectedActionId === action.id;
      const btn = el('button', {
        type: 'button',
        className: isChosen ? 'inc-action-btn is-selected' : 'inc-action-btn',
        'data-git-action': action.id,
        'aria-pressed': String(isChosen),
        textContent: action.label,
      });
      btn.addEventListener('click', () => {
        selectedActionId = action.id;
        render();
        stageEl.querySelector(`[data-git-action="${action.id}"]`)?.focus();
        if (statusEl) {
          statusEl.textContent = action.feedback;
        }
      });
      actionsWrap.appendChild(btn);
    }

    const chosenAction = current.actions.find((a) => a.id === selectedActionId);
    const feedbackBox = chosenAction
      ? el(
          'div',
          {
            className: `inc-feedback inc-feedback--${chosenAction.outcome}`,
            role: 'region',
            'aria-live': 'polite',
          },
          el('strong', {
            className: 'inc-feedback-tag',
            textContent:
              chosenAction.outcome === 'optimal'
                ? t('gitOutcomeOptimal')
                : chosenAction.outcome === 'partial'
                  ? t('gitOutcomePartial')
                  : t('gitOutcomeHarmful'),
          }),
          el('p', { textContent: chosenAction.feedback })
        )
      : el('p', { className: 'plan-sub' }, t('gitSimPickHint'));

    stageEl.append(
      headerBlock,
      el(
        'div',
        { className: 'inc-logs-panel' },
        el('div', { className: 'inc-logs-head' }, el('h4', { className: 'outcomes-title', textContent: t('gitSimEventsTitle') }), filterBar),
        eventList
      ),
      el(
        'div',
        { className: 'inc-decisions-panel' },
        el('h4', { className: 'outcomes-title', textContent: t('gitSimActionsTitle') }),
        actionsWrap,
        feedbackBox
      )
    );
  }

  stageEl.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && selectedActionId) {
      selectedActionId = '';
      render();
    }
  });

  return {
    async boot() {
      await refreshTranslations();
      render();
    },
    async onLangChange() {
      await refreshTranslations();
      render();
    },
    onAuthChange() {
      render();
    },
  };
}

function initReviewNotesGenerator() {
  const form = document.getElementById('cls-git-form');
  const mdOutputEl = document.getElementById('cls-git-md-output');
  const cvOutputEl = document.getElementById('cls-git-cv-output');
  const statusEl = document.getElementById('cls-git-status');
  const modeBadge = document.getElementById('cls-git-mode-badge');
  const unlockBtn = document.getElementById('cls-git-unlock');
  const sampleBtn = document.getElementById('cls-git-sample');
  const clearBtn = document.getElementById('cls-git-clear');
  const copyMdBtn = document.getElementById('cls-git-copy-md');
  const copyCvBtn = document.getElementById('cls-git-copy-cv');

  if (!form || !mdOutputEl || !cvOutputEl) return null;

  let lastOutputs = { md: '', cv: '' };
  let lastStatusKey = '';

  function setStatus(key, vars = {}) {
    lastStatusKey = key || '';
    if (statusEl) {
      statusEl.textContent = key ? t(key, vars) : '';
    }
  }

  function readFields() {
    return {
      scope: cleanInput(form.elements.scope?.value, 180),
      risks: cleanInput(form.elements.risks?.value, 260),
      review: cleanInput(form.elements.review?.value, 320),
      checks: cleanInput(form.elements.checks?.value, 260),
      impact: cleanInput(form.elements.impact?.value, 260),
    };
  }

  function syncAccessUI() {
    const { proActive } = getAuthState();
    if (modeBadge) {
      modeBadge.textContent = proActive ? t('incPmModePro') : t('incPmModeFree');
      modeBadge.classList.toggle('cert-badge--ready', proActive);
    }
    if (unlockBtn) {
      unlockBtn.hidden = proActive;
    }
  }

  function setPlaceholders() {
    mdOutputEl.textContent = t('gitGenMdPlaceholder');
    cvOutputEl.textContent = t('gitGenCvPlaceholder');
  }

  function generate() {
    const fields = readFields();
    if (!fields.scope || !fields.review) {
      setStatus('gitGenValidationErr');
      if (!fields.scope) form.elements.scope?.focus();
      else form.elements.review?.focus();
      return;
    }
    const { proActive } = getAuthState();
    lastOutputs = buildReviewOutputs(fields, proActive);
    mdOutputEl.textContent = lastOutputs.md;
    cvOutputEl.textContent = lastOutputs.cv;
    if (proActive) setStatus('gitGenGeneratedPro', { lang: lang.toUpperCase() });
    else setStatus('gitGenGeneratedPreview');
  }

  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    generate();
  });

  sampleBtn?.addEventListener('click', () => {
    if (form.elements.scope) form.elements.scope.value = t('gitGenSampleScope');
    if (form.elements.risks) form.elements.risks.value = t('gitGenSampleRisks');
    if (form.elements.review) form.elements.review.value = t('gitGenSampleReview');
    if (form.elements.checks) form.elements.checks.value = t('gitGenSampleChecks');
    if (form.elements.impact) form.elements.impact.value = t('gitGenSampleImpact');
    generate();
  });

  clearBtn?.addEventListener('click', () => {
    form.reset();
    lastOutputs = { md: '', cv: '' };
    setPlaceholders();
    setStatus('incPmCleared');
  });

  async function copyText(text, okKey) {
    if (!text.trim()) {
      setStatus('incPmEmptyCopy');
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      setStatus(okKey);
    } catch {
      setStatus('copyFallback');
    }
  }

  copyMdBtn?.addEventListener('click', () => copyText(lastOutputs.md, 'gitGenCopyMdOk'));
  copyCvBtn?.addEventListener('click', () => copyText(lastOutputs.cv, 'gitGenCopyCvOk'));

  syncAccessUI();
  setPlaceholders();

  return {
    onAuthChange() {
      syncAccessUI();
      if (lastOutputs.md) generate();
    },
    onLangChange() {
      syncAccessUI();
      if (lastOutputs.md) {
        generate();
      } else {
        setPlaceholders();
        if (lastStatusKey) setStatus(lastStatusKey);
      }
    },
  };
}

export async function initGitReviewLab() {
  const simRoot = document.getElementById('git-review-lab');
  const genRoot = document.getElementById('review-notes-generator');
  if (!simRoot && !genRoot) return;

  const prChecklist = initPrChecklist();
  const sim = initGitSimulator();
  const gen = initReviewNotesGenerator();

  if (sim) await sim.boot();

  document.addEventListener('cls:auth-changed', () => {
    sim?.onAuthChange();
    gen?.onAuthChange();
  });

  document.addEventListener('cls:lang', async () => {
    prChecklist?.render();
    if (sim) await sim.onLangChange();
    gen?.onLangChange();
  });
}
