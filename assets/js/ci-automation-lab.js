/**
 * Laboratorio Interactivo de Scripts y GitHub Actions CI (100% cliente).
 * 1) Simulador de Pipelines CI y Automatización (#ci-automation-lab): 4 escenarios reales
 *    (Escenario 1 demo gratuita en Plan Básico; Escenarios 2-4 en Plan Pro con vista previa transparente).
 * 2) Generador de Borrador YAML / Checklist CI & Viñeta CV (#ci-workflow-generator):
 *    Borrador YAML/Checklist + Resumen CV/Entrevista en los 7 idiomas.
 *
 * Política estricta: 0 innerHTML, 0 estilos inline, 0 procesos backend, 0 PII almacenada.
 */

import { el, clearNode } from './dom-safe.js';
import { getAuthState } from './account-pro.js';
import { lang, loadContentTranslations, t } from './i18n.js';

const CI_CHECK_STORAGE_KEY = 'cls_ci_checks_v1';

const BASE_SCENARIOS = [
  {
    id: 'fragile-pr-step',
    tier: 'free',
    tag: 'CI PR',
    title: 'Pipeline CI de PR roto por paso frágil o falta de validación previa',
    symptom: 'El job de pull_request falla de forma intermitente porque instala paquetes sin lockfile y no valida sintaxis antes de compilar.',
    metrics: [
      { label: 'Éxito PR', value: '62%' },
      { label: 'Duración', value: '4m 15s' },
      { label: 'Causa', value: 'Paso frágil' },
    ],
    events: [
      { level: 'STEP', ts: 'ci.yml:18', msg: 'run: npm install (sin lockfile fijado; resuelve versión minor rota)' },
      { level: 'STEP', ts: 'ci.yml:24', msg: 'exit code 1: error de sintaxis detectado recién al final del build' },
      { level: 'SECURITY', ts: 'ci.yml:06', msg: 'permissions no restringidos a contents: read' },
    ],
    actions: [
      {
        id: 'act-1',
        outcome: 'optimal',
        label: 'Fijar lockfile (npm ci / requirements congelados), correr lint/sintaxis al inicio y declarar permissions: contents: read',
        feedback: 'Correcto. Un paso determinista con lockfile y chequeo rápido al inicio falla en segundos con causa clara y mínimo privilegio.',
      },
      {
        id: 'act-2',
        outcome: 'partial',
        label: 'Añadir continue-on-error: true al paso de pruebas para que el PR pase en verde',
        feedback: 'Mitigación parcial. Oculta errores reales y permite fusionar código roto a la rama principal.',
      },
      {
        id: 'act-3',
        outcome: 'harmful',
        label: 'Desactivar el workflow de CI en pull_request y correr pruebas solo antes del release mensual',
        feedback: 'Agrava el problema. Acumula defectos durante semanas y encarece cualquier corrección.',
      },
    ],
  },
  {
    id: 'excessive-minutes-cache',
    tier: 'pro',
    tag: 'COSTOS',
    title: 'Consumo excesivo de minutos/tiempo por falta de caché o concurrencia',
    symptom: 'Cada push rápido dispara 4 corridas paralelas de 12 min descargando dependencias desde cero sin cancelar ejecuciones viejas.',
    metrics: [
      { label: 'Min/PR', value: '48 min' },
      { label: 'Caché', value: 'MISS 100%' },
      { label: 'Timeout', value: 'Sin límite' },
    ],
    events: [
      { level: 'CACHE', ts: 'setup-node', msg: 'cache disabled: downloading 180 MB dependencies on every commit' },
      { level: 'STEP', ts: 'concurrency', msg: '4 runs active on same PR branch; obsolete commits still running' },
      { level: 'STEP', ts: 'job-test', msg: 'no timeout-minutes configured; hung process waited 360 min' },
    ],
    actions: [
      {
        id: 'act-1',
        outcome: 'optimal',
        label: 'Activar concurrency con cancel-in-progress: true, caché por hash de lockfile y timeout-minutes: 10',
        feedback: 'Correcto. Cancelar corridas obsoletas, reutilizar caché por lockfile y acotar timeouts reduce drásticamente tiempo y minutos consumidos.',
      },
      {
        id: 'act-2',
        outcome: 'partial',
        label: 'Aumentar el tamaño del runner pagando más sin añadir caché ni concurrency',
        feedback: 'Mitigación parcial. Acelera ligeramente cada corrida pero mantiene el desperdicio por descargas repetidas y jobs duplicados.',
      },
      {
        id: 'act-3',
        outcome: 'harmful',
        label: 'Eliminar la suite de pruebas del CI para ahorrar minutos',
        feedback: 'Agrava el riesgo. Ahorra minutos de CI a costa de incidentes directos en producción.',
      },
    ],
  },
  {
    id: 'secret-log-leak',
    tier: 'pro',
    tag: 'SEGURIDAD',
    title: 'Exposición accidental de variable/secreto en log o script de automatización',
    symptom: 'Un script de diagnóstico imprime env completo en stdout y pasa un token por argumento de CLI visible en logs del workflow.',
    metrics: [
      { label: 'Riesgo', value: 'Crítico' },
      { label: 'Vector', value: 'stdout / env' },
      { label: 'Token', value: 'Expuesto' },
    ],
    events: [
      { level: 'SECURITY', ts: 'scripts/check.sh:12', msg: 'set -x + echo "$API_TOKEN" expuso credencial en log de CI' },
      { level: 'SECURITY', ts: 'ci.yml:31', msg: 'Secreta inyectada en pull_request_target desde fork no confiable' },
      { level: 'STEP', ts: 'audit', msg: 'Rotación pendiente y falta máscara de secretos en salida' },
    ],
    actions: [
      {
        id: 'act-1',
        outcome: 'optimal',
        label: 'Rotar credencial, eliminar set -x/impresión de env, usar variables de entorno acotadas por paso y evitar secretos en forks',
        feedback: 'Correcto. Rotar el secreto comprometido, limpiar el script y limitar el alcance de secretos en workflows cierra la fuga de raíz.',
      },
      {
        id: 'act-2',
        outcome: 'partial',
        label: 'Borrar únicamente el log de la ejecución fallida sin rotar la credencial',
        feedback: 'Mitigación parcial. Una credencial ya expuesta en logs o caché debe asumirse comprometida y rotarse de inmediato.',
      },
      {
        id: 'act-3',
        outcome: 'harmful',
        label: 'Guardar el token codificado en Base64 dentro del archivo YAML del repositorio',
        feedback: 'Agrava la vulnerabilidad. Base64 no es cifrado y expone la credencial en el historial Git.',
      },
    ],
  },
  {
    id: 'nondeterministic-release',
    tier: 'pro',
    tag: 'RELEASE',
    title: 'Despliegue/verificación estática inconsistente por paso no determinista',
    symptom: 'El paquete generado en CI difiere del build local porque omite regenerar páginas estáticas y no valida enlaces ni CSP.',
    metrics: [
      { label: 'Paridad', value: 'Rotura CSP' },
      { label: 'Enlaces', value: '2 rotos' },
      { label: 'Build', value: 'No reproducible' },
    ],
    events: [
      { level: 'STEP', ts: 'build-static', msg: 'Generador estático ejecutado solo en local; artefacto en CI desactualizado' },
      { level: 'CACHE', ts: 'artifact', msg: 'Reutilizó dist/ de corrida anterior con archivos huérfanos' },
      { level: 'SECURITY', ts: 'qa-gate', msg: 'Falta compuerta automática de integridad (enlaces, CSP y peso estático)' },
    ],
    actions: [
      {
        id: 'act-1',
        outcome: 'optimal',
        label: 'Regenerar desde limpio en CI, ejecutar suite de integridad (enlaces/CSP/peso) y publicar solo el artefacto validado',
        feedback: 'Correcto. Un build limpio y determinista seguido de compuertas automáticas garantiza paridad exacta entre local y producción.',
      },
      {
        id: 'act-2',
        outcome: 'partial',
        label: 'Subir archivos manualmente por FTP cuando el CI muestre diferencias',
        feedback: 'Mitigación parcial. Rompe la trazabilidad y reintroduce errores humanos en cada entrega.',
      },
      {
        id: 'act-3',
        outcome: 'harmful',
        label: 'Publicar el build aunque fallen las pruebas de enlaces y CSP para cumplir la fecha',
        feedback: 'Agrava el incidente. Despliega páginas rotas o inseguras directamente a usuarios finales.',
      },
    ],
  },
];

function cleanInput(raw, maxLen = 320) {
  return String(raw || '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function loadCiChecks() {
  try {
    const raw = window.localStorage.getItem(CI_CHECK_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return new Set(Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : []);
  } catch {
    return new Set();
  }
}

function saveCiChecks(set) {
  try {
    window.localStorage.setItem(CI_CHECK_STORAGE_KEY, JSON.stringify([...set]));
  } catch {
    /* almacenamiento bloqueado */
  }
}

function localizeScenario(base, contentTr) {
  const sTr = contentTr?.ciScenarios?.[base.id];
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

function buildWorkflowOutputs(fields, isPro) {
  const name = fields.name;
  const trigger = fields.trigger || t('ciGenSampleTrigger');
  const checks = fields.checks;
  const cache = fields.cache || t('ciGenSampleCache');
  const impact = fields.impact || t('ciGenSampleImpact');

  if (!isPro) {
    const yamlPreview = [
      `# [${t('ciGenPreviewTag')}] .github/workflows/ci.yml`,
      `name: ${name}`,
      `on: [${trigger}]`,
      'permissions:',
      '  contents: read',
      'jobs:',
      '  verify:',
      '    runs-on: ubuntu-latest',
      '    steps:',
      '      - uses: actions/checkout@v4',
      `      - name: ${t('ciGenStepChecks')}`,
      `        run: ${checks}`,
      `# ${t('ciGenPreviewLockedYaml')}`,
    ].join('\n');

    const cvPreview = [
      `[${t('ciGenPreviewTag')}]`,
      '',
      `• ${t('ciGenCvLead', { name })}`,
      '',
      `— ${t('ciGenPreviewLockedCv')}`,
    ].join('\n');

    return { yaml: yamlPreview, cv: cvPreview };
  }

  const yamlFull = [
    `# .github/workflows/ci.yml — ${name}`,
    `name: ${name}`,
    `on: [${trigger}]`,
    'permissions:',
    '  contents: read',
    'concurrency:',
    '  group: ci-${{ github.ref }}',
    '  cancel-in-progress: true',
    'jobs:',
    '  verify:',
    '    runs-on: ubuntu-latest',
    '    timeout-minutes: 10',
    '    steps:',
    '      - uses: actions/checkout@v4',
    `      - name: ${t('ciGenStepCache')}`,
    `        run: ${cache}`,
    `      - name: ${t('ciGenStepChecks')}`,
    `        run: ${checks}`,
    '',
    `# ${t('ciGenChecklistHeading')}`,
    `# - [x] ${t('ciGenChecklist1')}`,
    `# - [x] ${t('ciGenChecklist2')}`,
    `# - [x] ${t('ciGenChecklist3')}`,
  ].join('\n');

  const cvFull = [
    `### ${t('ciGenCvHeading')}`,
    `• ${t('ciGenCvBullet1', { name, checks })}`,
    `• ${t('ciGenCvBullet2', { cache, impact })}`,
    '',
    `### ${t('ciGenInterviewHeading')}`,
    `${t('ciGenInterviewGoal')}: ${name} (${trigger})`,
    `${t('ciGenInterviewControls')}: ${checks}`,
    `${t('ciGenInterviewResult')}: ${impact}`,
  ].join('\n');

  return { yaml: yamlFull, cv: cvFull };
}

function initCiChecklist() {
  const listEl = document.getElementById('ci-checklist-list');
  const statusEl = document.getElementById('ci-checklist-status');
  if (!listEl) return null;

  const checks = loadCiChecks();
  const itemKeys = ['ciCheck1', 'ciCheck2', 'ciCheck3', 'ciCheck4'];

  function render() {
    clearNode(listEl);
    itemKeys.forEach((key, idx) => {
      const id = `ci-check-item-${idx + 1}`;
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
        saveCiChecks(checks);
        if (statusEl) {
          statusEl.textContent = t('ciCheckProgress', { done: checks.size, total: itemKeys.length });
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
      statusEl.textContent = t('ciCheckProgress', { done: checks.size, total: itemKeys.length });
    }
  }

  render();
  return { render };
}

function initCiSimulator() {
  const tabsEl = document.getElementById('ci-sim-tabs');
  const stageEl = document.getElementById('ci-sim-stage');
  const statusEl = document.getElementById('ci-sim-status');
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
          'data-ci-scen': sc.id,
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
        tabsEl.querySelector(`[data-ci-scen="${sc.id}"]`)?.focus();
        if (statusEl) {
          statusEl.textContent = t('ciSimSelectedStatus', { title: sc.title });
        }
      });

      tabsEl.appendChild(tabBtn);
    });

    clearNode(stageEl);

    const metricsRow = el('div', { className: 'inc-metrics-row', 'aria-label': t('ciSimMetricsAria') });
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
        el('h4', { className: 'outcomes-title', textContent: t('ciSimLockedTitle') }),
        el('p', { className: 'section-desc', textContent: t('ciSimLockedDesc') }),
        el(
          'ul',
          { className: 'plan-list' },
          el('li', { textContent: t('ciSimUnlockItem1') }),
          el('li', { textContent: t('ciSimUnlockItem2') }),
          el('li', { textContent: t('ciSimUnlockItem3') })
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

    const filterLevels = ['ALL', 'STEP', 'CACHE', 'SECURITY'];
    const filterBar = el('div', {
      className: 'inc-log-filters',
      role: 'group',
      'aria-label': t('ciSimFilterAria'),
    });
    for (const lvl of filterLevels) {
      const btn = el('button', {
        type: 'button',
        className: 'cls-pill',
        'data-ci-filter': lvl,
        'aria-pressed': String(activeFilter === lvl),
        textContent: lvl === 'ALL' ? t('filterAll') : lvl,
      });
      btn.addEventListener('click', () => {
        activeFilter = lvl;
        render();
        stageEl.querySelector(`[data-ci-filter="${lvl}"]`)?.focus();
      });
      filterBar.appendChild(btn);
    }

    const filteredEvents = activeFilter === 'ALL'
      ? current.events
      : current.events.filter((entry) => entry.level === activeFilter);

    const eventList = el('ul', { className: 'inc-log-stream', 'aria-label': t('ciSimEventsAria') });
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
        'data-ci-action': action.id,
        'aria-pressed': String(isChosen),
        textContent: action.label,
      });
      btn.addEventListener('click', () => {
        selectedActionId = action.id;
        render();
        stageEl.querySelector(`[data-ci-action="${action.id}"]`)?.focus();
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
                ? t('ciOutcomeOptimal')
                : chosenAction.outcome === 'partial'
                  ? t('ciOutcomePartial')
                  : t('ciOutcomeHarmful'),
          }),
          el('p', { textContent: chosenAction.feedback })
        )
      : el('p', { className: 'plan-sub' }, t('ciSimPickHint'));

    stageEl.append(
      headerBlock,
      el(
        'div',
        { className: 'inc-logs-panel' },
        el('div', { className: 'inc-logs-head' }, el('h4', { className: 'outcomes-title', textContent: t('ciSimEventsTitle') }), filterBar),
        eventList
      ),
      el(
        'div',
        { className: 'inc-decisions-panel' },
        el('h4', { className: 'outcomes-title', textContent: t('ciSimActionsTitle') }),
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

function initWorkflowGenerator() {
  const form = document.getElementById('cls-ci-form');
  const yamlOutputEl = document.getElementById('cls-ci-yaml-output');
  const cvOutputEl = document.getElementById('cls-ci-cv-output');
  const statusEl = document.getElementById('cls-ci-status');
  const modeBadge = document.getElementById('cls-ci-mode-badge');
  const unlockBtn = document.getElementById('cls-ci-unlock');
  const sampleBtn = document.getElementById('cls-ci-sample');
  const clearBtn = document.getElementById('cls-ci-clear');
  const copyYamlBtn = document.getElementById('cls-ci-copy-yaml');
  const copyCvBtn = document.getElementById('cls-ci-copy-cv');

  if (!form || !yamlOutputEl || !cvOutputEl) return null;

  let lastOutputs = { yaml: '', cv: '' };
  let lastStatusKey = '';

  function setStatus(key, vars = {}) {
    lastStatusKey = key || '';
    if (statusEl) {
      statusEl.textContent = key ? t(key, vars) : '';
    }
  }

  function readFields() {
    return {
      name: cleanInput(form.elements.name?.value, 140),
      trigger: cleanInput(form.elements.trigger?.value, 120),
      checks: cleanInput(form.elements.checks?.value, 280),
      cache: cleanInput(form.elements.cache?.value, 220),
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
    yamlOutputEl.textContent = t('ciGenYamlPlaceholder');
    cvOutputEl.textContent = t('ciGenCvPlaceholder');
  }

  function generate() {
    const fields = readFields();
    if (!fields.name || !fields.checks) {
      setStatus('ciGenValidationErr');
      if (!fields.name) form.elements.name?.focus();
      else form.elements.checks?.focus();
      return;
    }
    const { proActive } = getAuthState();
    lastOutputs = buildWorkflowOutputs(fields, proActive);
    yamlOutputEl.textContent = lastOutputs.yaml;
    cvOutputEl.textContent = lastOutputs.cv;
    if (proActive) setStatus('ciGenGeneratedPro', { lang: lang.toUpperCase() });
    else setStatus('ciGenGeneratedPreview');
  }

  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    generate();
  });

  sampleBtn?.addEventListener('click', () => {
    if (form.elements.name) form.elements.name.value = t('ciGenSampleName');
    if (form.elements.trigger) form.elements.trigger.value = t('ciGenSampleTrigger');
    if (form.elements.checks) form.elements.checks.value = t('ciGenSampleChecks');
    if (form.elements.cache) form.elements.cache.value = t('ciGenSampleCache');
    if (form.elements.impact) form.elements.impact.value = t('ciGenSampleImpact');
    generate();
  });

  clearBtn?.addEventListener('click', () => {
    form.reset();
    lastOutputs = { yaml: '', cv: '' };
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

  copyYamlBtn?.addEventListener('click', () => copyText(lastOutputs.yaml, 'ciGenCopyYamlOk'));
  copyCvBtn?.addEventListener('click', () => copyText(lastOutputs.cv, 'ciGenCopyCvOk'));

  syncAccessUI();
  setPlaceholders();

  return {
    onAuthChange() {
      syncAccessUI();
      if (lastOutputs.yaml) generate();
    },
    onLangChange() {
      syncAccessUI();
      if (lastOutputs.yaml) {
        generate();
      } else {
        setPlaceholders();
        if (lastStatusKey) setStatus(lastStatusKey);
      }
    },
  };
}

export async function initCiAutomationLab() {
  const simRoot = document.getElementById('ci-automation-lab');
  const genRoot = document.getElementById('ci-workflow-generator');
  if (!simRoot && !genRoot) return;

  const ciChecklist = initCiChecklist();
  const sim = initCiSimulator();
  const gen = initWorkflowGenerator();

  if (sim) await sim.boot();

  document.addEventListener('cls:auth-changed', () => {
    sim?.onAuthChange();
    gen?.onAuthChange();
  });

  document.addEventListener('cls:lang', async () => {
    ciChecklist?.render();
    if (sim) await sim.onLangChange();
    gen?.onLangChange();
  });
}
