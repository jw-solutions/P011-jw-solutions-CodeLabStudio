# Mapa del Proyecto — P011-jw-solutions-CodeLabStudio

- **Actualizado:** `2026-12-05` (**CERRADO** — auditoría visual/responsiva WCAG 2.2 AA `1.4.4`/`1.4.10`/`2.5.8`, tipografía fluida `rem + vw`, `100dvh` *landscape*, `.eco-tooltip` blindado `<= 900px`/`<= 520px`, canvas estacional HiDPI `DPR <= 2` + `orientationchange`, `249.70 KB` ES inicial, `24/24` `node --check`, `24/24` pruebas OK)
- **Arquitectura:** Sitio estático modular (HTML5 + CSS3 + JS ES Modules + JSON data-driven + SVGs optimizados). Cero dependencias de runtime, cero backend residente.

---

## Inventario de Archivos y Matriz de Dependencias

| Ruta | Capa | Razón de Ser | Depende de | Impacta a |
| :--- | :--- | :--- | :--- | :--- |
| `AUDITORIA-P011.md` | Documentación | Reporte de auditoría de `P001`, brechas y verificación de aislamiento | Auditoría `P001`/`P012`/`P013` | Decisiones de arquitectura y ciclos futuros |
| `docs/PlanDeTrabajo.md` | Gobierno | Hoja de ruta macro y fases del proyecto | — | Seguimiento estratégico |
| `docs/pendientes.md` | Gobierno | Cola táctica con Doble Semáforo | `docs/PlanDeTrabajo.md` | Ejecución por ciclo |
| `docs/MapaDelProyecto.md` | Gobierno | Inventario total de archivos y dependencias | Todo el repositorio | Análisis de impacto pre-edición |
| `.gitignore` | Configuración | Exclusión de `.bak*`, `.env*`, `*.db`, cachés | — | Higiene de control de versiones |
| `brand/MANUAL-DE-MARCA.md` | Marca | Identidad visual, tokens, tipografía, tono y reglas de uso | — | `assets/css/tokens.css`, `assets/svg/*`, UI |
| `index.html` | Presentación | Punto de entrada HTML5 semántico, CSP estricta, JSON-LD y respaldo estático | `assets/css/*`, `assets/js/main.js`, `assets/svg/*` | Navegador / SEO / Accesibilidad |
| `assets/css/tokens.css` | Estilos | Design tokens propios de `CodeLabStudio` (dark/light, tipografía, espaciado) | `brand/MANUAL-DE-MARCA.md` | `base.css`, `components.css` |
| `assets/css/base.css` | Estilos | Reset accesible, blindaje global `[hidden]`, tipografía, utilidades WCAG (`skip-link`, `sr-only`, `focus-visible`) | `tokens.css` | `index.html`, `rutas/*/index.html`, `tips/*/index.html` |
| `assets/css/components.css` | Estilos | Header compacto/alineado (`.header-actions`, `.nav-account-item`, `.nav-lang-item`, `.nav-user-badge:empty`), Hero, Rutas directas `#paths-grid`, Vitrina `Weekly Tips`, `#planes`, Modal y Footer `.ecosystem-strip` 1×4 | `tokens.css`, `base.css` | `index.html`, `rutas/*/index.html`, `tips/*/index.html` |
| `assets/css/seasonal-ambient.css` | Estilos | Capa `<canvas>` fija no invasiva (`pointer-events: none; z-index: 40`) con bloqueo `@media (prefers-reduced-motion: reduce)` | — | `index.html`, `rutas/*/index.html`, `tips/*/index.html` |
| `assets/svg/logo-codelabstudio.svg` | Gráficos | Logotipo oficial horizontal de `CodeLabStudio` (isotipo *squircle* neón `</>` + wordmark) | `brand/MANUAL-DE-MARCA.md` | `index.html`, `rutas/*/index.html`, `tips/*/index.html` |
| `assets/svg/favicon.svg` | Gráficos | Isotipo *squircle* neón cuadrado para pestaña del navegador | `brand/MANUAL-DE-MARCA.md` | `index.html`, `rutas/*/index.html`, `tips/*/index.html` (`<link rel="icon">`) |
| `assets/img/apple-touch-icon.png` | Gráficos | Icono raster optimizado `180×180` (`28 KB`) para iOS y accesos directos | `brand/MANUAL-DE-MARCA.md` | `index.html`, `rutas/*/index.html`, `tips/*/index.html` (`<link rel="apple-touch-icon">`) |
| `assets/svg/hero-lab-grid.svg` | Gráficos | Ilustración vectorial ligera del laboratorio de rutas | `brand/MANUAL-DE-MARCA.md` | `index.html` (`#inicio`) |
| `assets/svg/tip-cover-*.svg` | Gráficos | 4 portadas 16:9 vectoriales ligeras para los `Weekly Tips` | `brand/MANUAL-DE-MARCA.md` | `data/weekly-tips.json`, `assets/js/tips.js` |
| `data/learning-paths.json` | Datos | Catálogo escalable de rutas de aprendizaje (mapa de ruta + objetivos) | — | `assets/js/paths.js` |
| `data/weekly-tips.json` | Datos | Catálogo escalable de `Weekly Tips` (bento + lista numerada + snippet) | `assets/svg/tip-cover-*.svg` | `assets/js/tips.js` |
| `data/ecosystem.json` | Datos | Catálogo de sitios para `Explore More jw-solutions` (sin `P014`) | — | `assets/js/ecosystem.js` |
| `assets/js/dom-safe.js` | Lógica | Utilidades DOM seguras (`el()`, `clearNode()`, `safeUrl()`, `cleanInput()`, `loadStoredSet()`, `saveStoredSet()`, fechas localizadas; 0 `innerHTML`) | — | `paths.js`, `tips.js`, `ecosystem.js`, `account-pro.js`, `cover-letter.js`, `foundation-lab.js`, `incident-lab.js`, `git-review-lab.js`, `ci-automation-lab.js` |
| `assets/js/paths.js` | Lógica | Renderizado de tarjetas directas `#paths-grid` (`rutas/<slug>/index.html`) con progreso local sincronizado (`localStorage`) y CTA en 7 idiomas | `dom-safe.js`, `data/learning-paths.json` | `index.html` (`#rutas`) |
| `assets/js/tips.js` | Lógica | Vitrina Editorial `Weekly Tips` (filtros `aria-pressed`, bento, top list, modal accesible) | `dom-safe.js`, `data/weekly-tips.json` | `index.html` (`#weekly-tips`) |
| `assets/js/ecosystem.js` | Lógica | Renderizado seguro (`createElementNS`, 0 `innerHTML`) de la franja 1×4 `+ jw-solutions` (`.ecosystem-strip` + `.eco-tooltip`) en 7 idiomas | `dom-safe.js`, `data/ecosystem.json` | `index.html`, `rutas/*/index.html`, `tips/*/index.html` (`#ecosystem-network`) |
| `assets/js/main.js` | Lógica | Orquestador principal, menú móvil accesible y carga paralela de módulos | `paths.js`, `tips.js`, `ecosystem.js` | `index.html` |
| `assets/js/seasonal-ambient.js` | Lógica | Animación ambiental estacional ultra-ligera con escalado HiDPI (`devicePixelRatio <= 2`, `setTransform`), `orientationchange`, `?season=`, `prefers-reduced-motion`, `visibilitychange`, 0 `.innerHTML`/`.style.` | — | `main.js`, `detail-page.js` (import dinámico) |
| `docs/DESPLIEGUE-Y-PREVISUALIZACION.md` | Operación | Guía de previsualización local, Nginx estático y Cloudflare para VPS `107.172.159.114` | `deploy/nginx-codelabstudio.conf` | Publicación en producción sin impacto en `segubot.service` |
| `docs/PLAN-INTEGRACION-P001.md` | Integración | Plan seguro (solo documentación) para enlazar `CodeLabStudio` desde `P001` respetando `DESIGN_SPEC.md` | `AUDITORIA-P011.md`, `data/ecosystem.json` | Futuro ciclo autorizado sobre `P001` |
| `deploy/nginx-codelabstudio.conf` | Infraestructura | Bloque Nginx 100% estático con `map` de `Cache-Control` y cabeceras OWASP (0 backend) | — | VPS `107.172.159.114` (`codelab.jw-solutions.com`) |
| `scripts/build_static_pages.py` | Generador | Compilador estático Python (0 deps) de `rutas/*/index.html`, `tips/*/index.html`, `sitemap.xml` y `robots.txt` | `data/*.json` | `rutas/`, `tips/`, `sitemap.xml`, `robots.txt` |
| `rutas/*/index.html` | Presentación | 7 páginas dedicadas SEO/WCAG por ruta de aprendizaje (`web-clean-code`, `js-modern-debug`, `quality-perf-arch`, `github-portfolio`, `incident-debugging-prod`, `git-workflows-code-review`, `ci-automation-scripts`) con progreso local sincronizado | `assets/css/*`, `assets/js/detail-page.js`, `data/ecosystem.json` | Navegación directa, SEO (`Course`) |
| `tips/*/index.html` | Presentación | 4 páginas dedicadas SEO/WCAG por Weekly Tip con snippet copiable y navegación | `assets/css/*`, `assets/js/detail-page.js`, `assets/svg/tip-cover-*.svg` | Navegación directa, SEO (`TechArticle`) |
| `sitemap.xml` / `robots.txt` | SEO | Mapa de URLs canónicas y directivas de rastreo para `codelab.jw-solutions.com` | `scripts/build_static_pages.py` | Indexación orgánica |
| `assets/js/detail-page.js` | Lógica | Interactividad segura (0 `innerHTML`) para páginas dedicadas: i18n, menú móvil, acordeón roadmap, progreso local y copia de snippets | `i18n.js`, `dom-safe.js`, `ecosystem.js` | `rutas/*/index.html`, `tips/*/index.html` |
| `assets/js/i18n.js` | Lógica | Motor i18n reactivo en 7 idiomas (`es`, `en`, `pt-BR`, `pt-PT`, `fr`, `de`, `it`) con carga bajo demanda y evento `cls:lang` | `assets/js/locales/*.js`, `data/i18n/*.json` | Todo el sitio (`index.html`, `rutas/*/`, `tips/*/`) |
| `assets/js/api-client.js` | Lógica | Cliente HTTP desacoplado con cookies HttpOnly (`credentials: 'include'`) y CSRF en memoria para `api.jw-solutions.com` | `meta[name="cls-api-base"]` | `assets/js/account-pro.js` |
| `assets/js/account-pro.js` | Lógica | Flujos de cuenta/suscripción, sincronización de avances, Planes Básico/Pro, Certificados verificables y Pagos/Verificación | `dom-safe.js`, `api-client.js`, `i18n.js` | `index.html`, `rutas/*/index.html`, `tips/*/index.html` |
| `assets/js/cover-letter.js` | Lógica | Generador 100% cliente de Carta de Presentación Adaptable (vista previa Free / carta completa Pro en 7 idiomas, 0 PII en repo) | `account-pro.js`, `i18n.js` | `index.html` (`#carta-presentacion`), `rutas/github-portfolio/index.html` |
| `assets/js/incident-lab.js` | Lógica | Laboratorio 100% cliente de Incidentes: Checklist Triaje `<10 min`, Simulador de Crisis (4 escenarios: 1 demo Free + 3 Pro) y Generador de `POSTMORTEM.md` + caso CV/entrevista en 7 idiomas | `dom-safe.js`, `account-pro.js`, `i18n.js` | `rutas/incident-debugging-prod/index.html` |
| `assets/js/git-review-lab.js` | Lógica | Laboratorio 100% cliente de Git & Code Review: Checklist PR/Commits, Simulador de Conflictos/Review (4 escenarios: 1 demo Free + 3 Pro) y Generador Markdown PR + caso CV/entrevista en 7 idiomas | `dom-safe.js`, `account-pro.js`, `i18n.js` | `rutas/git-workflows-code-review/index.html` |
| `assets/js/ci-automation-lab.js` | Lógica | Laboratorio 100% cliente de Scripts & CI: Checklist CI, Simulador de Pipelines (4 escenarios: 1 demo Free + 3 Pro) y Generador YAML/Checklist + caso CV/entrevista en 7 idiomas | `dom-safe.js`, `account-pro.js`, `i18n.js` | `rutas/ci-automation-scripts/index.html` |
| `assets/js/foundation-lab.js` | Lógica | Laboratorio Práctico y Evidencia CV para Rutas Base 01–03 (checklist persistente, desafío Free/Pro y viñeta CV copiable en 7 idiomas) | `dom-safe.js`, `account-pro.js`, `i18n.js` | `rutas/web-clean-code/index.html`, `rutas/js-modern-debug/index.html`, `rutas/quality-perf-arch/index.html` |
| `assets/js/disclosure.js` | Lógica | Controlador centralizado de divulgación progresiva WCAG 2.2 AA (`aria-expanded="false"`, `hidden`, etiquetas dinámicas en 7 idiomas y auto-apertura por hash URL) | `i18n.js` | `index.html`, `rutas/*/index.html`, `tips/*/index.html`, `tips.js` |
| `assets/js/locales/*.js` | Datos i18n | 7 diccionarios planos de interfaz con paridad 1:1 de claves | — | `assets/js/i18n.js` |
| `data/i18n/*.json` | Datos i18n | 6 paquetes JSON bajo demanda (`en`, `pt-BR`, `pt-PT`, `fr`, `de`, `it`) para rutas, tips y ecosistema | — | `paths.js`, `tips.js`, `ecosystem.js`, `detail-page.js` |
| `config/features-matrix.json` | Configuración | Matriz de capacidades en modo `hybrid-static` aprobado (`PT-04` Opción 1, degradación local segura, `0` nodos `tier: "pay"` en entregables públicos) | — | Gobierno de publicación y puente desacoplado hacia `api.jw-solutions.com` |
| `docs/ARQUITECTURA-AUTH-Y-PRO-P011.md` | Arquitectura | Análisis técnico de viabilidad/reutilización de Auth, Suscripciones y Planes Pro desde `P001` y patrón `P012` | Auditoría `P001`/`P012` | Decisión estratégica de `[J]` |
| `tests/test_mvp_integrity.py` | QA | Pruebas de integridad, header/controles `[hidden]`, `#planes` (CRO/FAQ/4 cols), `#certificados` (modal vista previa y navegación), higiene responsiva/tipografía/HiDPI/SVGs, i18n, `0` códigos `P0xx`, CTA dual, acordeón ARIA, seguridad, exclusión `P014`, WCAG y peso (24 tests) | Todo el repositorio | Validación CI/local |


---

## Actualización Fase 8C (2026-12-07)

| Ruta | Capa | Razón de Ser | Depende de | Impacta a |
| :--- | :--- | :--- | :--- | :--- |
| `data/ecosystem.json` | Datos | Manifiesto de la franja `+ jw-solutions` (ahora `ratecents` / `RateCents`, `JW Code Formatter`) | — | `assets/js/ecosystem.js`, `scripts/build_static_pages.py`, `data/i18n/*.json` |
| `data/i18n/{en,pt-BR,pt-PT,fr,de,it}.json` | i18n | Bloque `ecosystem` con clave `ratecents` (paridad 1:1 con `data/ecosystem.json`) | `data/ecosystem.json` | `assets/js/ecosystem.js` |
| `assets/js/ecosystem.js` | UI / Ecosistema | Renderiza la franja 1×4 con isotipo `¢ ·` para `calculator` | `data/ecosystem.json`, `dom-safe.js` | `index.html`, `rutas/*`, `tips/*` |
| `wrangler.jsonc` / `.assetsignore` | Despliegue | Worker `p011-jw-solutions-codelabstudio` con Static Assets, excluyendo gobierno, pruebas y scripts | — | `wrangler deploy` |
