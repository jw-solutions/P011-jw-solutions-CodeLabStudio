# Pendientes — P011-jw-solutions-CodeLabStudio

> **Estándar de Doble Semáforo (JW-Solutions):**
> - **Progreso:** ✅ Completado | ⚠️ Atención/Duda | ⏳ En Proceso | 🧊 Pausado | ❓ Por Definir
> - **Severidad Técnica (solo en Pendientes Técnicos):** 🔴 Crítica | 🟡 Media | 🟢 Baja
> - **Desviaciones:** 🔶 NOVEDAD

---

## Cola Táctica — Ciclo 1 (MVP)

| ID | Tarea | Progreso | Notas |
| :--- | :--- | :---: | :--- |
| `T-01` | Auditar `P001`, `P012` y `P013` sin modificarlos y emitir `AUDITORIA-P011.md` | ✅ | Completado (`2026-11-29`). Confirmadas 3 etiquetas `data-cf-commercial` y 12 refs comerciales en `P001` que NO se importan. |
| `T-02` | Crear Tríada Documental (`PlanDeTrabajo.md`, `pendientes.md`, `MapaDelProyecto.md`) y `.gitignore` | ✅ | Completado (`2026-11-29`). |
| `T-03` | Crear Manual de Marca (`brand/MANUAL-DE-MARCA.md`) y activos vectoriales ligeros (`assets/svg/`) | ✅ | Completado (`2026-11-29`). 7 activos SVG ligeros y paleta WCAG AA. |
| `T-04` | Implementar arquitectura modular de Rutas de Aprendizaje (3 rutas, mapa visual, competencias, progreso local) | ✅ | Completado (`2026-11-29`). `data/learning-paths.json` + `assets/js/paths.js`. |
| `T-05` | Implementar Vitrina `Weekly Tips` (clonando arquitectura de Vitrina Editorial de `P001`, 4 tips + modal accesible) | ✅ | Completado (`2026-11-29`). `data/weekly-tips.json` + `assets/js/tips.js`. |
| `T-06` | Implementar Footer `Explore More jw-solutions` (estilo `daxformatter.com`, sin `P014-SeguBot`) | ✅ | Completado (`2026-11-29`). `data/ecosystem.json` + `assets/js/ecosystem.js`. |
| `T-07` | Crear y ejecutar suite `pytest` de seguridad, exclusión `P014`, cero fugas, WCAG y peso estático | ✅ | Completado (`2026-11-29`). `tests/test_mvp_integrity.py`. |

---

## Cola Táctica — Ciclo 2 (QA, Páginas Dedicadas y Guía VPS)

| ID | Tarea | Progreso | Notas |
| :--- | :--- | :---: | :--- |
| `T-08` | Auditar coherencia de enlaces (`P001`/`P012`/`P013`), SVGs y accesibilidad WCAG del MVP | ✅ | Completado (`2026-11-29`). Confirmadas URLs activas en `P001` y 0 refs rotas. |
| `T-09` | Crear generador estático (`scripts/build_static_pages.py`) y páginas dedicadas (`rutas/*/`, `tips/*/`, `sitemap.xml`, `robots.txt`) | ✅ | Completado (`2026-11-29`). 7 páginas dedicadas + SEO estático + `detail-page.js`. |
| `T-10` | Documentar previsualización local y despliegue Nginx/Cloudflare seguro para VPS (`107.172.159.114`) | ✅ | Completado (`2026-11-29`). `docs/DESPLIEGUE-Y-PREVISUALIZACION.md`. |
| `T-11` | Ampliar suite `pytest` (SVGs, páginas dedicadas, breadcrumbs, sitemap, exclusión `P014`) y validar con `node --check` | ✅ | Completado (`2026-11-29`). 9 pruebas `pytest` + 6 módulos JS validados. |

---

## Cola Táctica — Ciclo 3 (Pre-Publicación y Hardening Estático)

| ID | Tarea | Progreso | Notas |
| :--- | :--- | :---: | :--- |
| `T-12` | Auditar y corregir enlaces/anclas en páginas anidadas (`data-home-href` en `ecosystem.js` y `build_static_pages.py`) | ✅ | Completado (`2026-11-29`). Regeneración determinista de 9 archivos estáticos. |
| `T-13` | Consolidar configuración Nginx estática (`deploy/nginx-codelabstudio.conf`) con `map` de caché y cabeceras OWASP sin `proxy_pass` | ✅ | Completado (`2026-11-29`). 0 procesos backend en VPS `107.172.159.114`. |
| `T-14` | Ampliar `tests/test_mvp_integrity.py` (enlaces internos/anclas, paridad `sitemap.xml`, hardening Nginx) y ejecutar verificación | ✅ | Completado (`2026-11-29`). 10 pruebas `pytest` + 6 módulos JS OK. |

---

## Cola Táctica — Ciclo 4 (Release Final y Plan de Enlace P001)

| ID | Tarea | Progreso | Notas |
| :--- | :--- | :---: | :--- |
| `T-15` | Aplicar ajustes finos post-revisión visual de `[J]` (si aplica) | ✅ | Sin cambios visuales solicitados; paquete estático (`183.85 KB`) estable. |
| `T-16` | Documentar plan seguro de enlace/referencia en `P001` (`docs/PLAN-INTEGRACION-P001.md`) sin tocar `P001`/`P012`/`P013`/`P014` | ✅ | Completado (`2026-11-29`). Respeta `DESIGN_SPEC.md` y excluye `P014-SeguBot`. |
| `T-17` | Ejecutar verificación final (`pytest` + `node --check`) y cerrar Tríada Documental | ✅ | Completado (`2026-11-29`). 10/10 `pytest`, 6/6 `node --check`. |
| `T-18` | Actualizar logotipo neón (`logo-codelabstudio.svg`, `favicon.svg`) + `apple-touch-icon.png` y regenerar páginas estáticas | ✅ | Completado (`2026-12-01`). SVGs `< 2.6 KB`, `apple-touch-icon.png` `28.0 KB`, 9 archivos regenerados, 11/11 pruebas OK. |
| `T-19` | Alinear `CSP_POLICY` (GA4) en `scripts/build_static_pages.py` con `index.html`, regenerar páginas y revalidar compuertas | ✅ | Completado (`2026-12-01`). Paridad CSP 1:1 en las 8 páginas HTML, 7/7 `node --check`, 11/11 pruebas OK. |
| `T-20` | Implementar cabecera `+ jw-solutions`, limpieza `P0xx`, i18n en 7 idiomas, CTA dual Code Formatter, acordeón accesible, footer exacto y docs Auth/Pro (`public-free`) | ✅ | Completado (`2026-12-02`). 15/15 `node --check`, 15/15 `pytest`, 0 códigos `P0xx`, 0 fugas comerciales/P014. |
| `T-21` | Auditar `P001` e integrar en `P011` Cuenta/Avances, Planes Básico/Pro, Certificados verificables y Pagos/Verificación (`hybrid-static`, 7 idiomas, 0 procesos VPS) | ✅ | Completado (`2026-12-03`). 17/17 `node --check`, 15/15 tests OK, `docs/ARQUITECTURA-AUTH-Y-PRO-P011.md` ampliado. |
| `T-22` | Implementar 4.ª ruta `github-portfolio` (Free + Pro CV) y Generador de Carta de Presentación Adaptable 100% cliente en 7 idiomas | ✅ | Completado (`2026-12-03`). 18/18 `node --check`, 15/15 tests OK, `/rutas/github-portfolio/index.html` generado. |
| `T-23` | Implementar 5.ª ruta `incident-debugging-prod` (Free + Pro), Simulador de Crisis (4 escenarios) y Generador de Postmortem/CV en 7 idiomas | ✅ | Completado (`2026-12-03`). 19/19 `node --check`, 18/18 tests OK, `/rutas/incident-debugging-prod/index.html` generado, paridad CSP 1:1. |
| `T-24` | Implementar 6.ª ruta `git-workflows-code-review` (Free + Pro), Simulador de Conflictos/Code Review (4 escenarios) y Generador PR/Review/CV en 7 idiomas | ✅ | Completado (`2026-12-03`). 20/20 `node --check`, 18/18 tests OK, `/rutas/git-workflows-code-review/index.html` generado (sin commit/push hasta completar las 7 nuevas rutas). |
| `T-25` | Implementar 7.ª ruta `ci-automation-scripts` (Free + Pro), Simulador de Pipelines CI (4 escenarios) y Generador de Workflow YAML/Checklist + Caso CV en 7 idiomas | ✅ | Completado (`2026-12-03`). 21/21 `node --check`, 18/18 tests OK, `/rutas/ci-automation-scripts/index.html` generado (sin commit/push hasta completar las 7 nuevas rutas). |
| `T-26` | Auditoría cruzada y nivelación Rutas 01–04 vs. 05–07 (`slug` + `tier` en 28 etapas, `foundation-lab.js` en Rutas 01–03, re-traducción de estado en `cover-letter.js`) | ✅ | Completado (`2026-12-03`). 22/22 `node --check`, 18/18 tests OK, 7 idiomas 1:1 (sin commit/push). |
| `T-27` | Compactación vertical por divulgación progresiva (`aria-expanded="false"`, `hidden`) en portada, 7 rutas, laboratorios y footer `+ jw-solutions` con `disclosure.js` | ✅ | Completado (`2026-12-03`). 23/23 `node --check`, 19/19 tests OK, 7 idiomas 1:1 (sin commit/push/deploy). |
| `T-28` | Corregir layout del header: blindar `[hidden]` y `.nav-user-badge:empty` (fin de óvalo verde vacío), alinear enlaces/botones/idioma en fila compacta (`>=1080px`) y sumar test de regresión | ✅ | Completado (`2026-12-05`). 13 archivos estáticos regenerados, 23/23 `node --check`, 20/20 tests OK (sin commit/push/deploy). |
| `T-29` | Auditoría de cierre (`cls:lang` / `cls:auth-changed` en header), saneado `.trim()` en `#cls-user-badge` y consolidación de helpers (`cleanInput`, `loadStoredSet`, `saveStoredSet`) en `dom-safe.js` | ✅ | Completado (`2026-12-05`). Bloque `T-28/T-29` sincronizado en `origin/main` (`43bfff3`), −74 líneas netas, 23/23 `node --check`, 20/20 tests OK. |
| `T-30` | Alineación documental de `PT-01` (vhost canónico `codelab.jw-solutions.com`, TLS Full Strict / Workers Static Assets) y `PT-04` (7 slugs de rutas + `Vary: Origin`) tras `43bfff3` | ✅ | Completado (`2026-12-05`). 5 docs alineados, 13 estáticos regenerados, 23/23 `node --check`, 20/20 tests OK. |
| `T-31` | Aplicar decisión ejecutiva de `[J]`: `PT-01` **Opción A** (Cloudflare Workers Static Assets, `_headers` verificado, `0` contacto VPS) y `PT-04` **Opción 1** (`hybrid-static` con degradación local) | ✅ | Completado (`2026-12-05`). `_headers` y `config/features-matrix.json` verificados, Tríada Documental actualizada, 13 estáticos, 23/23 `node --check`, 20/20 tests OK (sin commit/push/deploy). |
| `T-32` | Optimizar sección `#planes` (escalera de herencia, CTAs diferenciados, rejilla 4 cols `>= 1120px`, franja de confianza, mini-FAQ `disclosure.js` y paridad 7 idiomas `< 250 KB`) | ✅ | Completado (`2026-12-05`). 13 estáticos regenerados, 23/23 `node --check`, 21/21 tests OK, `249.04 KB` ES inicial (`< 250 KB`), consolidado en `origin/main` (`d669039`). |
| `T-33` | Implementar flujo accionable inmediato en `#certificados`: navegación directa `Completa la ruta`, `<dialog id="cls-cert-preview-modal">` con maqueta oficial `HMAC-SHA256`, barra `#cls-cert-auth-bar`, puentes `#cls-auth-modal`/`#planes` y paridad 7 idiomas (`< 250 KB`) | ✅ | Completado (`2026-12-05`). 13 estáticos regenerados, 23/23 `node --check`, 22/22 tests OK, `249.14 KB` ES inicial (`< 250 KB`), consolidado en `origin/main`. |
| `T-34` | Navegación directa en `#paths-grid` (`rutas/<slug>/index.html`, progreso local, CTA 7 idiomas, sin `#path-detail`), footer `+ jw-solutions` 1×4 con `.ecosystem-strip` + `.eco-tooltip` y `.header-actions` fijo (`#cls-btn-account` → `#cls-ui-lang` → `#nav-toggle`) fuera de `#site-nav` | ✅ | Completado (`2026-12-05`). 13 estáticos regenerados, 23/23 `node --check`, 22/22 tests OK, `247.74 KB` ES inicial (`< 250 KB`). |
| `T-35` | Implementar motor ambiental estacional (`seasonal-ambient.css` + `seasonal-ambient.js`, Navidad/Año Nuevo/San Valentín/Halloween, `?season=`, `prefers-reduced-motion`, `visibilitychange`, import dinámico) en portada y 11 páginas dedicadas | ✅ | Completado (`2026-12-05`). 13 estáticos regenerados, 24/24 `node --check`, 23/23 tests OK (`< 250 KB` ES). |
| `T-36` | Auditoría y optimización visual integral (`360px`–`1920px`, *portrait*/*landscape*, zoom `100%`–`200%`, 7 idiomas, `clamp(rem+vw)`, `100dvh`, `overflow-x: clip`, `.eco-tooltip` móvil/tablet, canvas HiDPI `DPR <= 2` + `orientationchange` y `viewBox` SVGs) | ✅ | Completado (`2026-12-05`). 13 estáticos regenerados, 24/24 `node --check`, 24/24 tests OK, `249.70 KB` ES inicial (`< 250 KB`). |
| `T-37` | Cruce bidireccional con `JW Code Formatter`: isotipo `{CF}` en `.ecosystem-strip` (`createElementNS` + HTML estático), verificación de 7 `<option>` en `#cls-ui-lang` y límite explícito `16 KB UTF-8` en `cleanInput` (`dom-safe.js`) | ✅ | Completado (`2026-12-05`). Regenerados estáticos, `node --check` y `test_mvp_integrity.py` en verde (`0` regresiones). |

---

## Dependencias Externas / Futuras (NO BLOQUEANTES PARA CERRAR P011)

> **Estado de `P011`:** ✅ **CERRADO** a nivel de código, artefactos estáticos, pruebas (`24/24`) y documentación (`T-01`–`T-36` ✅). Los ítems siguientes son externos al repositorio y quedan archivados hasta que `[J]` ordene su ejecución en otro ciclo/proyecto.

| ID | Dependencia Externa / Futura | Progreso | Severidad | Acción Archivada (Fuera de Alcance de Cierre P011) |
| :--- | :--- | :---: | :---: | :--- |
| `PT-01` | Publicación estática de `codelab.jw-solutions.com` (Cloudflare Workers Static Assets) | 🧊 | 🟡 | **DEPENDENCIA EXTERNA / FUTURA (NO BLOQUEANTE):** Opción A aprobada (`_headers` listo, `0` contacto con VPS `107.172.159.114`). Ejecutar despliegue/DNS cuando `[J]` lo ordene. |
| `PT-02` | Actualizar URLs de `P012` (`formatter.jw-solutions.com`) y `P013` (`ratecents.jw-solutions.com`) en `data/ecosystem.json` | ✅ | 🟢 | Completado (`2026-11-29`). Alineado con subdominios definitivos. |
| `PT-03` | Evaluar soporte multilingüe (7 idiomas) en P011 | ✅ | 🟢 | Completado (`2026-12-02`). Replicada arquitectura i18n de 7 locales bajo demanda. |
| `PT-04` | Puente backend en `https://api.jw-solutions.com` (`hybrid-static` aprobado) | 🧊 | 🟡 | **DEPENDENCIA EXTERNA / FUTURA (NO BLOQUEANTE):** Opción 1 aprobada (`P011` opera 100% con degradación local). Habilitar CORS + `Vary: Origin`, cookie `.jw-solutions.com`, 7 slugs en `certificate_service.py` y canales en el backend central cuando `[J]` lo ordene. |
| `PT-05` | Enlace desde `P001` (`docs/PLAN-INTEGRACION-P001.md`) e inspección visual final de `[J]` | 🧊 | 🟢 | **DEPENDENCIA EXTERNA / FUTURA (NO BLOQUEANTE):** Ejecutar únicamente cuando `[J]` abra sesión en `P001` o publique el sitio. |


---

## Cola Táctica — Fase 8C (2026-12-07)

| ID | Tarea | Progreso | Notas |
| :--- | :--- | :---: | :--- |
| `F8C-01` | Sincronizar marca `RateCents` (`ratecents`, isotipo `¢ ·`, URL `https://ratecents.jw-solutions.com/`) y nombre `JW Code Formatter` en la franja `+ jw-solutions` y diccionarios de 6 idiomas | ✅ | `25/25` pruebas de integridad, `24/24` `node --check`, 13 estáticos regenerados, presupuesto compartido en verde. |
| `F8C-02` | Formalizar despliegue Workers Static Assets (`wrangler.jsonc` + `.assetsignore`, `.wrangler/` en `.gitignore`) | ✅ | Excluye `docs/`, `tests/`, `scripts/`, `deploy/` y `.wrangler/` del bundle público. |
