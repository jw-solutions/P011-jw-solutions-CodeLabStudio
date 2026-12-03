/**
 * Laboratorio Práctico y Evidencia Curricular para Rutas Base (Rutas 01–03, 100% cliente).
 * Nivela web-clean-code, js-modern-debug y quality-perf-arch al mismo estándar interactivo
 * y curricular que las rutas 04–07:
 * - Checklist práctico persistente en localStorage (Plan Básico $0).
 * - Desafío técnico rápido (Escenario 1 Demo Free + Escenario 2 Pro con vista previa transparente).
 * - Viñeta de impacto lista para CV / LinkedIn copiable en los 7 idiomas + vínculo a certificados.
 *
 * Política estricta: 0 innerHTML, 0 estilos inline, 0 procesos backend, 0 PII almacenada.
 */

import { el, clearNode } from './dom-safe.js';
import { getAuthState } from './account-pro.js';
import { lang, loadContentTranslations, t } from './i18n.js';

const BASE_LABS = {
  'web-clean-code': {
    checks: [
      'Landmarks semánticos (<header>, <nav>, <main>, <footer>) y skip-link funcional.',
      'Tokens CSS con contraste >= 4.5:1 en texto y >= 3:1 en controles dark/light.',
      'Cero estilos inline (style="...") y diseño responsivo sin scroll horizontal.',
      'Código HTML/CSS limpio y validado con Code Formatter antes de publicar.',
    ],
    cvBullet: 'Construí interfaces estáticas accesibles (HTML5 semántico, CSS Grid/Tokens WCAG 2.2 AA, 0 estilos inline) con CLS = 0 y navegación completa por teclado.',
    scenarios: [
      {
        id: 'wcag-contrast',
        tier: 'free',
        tag: 'WCAG AA',
        title: 'Texto cian brillante ilegible al pasar a sección clara',
        symptom: 'Un acento neón pensado para fondo oscuro se reutiliza sobre blanco con contraste 2.1:1.',
        actions: [
          {
            id: 'a1',
            outcome: 'optimal',
            label: 'Reasignar el token semántico (--cls-accent) dentro de .section--light a un tono oscuro >= 4.5:1',
            feedback: 'Correcto. Mapear tokens semánticos por superficie garantiza contraste WCAG 2.2 AA sin duplicar reglas frágiles.',
          },
          {
            id: 'a2',
            outcome: 'partial',
            label: 'Poner el texto en negrita manteniendo el mismo color claro',
            feedback: 'Mitigación parcial. Aumentar peso visual no corrige un ratio 2.1:1 por debajo del mínimo WCAG AA.',
          },
          {
            id: 'a3',
            outcome: 'harmful',
            label: 'Inyectar style="color:#000" inline en cada párrafo afectado',
            feedback: 'Agrava el problema. Rompe políticas CSP sin unsafe-inline y destruye la mantenibilidad por tokens.',
          },
        ],
      },
      {
        id: 'csp-cls',
        tier: 'pro',
        tag: 'CSP / CLS',
        title: 'Salto visual (CLS) e inline styles bloqueados por CSP estricta',
        symptom: 'Imágenes sin dimensiones explícitas mueven el layout al cargar y CSP bloquea estilos en atributos HTML.',
        actions: [
          {
            id: 'a1',
            outcome: 'optimal',
            label: 'Definir width/height + aspect-ratio en CSS y migrar todos los atributos style="" a clases modulares',
            feedback: 'Correcto. Reservar dimensiones elimina CLS y mover estilos a hojas externas mantiene paridad CSP 1:1.',
          },
          {
            id: 'a2',
            outcome: 'partial',
            label: 'Ocultar imágenes con opacity hasta que termine window.onload',
            feedback: 'Mitigación parcial. Retrasa LCP sin resolver la falta de dimensiones ni el incumplimiento CSP.',
          },
          {
            id: 'a3',
            outcome: 'harmful',
            label: 'Añadir unsafe-inline a style-src en la cabecera CSP',
            feedback: 'Agrava el riesgo. Debilita la defensa CSP contra inyección de estilos.',
          },
        ],
      },
    ],
  },
  'js-modern-debug': {
    checks: [
      'Módulos ES nativos separados por responsabilidad (datos, DOM seguro, vista).',
      'Cero uso de innerHTML con datos externos; nodos creados con createElement y textContent.',
      'Validación de protocolos en URLs (https:, http:, rutas relativas) y manejo explícito de errores.',
      'Fetch con AbortController/timeout y degradación elegante si el almacenamiento o red fallan.',
    ],
    cvBullet: 'Desarrollé componentes modulares en JavaScript ES Modules con renderizado DOM seguro (0 innerHTML/XSS), fetch resiliente con AbortController y pruebas automatizadas.',
    scenarios: [
      {
        id: 'xss-dom',
        tier: 'free',
        tag: 'DOM XSS',
        title: 'Tarjeta dinámica renderizada con innerHTML desde JSON externo',
        symptom: 'Un título con etiquetas HTML inyectadas altera el DOM y abre un vector XSS en la vista.',
        actions: [
          {
            id: 'a1',
            outcome: 'optimal',
            label: 'Construir nodos con document.createElement + textContent y validar href con lista blanca de protocolos',
            feedback: 'Correcto. Tratar datos externos como texto plano y filtrar protocolos bloquea XSS estructuralmente.',
          },
          {
            id: 'a2',
            outcome: 'partial',
            label: 'Reemplazar solo "<script>" con regex antes de asignar a innerHTML',
            feedback: 'Mitigación parcial. Los filtros regex simples se evaden con atributos onerror/svg/img.',
          },
          {
            id: 'a3',
            outcome: 'harmful',
            label: 'Mantener innerHTML confiando en que el backend siempre devolverá texto limpio',
            feedback: 'Agrava el riesgo. Viola defensa en profundidad y deja el cliente expuesto ante cualquier cambio de fuente.',
          },
        ],
      },
      {
        id: 'fetch-timeout',
        tier: 'pro',
        tag: 'ASYNC',
        title: 'Petición fetch colgada bloquea estado de UI sin recuperación',
        symptom: 'Cuando la API no responde, el botón queda deshabilitado indefinidamente y no hay aviso accesible.',
        actions: [
          {
            id: 'a1',
            outcome: 'optimal',
            label: 'Usar AbortController con timeout acotado, bloque finally para rehabilitar UI y fallback en aria-live',
            feedback: 'Correcto. Libera recursos, restaura controles en finally y comunica el modo offline sin romper el flujo.',
          },
          {
            id: 'a2',
            outcome: 'partial',
            label: 'Mostrar un spinner infinito esperando el timeout del navegador',
            feedback: 'Mitigación parcial. Deja al usuario bloqueado durante minutos sin feedback claro.',
          },
          {
            id: 'a3',
            outcome: 'harmful',
            label: 'Silenciar el catch sin restaurar el botón ni informar al usuario',
            feedback: 'Agrava el fallo. Congela permanentemente el formulario y oculta el error.',
          },
        ],
      },
    ],
  },
  'quality-perf-arch': {
    checks: [
      'Paridad CSP 1:1 verificada entre HTML, _headers y configuración Nginx estática.',
      'Presupuesto de peso estático controlado con SVGs ligeros y carga diferida de idiomas.',
      'Cero secretos, PII, códigos internos o archivos .bak expuestos en el repositorio.',
      'Compuertas automáticas (tests de integridad + node --check) en verde antes de desplegar.',
    ],
    cvBullet: 'Diseñé arquitectura web 100% estática y data-driven con hardening OWASP/CSP 1:1, cero procesos backend extra en VPS acotado y compuertas automáticas de calidad.',
    scenarios: [
      {
        id: 'nginx-headers',
        tier: 'free',
        tag: 'OWASP',
        title: 'Cabeceras de seguridad desaparecen dentro de un bloque location en Nginx',
        symptom: 'Al agregar Cache-Control dentro de location, Nginx deja de heredar CSP y X-Frame-Options.',
        actions: [
          {
            id: 'a1',
            outcome: 'optimal',
            label: 'Definir un bloque map para Cache-Control y mantener todos los add_header en nivel server',
            feedback: 'Correcto. Centralizar add_header en server evita la pérdida de herencia en Nginx y mantiene paridad OWASP.',
          },
          {
            id: 'a2',
            outcome: 'partial',
            label: 'Quitar Cache-Control para no tocar el bloque location',
            feedback: 'Mitigación parcial. Conserva las cabeceras de seguridad pero sacrifica rendimiento de caché.',
          },
          {
            id: 'a3',
            outcome: 'harmful',
            label: 'Levantar un proxy Node.js adicional en el VPS solo para inyectar cabeceras',
            feedback: 'Agrava el consumo. Introduce procesos backend innecesarios y consume RAM en un VPS compartido.',
          },
        ],
      },
      {
        id: 'vps-budget',
        tier: 'pro',
        tag: 'VPS / CWV',
        title: 'Crecimiento descontrolado de assets ralentiza portada en móvil',
        symptom: 'Imágenes sin optimizar y bundles monolíticos elevan la carga inicial por encima de 1 MB.',
        actions: [
          {
            id: 'a1',
            outcome: 'optimal',
            label: 'Cargar módulos de detalle e i18n bajo demanda, usar SVGs ligeros y fijar presupuesto en tests',
            feedback: 'Correcto. Separar carga inicial de módulos lazy mantiene LCP rápido y protege el presupuesto de forma automática.',
          },
          {
            id: 'a2',
            outcome: 'partial',
            label: 'Comprimir manualmente una sola imagen sin automatizar el límite de peso',
            feedback: 'Mitigación parcial. No previene regresiones de peso en ciclos futuros.',
          },
          {
            id: 'a3',
            outcome: 'harmful',
            label: 'Precargar todos los idiomas y scripts de páginas internas en index.html',
            feedback: 'Agrava el rendimiento. Multiplica el peso inicial sin beneficio para el usuario.',
          },
        ],
      },
    ],
  },
};

function loadChecks(pathId) {
  try {
    const raw = window.localStorage.getItem(`cls_flab_checks_${pathId}_v1`);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return new Set(Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : []);
  } catch {
    return new Set();
  }
}

function saveChecks(pathId, set) {
  try {
    window.localStorage.setItem(`cls_flab_checks_${pathId}_v1`, JSON.stringify([...set]));
  } catch {
    /* almacenamiento bloqueado */
  }
}

function localizeLab(pathId, base, contentTr) {
  const tr = contentTr?.foundationLabs?.[pathId];
  if (!tr) return base;
  return {
    checks: Array.isArray(tr.checks) && tr.checks.length === base.checks.length ? tr.checks : base.checks,
    cvBullet: tr.cvBullet || base.cvBullet,
    scenarios: base.scenarios.map((sc, sIdx) => {
      const sTr = tr.scenarios?.[sIdx];
      if (!sTr) return sc;
      return {
        ...sc,
        title: sTr.title || sc.title,
        symptom: sTr.symptom || sc.symptom,
        actions: sc.actions.map((a, aIdx) => ({
          ...a,
          label: sTr.actions?.[aIdx]?.label || a.label,
          feedback: sTr.actions?.[aIdx]?.feedback || a.feedback,
        })),
      };
    }),
  };
}

export async function initFoundationLab() {
  const root = document.getElementById('foundation-lab');
  if (!root) return;

  const pathId = root.getAttribute('data-flab-path') || '';
  const base = BASE_LABS[pathId];
  if (!base) return;

  const checkListEl = document.getElementById('flab-check-list');
  const checkStatusEl = document.getElementById('flab-check-status');
  const tabsEl = document.getElementById('flab-tabs');
  const stageEl = document.getElementById('flab-stage');
  const cvOutputEl = document.getElementById('flab-cv-output');
  const copyCvBtn = document.getElementById('flab-copy-cv');
  const statusEl = document.getElementById('flab-status');

  const checks = loadChecks(pathId);
  let activeScenarioId = base.scenarios[0].id;
  let selectedActionId = '';
  let contentTr = await loadContentTranslations(lang);
  let lastCopyKey = '';

  function render() {
    const { proActive } = getAuthState();
    const lab = localizeLab(pathId, base, contentTr);

    if (checkListEl) {
      clearNode(checkListEl);
      lab.checks.forEach((labelText, idx) => {
        const id = `flab-chk-${pathId}-${idx + 1}`;
        const input = el('input', {
          type: 'checkbox',
          id,
          className: 'inc-check-input',
          checked: checks.has(id),
        });
        input.addEventListener('change', () => {
          if (input.checked) checks.add(id);
          else checks.delete(id);
          saveChecks(pathId, checks);
          if (checkStatusEl) {
            checkStatusEl.textContent = t('flabCheckProgress', { done: checks.size, total: lab.checks.length });
          }
        });
        checkListEl.appendChild(
          el(
            'li',
            { className: 'inc-triage-item' },
            el('label', { className: 'inc-check-label', for: id }, input, el('span', { textContent: labelText }))
          )
        );
      });
      if (checkStatusEl) {
        checkStatusEl.textContent = t('flabCheckProgress', { done: checks.size, total: lab.checks.length });
      }
    }

    if (tabsEl && stageEl) {
      const current = lab.scenarios.find((s) => s.id === activeScenarioId) || lab.scenarios[0];
      clearNode(tabsEl);
      lab.scenarios.forEach((sc, idx) => {
        const isActive = sc.id === current.id;
        const isFree = sc.tier === 'free';
        const btn = el(
          'button',
          {
            type: 'button',
            className: isActive ? 'inc-scen-tab is-active' : 'inc-scen-tab',
            'aria-pressed': String(isActive),
            'data-flab-scen': sc.id,
          },
          el(
            'span',
            { className: 'inc-scen-tab-top' },
            el('span', { className: 'path-code', textContent: `0${idx + 1} · ${sc.tag}` }),
            el('span', {
              className: isFree ? 'stage-tier-badge stage-tier-badge--free' : 'stage-tier-badge stage-tier-badge--pro',
              textContent: isFree ? t('incSimDemoBadge') : t('stageTierPro'),
            })
          ),
          el('span', { className: 'inc-scen-tab-title', textContent: sc.title })
        );
        btn.addEventListener('click', () => {
          activeScenarioId = sc.id;
          selectedActionId = '';
          render();
          tabsEl.querySelector(`[data-flab-scen="${sc.id}"]`)?.focus();
        });
        tabsEl.appendChild(btn);
      });

      clearNode(stageEl);
      const head = el(
        'div',
        { className: 'inc-stage-head' },
        el(
          'div',
          {},
          el('span', { className: 'inc-sev-pill', textContent: current.tag }),
          el('h3', { className: 'outcomes-title', textContent: current.title }),
          el('p', { className: 'section-desc', textContent: current.symptom })
        )
      );

      if (current.tier === 'pro' && !proActive) {
        stageEl.append(
          head,
          el(
            'div',
            { className: 'inc-pro-gate' },
            el('span', { className: 'stage-tier-badge stage-tier-badge--pro', textContent: t('stageTierPro') }),
            el('h4', { className: 'outcomes-title', textContent: t('flabLockedTitle') }),
            el('p', { className: 'section-desc', textContent: t('flabLockedDesc') }),
            el(
              'div',
              { className: 'cert-card-actions' },
              el('a', { className: 'btn btn--primary', href: '../../index.html#planes', textContent: t('incUnlockProBtn') }),
              el('a', { className: 'btn btn--secondary', href: '../../index.html#certificados', textContent: t('incCertLinkBtn') })
            )
          )
        );
      } else {
        const actionsWrap = el('div', { className: 'inc-actions-list' });
        for (const action of current.actions) {
          const chosen = selectedActionId === action.id;
          const btn = el('button', {
            type: 'button',
            className: chosen ? 'inc-action-btn is-selected' : 'inc-action-btn',
            'data-flab-action': action.id,
            'aria-pressed': String(chosen),
            textContent: action.label,
          });
          btn.addEventListener('click', () => {
            selectedActionId = action.id;
            render();
            stageEl.querySelector(`[data-flab-action="${action.id}"]`)?.focus();
          });
          actionsWrap.appendChild(btn);
        }
        const chosen = current.actions.find((a) => a.id === selectedActionId);
        const fb = chosen
          ? el(
              'div',
              { className: `inc-feedback inc-feedback--${chosen.outcome}`, role: 'region', 'aria-live': 'polite' },
              el('strong', {
                className: 'inc-feedback-tag',
                textContent:
                  chosen.outcome === 'optimal'
                    ? t('incOutcomeOptimal')
                    : chosen.outcome === 'partial'
                      ? t('incOutcomePartial')
                      : t('incOutcomeHarmful'),
              }),
              el('p', { textContent: chosen.feedback })
            )
          : el('p', { className: 'plan-sub' }, t('flabPickHint'));
        stageEl.append(head, actionsWrap, fb);
      }
    }

    if (cvOutputEl) {
      cvOutputEl.textContent = `• ${lab.cvBullet}`;
    }
    if (statusEl && lastCopyKey) {
      statusEl.textContent = t(lastCopyKey);
    }
  }

  stageEl?.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && selectedActionId) {
      selectedActionId = '';
      render();
    }
  });

  copyCvBtn?.addEventListener('click', async () => {
    const text = cvOutputEl?.textContent?.trim() || '';
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      lastCopyKey = 'flabCopyCvOk';
      if (statusEl) statusEl.textContent = t(lastCopyKey);
    } catch {
      lastCopyKey = 'copyFallback';
      if (statusEl) statusEl.textContent = t(lastCopyKey);
    }
  });

  render();

  document.addEventListener('cls:auth-changed', () => render());
  document.addEventListener('cls:lang', async () => {
    contentTr = await loadContentTranslations(lang);
    render();
  });
}
