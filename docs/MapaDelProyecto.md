# Mapa del Proyecto — P011-jw-solutions-CodeLabStudio

- **Actualizado:** `2026-11-29`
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
| `assets/css/base.css` | Estilos | Reset accesible, tipografía, utilidades WCAG (`skip-link`, `sr-only`, `focus-visible`) | `tokens.css` | `index.html` |
| `assets/css/components.css` | Estilos | Header, Hero, Rutas/Roadmap, Vitrina `Weekly Tips`, Modal y Footer `Explore More` | `tokens.css`, `base.css` | `index.html` |
| `assets/svg/logo-codelabstudio.svg` | Gráficos | Logotipo oficial horizontal de `CodeLabStudio` | `brand/MANUAL-DE-MARCA.md` | `index.html` (header/footer) |
| `assets/svg/favicon.svg` | Gráficos | Isotipo cuadrado para pestaña del navegador | `brand/MANUAL-DE-MARCA.md` | `index.html` (`<link rel="icon">`) |
| `assets/svg/hero-lab-grid.svg` | Gráficos | Ilustración vectorial ligera del laboratorio de rutas | `brand/MANUAL-DE-MARCA.md` | `index.html` (`#inicio`) |
| `assets/svg/tip-cover-*.svg` | Gráficos | 4 portadas 16:9 vectoriales ligeras para los `Weekly Tips` | `brand/MANUAL-DE-MARCA.md` | `data/weekly-tips.json`, `assets/js/tips.js` |
| `data/learning-paths.json` | Datos | Catálogo escalable de rutas de aprendizaje (mapa de ruta + objetivos) | — | `assets/js/paths.js` |
| `data/weekly-tips.json` | Datos | Catálogo escalable de `Weekly Tips` (bento + lista numerada + snippet) | `assets/svg/tip-cover-*.svg` | `assets/js/tips.js` |
| `data/ecosystem.json` | Datos | Catálogo de sitios para `Explore More jw-solutions` (sin `P014`) | — | `assets/js/ecosystem.js` |
| `assets/js/dom-safe.js` | Lógica | Utilidades DOM seguras (`el()`, sanitización de URLs, 0 `innerHTML`) | — | `paths.js`, `tips.js`, `ecosystem.js` |
| `assets/js/paths.js` | Lógica | Renderizado de Rutas, mapa de etapas interactivo y progreso local (`localStorage`) | `dom-safe.js`, `data/learning-paths.json` | `index.html` (`#rutas`) |
| `assets/js/tips.js` | Lógica | Vitrina Editorial `Weekly Tips` (filtros `aria-pressed`, bento, top list, modal accesible) | `dom-safe.js`, `data/weekly-tips.json` | `index.html` (`#weekly-tips`) |
| `assets/js/ecosystem.js` | Lógica | Renderizado del bloque `Explore More jw-solutions` en el footer | `dom-safe.js`, `data/ecosystem.json` | `index.html` (`#ecosystem-network`) |
| `assets/js/main.js` | Lógica | Orquestador principal, menú móvil accesible y carga paralela de módulos | `paths.js`, `tips.js`, `ecosystem.js` | `index.html` |
| `docs/DESPLIEGUE-Y-PREVISUALIZACION.md` | Operación | Guía de previsualización local, Nginx estático y Cloudflare para VPS `107.172.159.114` | `deploy/nginx-codelabstudio.conf` | Publicación en producción sin impacto en `segubot.service` |
| `docs/PLAN-INTEGRACION-P001.md` | Integración | Plan seguro (solo documentación) para enlazar `CodeLabStudio` desde `P001` respetando `DESIGN_SPEC.md` | `AUDITORIA-P011.md`, `data/ecosystem.json` | Futuro ciclo autorizado sobre `P001` |
| `deploy/nginx-codelabstudio.conf` | Infraestructura | Bloque Nginx 100% estático con `map` de `Cache-Control` y cabeceras OWASP (0 backend) | — | VPS `107.172.159.114` (`CodeLabStudio.jw-solutions.com`) |
| `scripts/build_static_pages.py` | Generador | Compilador estático Python (0 deps) de `rutas/*/index.html`, `tips/*/index.html`, `sitemap.xml` y `robots.txt` | `data/*.json` | `rutas/`, `tips/`, `sitemap.xml`, `robots.txt` |
| `rutas/*/index.html` | Presentación | 3 páginas dedicadas SEO/WCAG por ruta de aprendizaje con progreso local sincronizado | `assets/css/*`, `assets/js/detail-page.js`, `data/ecosystem.json` | Navegación directa, SEO (`Course`) |
| `tips/*/index.html` | Presentación | 4 páginas dedicadas SEO/WCAG por Weekly Tip con snippet copiable y navegación | `assets/css/*`, `assets/js/detail-page.js`, `assets/svg/tip-cover-*.svg` | Navegación directa, SEO (`TechArticle`) |
| `sitemap.xml` / `robots.txt` | SEO | Mapa de URLs canónicas y directivas de rastreo para `CodeLabStudio.jw-solutions.com` | `scripts/build_static_pages.py` | Indexación orgánica |
| `assets/js/detail-page.js` | Lógica | Interactividad segura (0 `innerHTML`) para páginas dedicadas: menú móvil, progreso local y copia de snippets | `ecosystem.js` | `rutas/*/index.html`, `tips/*/index.html` |
| `tests/test_mvp_integrity.py` | QA | Pruebas `pytest` de integridad, SVGs, páginas dedicadas, seguridad, exclusión `P014`, WCAG y peso | Todo el repositorio | Validación CI/local |
