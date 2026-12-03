/**
 * Laboratorio Interactivo de Incidentes en Producción (100% cliente).
 * 1) Simulador de Crisis en Producción (#incident-simulator): 4 escenarios reales
 *    (Escenario 1 demo gratuita en Plan Básico; Escenarios 2-4 en Plan Pro con vista previa transparente).
 * 2) Generador de Postmortem Técnico y Caso de Estudio para CV/GitHub (#postmortem-generator):
 *    POSTMORTEM.md + resumen CV/LinkedIn y guion de entrevista en los 7 idiomas.
 *
 * Política estricta: 0 innerHTML, 0 estilos inline, 0 procesos backend, 0 PII almacenada.
 */

import { el, clearNode } from './dom-safe.js';
import { getAuthState } from './account-pro.js';
import { lang, loadContentTranslations, t } from './i18n.js';

const TRIAGE_STORAGE_KEY = 'cls_triage_checks_v1';

const BASE_SCENARIOS = [
  {
    id: 'race-checkout',
    tier: 'free',
    severity: 'SEV-1',
    title: 'Checkout bloqueado por Race Condition',
    symptom: 'Usuarios reportan cobros duplicados o carrito congelado tras doble clic en redes móviles lentas.',
    metrics: [
      { label: 'p95', value: '3.8 s' },
      { label: '409/5xx', value: '14.2%' },
      { label: 'Impacto', value: 'Checkout' },
    ],
    logs: [
      { level: 'INFO', ts: '14:02:11.102', msg: 'corr=req-88a1 POST /api/orders/confirm attempt=1' },
      { level: 'WARN', ts: '14:02:11.240', msg: 'corr=req-88a2 POST /api/orders/confirm duplicate-click=true' },
      { level: 'ERROR', ts: '14:02:12.905', msg: 'corr=req-88a1 409 Conflict: state overwritten by slower response' },
      { level: 'ERROR', ts: '14:02:13.011', msg: 'corr=req-88a2 UI locked: pendingOrderRef mismatch' },
    ],
    actions: [
      {
        id: 'act-1',
        outcome: 'optimal',
        label: 'Deshabilitar submit en vuelo + Idempotency-Key + AbortController por solicitud',
        feedback: 'Correcto. Bloquear reenvíos en UI, enviar Idempotency-Key en el servidor y cancelar o descartar respuestas obsoletas elimina la condición de carrera y evita estados inconsistentes.',
      },
      {
        id: 'act-2',
        outcome: 'partial',
        label: 'Agregar setTimeout(1500) antes de reactivar el botón',
        feedback: 'Mitigación parcial. Un temporizador fijo falla cuando la latencia supera 1.5 s y no protege contra peticiones fuera de orden ni reintentos de red.',
      },
      {
        id: 'act-3',
        outcome: 'harmful',
        label: 'Recargar la página completa tras cada clic en confirmar',
        feedback: 'Agrava el incidente. Interrumpe solicitudes activas, empeora la experiencia móvil y puede provocar compras sin confirmación visible.',
      },
    ],
  },
  {
    id: 'memory-leak',
    tier: 'pro',
    severity: 'SEV-2',
    title: 'Fuga de memoria progresiva en vista activa',
    symptom: 'El panel en vivo sube de 90 MB a >1.2 GB en 20 minutos hasta cerrar la pestaña del navegador.',
    metrics: [
      { label: 'JS Heap', value: '1.18 GB' },
      { label: 'Detached DOM', value: '4,820 nodos' },
      { label: 'INP', value: '890 ms' },
    ],
    logs: [
      { level: 'INFO', ts: '09:15:00.010', msg: 'corr=mem-101 view=live-feed mounted listeners=1' },
      { level: 'WARN', ts: '09:22:00.044', msg: 'corr=mem-118 heap=512MB activeTimers=18 detachedNodes=1920' },
      { level: 'ERROR', ts: '09:31:00.112', msg: 'corr=mem-139 heap=1180MB GC pause=640ms frame-drop=severe' },
    ],
    actions: [
      {
        id: 'act-1',
        outcome: 'optimal',
        label: 'Capturar 2 Heap Snapshots, limpiar setInterval/listeners al desmontar y acotar el buffer de filas',
        feedback: 'Correcto. Comparar snapshots identifica referencias retenidas; remover listeners/timers en cleanup y limitar el historial en DOM estabiliza el heap.',
      },
      {
        id: 'act-2',
        outcome: 'partial',
        label: 'Reducir la frecuencia de actualización de 2 s a 10 s',
        feedback: 'Mitigación parcial. Retrasa el colapso pero la fuga sigue creciendo de forma ilimitada mientras la pestaña permanezca abierta.',
      },
      {
        id: 'act-3',
        outcome: 'harmful',
        label: 'Ocultar filas antiguas con display:none sin eliminarlas del DOM',
        feedback: 'Agrava el incidente. Los nodos ocultos siguen en memoria y sus closures retienen objetos, acelerando el agotamiento de RAM.',
      },
    ],
  },
  {
    id: 'auth-cors',
    tier: 'pro',
    severity: 'SEV-1',
    title: 'Fallo intermitente de autenticación / CORS / preflight',
    symptom: 'Clientes en subdominios válidos reciben 403/CORS tras cambios de caché en CDN y sesiones activas se pierden.',
    metrics: [
      { label: '403/CORS', value: '27.5%' },
      { label: 'Preflight', value: 'OPTIONS 403' },
      { label: 'p95', value: '420 ms' },
    ],
    logs: [
      { level: 'INFO', ts: '11:40:02.008', msg: 'corr=auth-512 OPTIONS /api/academy/sync Origin=https://codelab.jw-solutions.com' },
      { level: 'WARN', ts: '11:40:02.019', msg: 'corr=auth-512 CDN HIT missing Vary: Origin header' },
      { level: 'ERROR', ts: '11:40:02.025', msg: 'corr=auth-512 CORS blocked: Access-Control-Allow-Origin mismatch with credentials=include' },
    ],
    actions: [
      {
        id: 'act-1',
        outcome: 'optimal',
        label: 'Configurar whitelist exacta de orígenes + Vary: Origin + permitir OPTIONS con Access-Control-Allow-Credentials',
        feedback: 'Correcto. Con cookies HttpOnly no se permite wildcard (*); responder el origen autorizado junto a Vary: Origin evita contaminación de caché en CDN.',
      },
      {
        id: 'act-2',
        outcome: 'partial',
        label: 'Purgar la caché del CDN manualmente cada vez que falle',
        feedback: 'Mitigación parcial. Alivia el síntoma por minutos hasta que otro origen vuelva a cachear la cabecera incorrecta.',
      },
      {
        id: 'act-3',
        outcome: 'harmful',
        label: 'Cambiar Access-Control-Allow-Origin a "*" con credentials: include',
        feedback: 'Agrava el incidente. Los navegadores bloquean por especificación wildcard "*" cuando se envían credenciales y rompe toda la autenticación.',
      },
    ],
  },
  {
    id: 'retry-storm',
    tier: 'pro',
    severity: 'SEV-1',
    title: 'Saturación de reintentos sin backoff ante latencia/502',
    symptom: 'Un pico breve de 502 en la API dispara miles de reintentos inmediatos desde clientes y satura el servidor.',
    metrics: [
      { label: '502 Rate', value: '61.0%' },
      { label: 'RPS', value: '8.4x pico' },
      { label: 'p99', value: '12.4 s' },
    ],
    logs: [
      { level: 'WARN', ts: '18:05:10.004', msg: 'corr=net-701 GET /api/catalog 502 Bad Gateway latency=5002ms' },
      { level: 'ERROR', ts: '18:05:10.015', msg: 'corr=net-701 retry=1..10 immediate loop without timeout or jitter' },
      { level: 'ERROR', ts: '18:05:11.300', msg: 'corr=net-744 upstream worker pool saturated queue=100%' },
    ],
    actions: [
      {
        id: 'act-1',
        outcome: 'optimal',
        label: 'Limitar a 2-3 reintentos con exponential backoff + jitter, AbortController timeout y fallback estático',
        feedback: 'Correcto. El backoff con jitter desincroniza clientes, el timeout libera conexiones colgadas y el fallback estático mantiene usable la interfaz.',
      },
      {
        id: 'act-2',
        outcome: 'partial',
        label: 'Subir el timeout del cliente a 60 segundos manteniendo reintentos inmediatos',
        feedback: 'Mitigación parcial. Retiene conexiones abiertas más tiempo y no detiene la tormenta de solicitudes sincronizadas.',
      },
      {
        id: 'act-3',
        outcome: 'harmful',
        label: 'Reintentar en bucle infinito cada 200 ms hasta obtener 200 OK',
        feedback: 'Agrava el incidente. Convierte una degradación temporal en un auto-DDoS que impide la recuperación del servicio.',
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

function loadTriageChecks() {
  try {
    const raw = window.localStorage.getItem(TRIAGE_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return new Set(Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : []);
  } catch {
    return new Set();
  }
}

function saveTriageChecks(set) {
  try {
    window.localStorage.setItem(TRIAGE_STORAGE_KEY, JSON.stringify([...set]));
  } catch {
    /* almacenamiento bloqueado */
  }
}

function localizeScenario(base, contentTr) {
  const sTr = contentTr?.incidentScenarios?.[base.id];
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

function buildPostmortemOutputs(fields, isPro) {
  const dateIso = new Date().toISOString().slice(0, 10);
  const sys = fields.system;
  const sym = fields.symptoms || t('incPmSampleSymptoms');
  const diag = fields.diagnosis || t('incPmSampleDiagnosis');
  const root = fields.rootCause;
  const fix = fields.fix || t('incPmSampleFix');
  const prev = fields.prevention || t('incPmSamplePrevention');

  if (!isPro) {
    const mdPreview = [
      `# [${t('incPmPreviewTag')}] POSTMORTEM — ${sys}`,
      '',
      `- **${t('incPmDocDate')}:** ${dateIso}`,
      `- **${t('incPmDocSystem')}:** ${sys}`,
      `- **${t('incPmDocSymptoms')}:** ${sym}`,
      '',
      `## ${t('incPmDocRootCause')}`,
      root,
      '',
      `> ${t('incPmPreviewLockedMd')}`,
    ].join('\n');

    const cvPreview = [
      `[${t('incPmPreviewTag')}]`,
      '',
      `• ${t('incPmCvLead', { system: sys, rootCause: root })}`,
      '',
      `— ${t('incPmPreviewLockedCv')}`,
    ].join('\n');

    return { md: mdPreview, cv: cvPreview };
  }

  const mdFull = [
    `# POSTMORTEM: ${sys}`,
    '',
    `- **${t('incPmDocDate')}:** ${dateIso}`,
    `- **${t('incPmDocSystem')}:** ${sys}`,
    `- **${t('incPmDocStatus')}:** ${t('incPmDocResolved')}`,
    '',
    `## 1. ${t('incPmDocSymptoms')}`,
    sym,
    '',
    `## 2. ${t('incPmDocDiagnosis')}`,
    diag,
    '',
    `## 3. ${t('incPmDocRootCause')}`,
    root,
    '',
    `## 4. ${t('incPmDocFix')}`,
    fix,
    '',
    `## 5. ${t('incPmDocPrevention')}`,
    `- [ ] ${prev}`,
    `- [ ] ${t('incPmDocRunbookItem')}`,
  ].join('\n');

  const cvFull = [
    `### ${t('incPmCvHeading')}`,
    `• ${t('incPmCvBullet1', { system: sys, symptoms: sym })}`,
    `• ${t('incPmCvBullet2', { rootCause: root, fix })}`,
    `• ${t('incPmCvBullet3', { prevention: prev })}`,
    '',
    `### ${t('incPmInterviewHeading')}`,
    `${t('incPmInterviewS')}: ${sys} — ${sym}`,
    `${t('incPmInterviewT')}: ${diag}`,
    `${t('incPmInterviewA')}: ${fix}`,
    `${t('incPmInterviewR')}: ${prev}`,
  ].join('\n');

  return { md: mdFull, cv: cvFull };
}

function initTriageChecklist() {
  const listEl = document.getElementById('inc-triage-list');
  const statusEl = document.getElementById('inc-triage-status');
  if (!listEl) return null;

  const checks = loadTriageChecks();
  const itemKeys = ['incTriage1', 'incTriage2', 'incTriage3', 'incTriage4'];

  function render() {
    clearNode(listEl);
    itemKeys.forEach((key, idx) => {
      const id = `inc-triage-item-${idx + 1}`;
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
        saveTriageChecks(checks);
        if (statusEl) {
          statusEl.textContent = t('incTriageProgress', { done: checks.size, total: itemKeys.length });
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
      statusEl.textContent = t('incTriageProgress', { done: checks.size, total: itemKeys.length });
    }
  }

  render();
  return { render };
}

function initCrisisSimulator() {
  const tabsEl = document.getElementById('inc-sim-tabs');
  const stageEl = document.getElementById('inc-sim-stage');
  const statusEl = document.getElementById('inc-sim-status');
  if (!tabsEl || !stageEl) return null;

  let activeScenarioId = BASE_SCENARIOS[0].id;
  let activeLogFilter = 'ALL';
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
          'data-scen-id': sc.id,
        },
        el(
          'span',
          { className: 'inc-scen-tab-top' },
          el('span', { className: 'path-code', textContent: `0${index + 1} · ${sc.severity}` }),
          el('span', {
            className: isFree ? 'stage-tier-badge stage-tier-badge--free' : 'stage-tier-badge stage-tier-badge--pro',
            textContent: isFree ? t('incSimDemoBadge') : t('stageTierPro'),
          })
        ),
        el('span', { className: 'inc-scen-tab-title', textContent: sc.title })
      );

      tabBtn.addEventListener('click', () => {
        activeScenarioId = sc.id;
        activeLogFilter = 'ALL';
        selectedActionId = '';
        render();
        tabsEl.querySelector(`[data-scen-id="${sc.id}"]`)?.focus();
        if (statusEl) {
          statusEl.textContent = t('incSimSelectedStatus', { title: sc.title });
        }
      });

      tabsEl.appendChild(tabBtn);
    });

    clearNode(stageEl);

    const metricsRow = el('div', { className: 'inc-metrics-row', 'aria-label': t('incSimMetricsAria') });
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
        el('span', { className: 'inc-sev-pill', textContent: current.severity }),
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
        el('h4', { className: 'outcomes-title', textContent: t('incSimLockedTitle') }),
        el('p', { className: 'section-desc', textContent: t('incSimLockedDesc') }),
        el(
          'ul',
          { className: 'plan-list' },
          el('li', { textContent: t('incSimUnlockItem1') }),
          el('li', { textContent: t('incSimUnlockItem2') }),
          el('li', { textContent: t('incSimUnlockItem3') })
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

    const filterLevels = ['ALL', 'ERROR', 'WARN', 'INFO'];
    const filterBar = el('div', {
      className: 'inc-log-filters',
      role: 'group',
      'aria-label': t('incSimFilterAria'),
    });
    for (const lvl of filterLevels) {
      const btn = el('button', {
        type: 'button',
        className: 'cls-pill',
        'data-log-filter': lvl,
        'aria-pressed': String(activeLogFilter === lvl),
        textContent: lvl === 'ALL' ? t('filterAll') : lvl,
      });
      btn.addEventListener('click', () => {
        activeLogFilter = lvl;
        render();
        stageEl.querySelector(`[data-log-filter="${lvl}"]`)?.focus();
      });
      filterBar.appendChild(btn);
    }

    const filteredLogs = activeLogFilter === 'ALL'
      ? current.logs
      : current.logs.filter((entry) => entry.level === activeLogFilter);

    const logList = el('ul', { className: 'inc-log-stream', 'aria-label': t('incSimLogsAria') });
    for (const entry of filteredLogs) {
      logList.appendChild(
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
        'data-action-id': action.id,
        'aria-pressed': String(isChosen),
        textContent: action.label,
      });
      btn.addEventListener('click', () => {
        selectedActionId = action.id;
        render();
        stageEl.querySelector(`[data-action-id="${action.id}"]`)?.focus();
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
                ? t('incOutcomeOptimal')
                : chosenAction.outcome === 'partial'
                  ? t('incOutcomePartial')
                  : t('incOutcomeHarmful'),
          }),
          el('p', { textContent: chosenAction.feedback })
        )
      : el(
          'p',
          { className: 'plan-sub' },
          t('incSimPickHint')
        );

    stageEl.append(
      headerBlock,
      el(
        'div',
        { className: 'inc-logs-panel' },
        el('div', { className: 'inc-logs-head' }, el('h4', { className: 'outcomes-title', textContent: t('incSimLogsTitle') }), filterBar),
        logList
      ),
      el(
        'div',
        { className: 'inc-decisions-panel' },
        el('h4', { className: 'outcomes-title', textContent: t('incSimActionsTitle') }),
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

function initPostmortemGenerator() {
  const form = document.getElementById('cls-pm-form');
  const mdOutputEl = document.getElementById('cls-pm-md-output');
  const cvOutputEl = document.getElementById('cls-pm-cv-output');
  const statusEl = document.getElementById('cls-pm-status');
  const modeBadge = document.getElementById('cls-pm-mode-badge');
  const unlockBtn = document.getElementById('cls-pm-unlock');
  const sampleBtn = document.getElementById('cls-pm-sample');
  const clearBtn = document.getElementById('cls-pm-clear');
  const copyMdBtn = document.getElementById('cls-pm-copy-md');
  const copyCvBtn = document.getElementById('cls-pm-copy-cv');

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
      system: cleanInput(form.elements.system?.value, 140),
      symptoms: cleanInput(form.elements.symptoms?.value, 260),
      diagnosis: cleanInput(form.elements.diagnosis?.value, 320),
      rootCause: cleanInput(form.elements.rootCause?.value, 320),
      fix: cleanInput(form.elements.fix?.value, 320),
      prevention: cleanInput(form.elements.prevention?.value, 320),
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
    mdOutputEl.textContent = t('incPmMdPlaceholder');
    cvOutputEl.textContent = t('incPmCvPlaceholder');
  }

  function generate() {
    const fields = readFields();
    if (!fields.system || !fields.rootCause) {
      setStatus('incPmValidationErr');
      if (!fields.system) form.elements.system?.focus();
      else form.elements.rootCause?.focus();
      return;
    }
    const { proActive } = getAuthState();
    lastOutputs = buildPostmortemOutputs(fields, proActive);
    mdOutputEl.textContent = lastOutputs.md;
    cvOutputEl.textContent = lastOutputs.cv;
    if (proActive) setStatus('incPmGeneratedPro', { lang: lang.toUpperCase() });
    else setStatus('incPmGeneratedPreview');
  }

  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    generate();
  });

  sampleBtn?.addEventListener('click', () => {
    if (form.elements.system) form.elements.system.value = t('incPmSampleSystem');
    if (form.elements.symptoms) form.elements.symptoms.value = t('incPmSampleSymptoms');
    if (form.elements.diagnosis) form.elements.diagnosis.value = t('incPmSampleDiagnosis');
    if (form.elements.rootCause) form.elements.rootCause.value = t('incPmSampleRootCause');
    if (form.elements.fix) form.elements.fix.value = t('incPmSampleFix');
    if (form.elements.prevention) form.elements.prevention.value = t('incPmSamplePrevention');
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

  copyMdBtn?.addEventListener('click', () => copyText(lastOutputs.md, 'incPmCopyMdOk'));
  copyCvBtn?.addEventListener('click', () => copyText(lastOutputs.cv, 'incPmCopyCvOk'));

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

export async function initIncidentLab() {
  const simRoot = document.getElementById('incident-simulator');
  const pmRoot = document.getElementById('postmortem-generator');
  if (!simRoot && !pmRoot) return;

  const triage = initTriageChecklist();
  const sim = initCrisisSimulator();
  const pm = initPostmortemGenerator();

  if (sim) await sim.boot();

  document.addEventListener('cls:auth-changed', () => {
    sim?.onAuthChange();
    pm?.onAuthChange();
  });

  document.addEventListener('cls:lang', async () => {
    triage?.render();
    if (sim) await sim.onLangChange();
    pm?.onLangChange();
  });
}
