# Plan de Trabajo — P011-jw-solutions-CodeLabStudio ("ACADEMIA")

- **Proyecto:** `P011-jw-solutions-CodeLabStudio`
- **Dominio:** `https://codelab.jw-solutions.com/`
- **Naturaleza:** Plataforma académica estática (HTML5 + CSS3 modular + JS ES Modules vanilla), cero backend residente para preservar el VPS compartido (`107.172.159.114`, `MemoryMax=768M`).
- **Estándar de Estado:** ✅ Completado | ⚠️ Atención/Duda | ⏳ En Proceso | 🧊 Pausado | ❓ Por Definir | 🔶 NOVEDAD

---

## Mapa de Fases

| Fase | Objetivo | Estado | Entregables Clave |
| :--- | :--- | :---: | :--- |
| **Fase 0 — Auditoría y Gobierno** | Auditar `P001`, `P012`, `P013`; establecer Tríada Documental y aislamiento total de `P014`. | ✅ | `AUDITORIA-P011.md`, `docs/PlanDeTrabajo.md`, `docs/pendientes.md`, `docs/MapaDelProyecto.md`, `.gitignore` |
| **Fase 1 — Identidad y Manual de Marca** | Definir identidad visual propia, tokens CSS WCAG 2.2 AA y activos SVG ligeros. | ✅ | `brand/MANUAL-DE-MARCA.md`, `assets/svg/*.svg`, `assets/css/tokens.css` |
| **Fase 2 — MVP Escalable** | Construir Rutas de Aprendizaje (3 rutas + mapa + objetivos), Vitrina `Weekly Tips` (4 tips) y Footer `Explore More jw-solutions`. | ✅ | `index.html`, `assets/css/*.css`, `assets/js/*.js`, `data/*.json` |
| **Fase 3 — Validación y Calidad** | Ejecutar suite `pytest` de integridad, seguridad (0 fugas/PII/P014), WCAG y presupuesto de peso. | ✅ | `tests/test_mvp_integrity.py` |
| **Fase 4 — Páginas Dedicadas, QA Ampliado y Guía VPS (Ciclo 2)** | Precompilar páginas estáticas por ruta y tip, validar enlaces/SVGs/WCAG y documentar despliegue Nginx/Cloudflare seguro. | ✅ | `scripts/build_static_pages.py`, `rutas/*/index.html`, `tips/*/index.html`, `sitemap.xml`, `robots.txt`, `assets/js/detail-page.js`, `docs/DESPLIEGUE-Y-PREVISUALIZACION.md` |
| **Fase 5 — Pre-Publicación y Hardening Estático (Ciclo 3)** | Verificar enlaces/anclas en páginas anidadas, consolidar Nginx estático sin herencia rota de cabeceras y validar paridad 1:1 de `sitemap.xml`. | ✅ | `deploy/nginx-codelabstudio.conf`, `assets/js/ecosystem.js`, `tests/test_mvp_integrity.py` (10 pruebas) |
| **Fase 6 — Consolidación Release & Plan Integración P001 (Ciclo 4)** | Consolidar entrega lista para producción, documentar plan seguro de enlace desde `P001` sin tocar repos hermanos y validar suite final. | ✅ | `docs/PLAN-INTEGRACION-P001.md`, Tríada Documental cerrada, 10/10 `pytest`, 6/6 `node --check` |
| **Fase 7 — Cierre Técnico, Dominios Definitivos y Push GitHub** | Alinear `https://codelab.jw-solutions.com`, `formatter.jw-solutions.com` y `ratecents.jw-solutions.com`, validar compuertas y subir a `origin/main`. | ✅ | `index.html`, `data/ecosystem.json`, `scripts/build_static_pages.py`, `deploy/nginx-codelabstudio.conf`, push GitHub |

---

## Registro de Avances

- **2026-11-29 (Ciclo 1):** Auditoría completada sobre `P001-jw-solutions-website` (`content/code-formatter-academy/`, `tools/code-formatter/`, Vitrina Editorial `.aa-*`, calculadora `#fx-calc`), creación de `AUDITORIA-P011.md`, Tríada Documental, Manual de Marca, 7 SVGs, MVP estático y 7 pruebas `pytest` en verde.
- **2026-11-29 (Ciclo 2):** Auditoría de coherencia de enlaces y accesibilidad del MVP; creado generador estático sin dependencias (`scripts/build_static_pages.py`) que produce 3 páginas dedicadas de rutas, 4 páginas dedicadas de Weekly Tips, `sitemap.xml` y `robots.txt`; añadido `assets/js/detail-page.js` (progreso local sincronizado + copiar snippet); creada guía `docs/DESPLIEGUE-Y-PREVISUALIZACION.md` y ampliada suite `pytest` (9 pruebas).
- **2026-11-29 (Ciclo 3):** Corregido enlace `data-home-href` en `ecosystem.js` y `build_static_pages.py` para páginas anidadas; consolidado `deploy/nginx-codelabstudio.conf` (100% estático con `map` de `Cache-Control` preservando cabeceras OWASP); ampliada suite `pytest` a 10 pruebas (resolución de todos los enlaces/anclas internos, paridad 1:1 de `sitemap.xml` y hardening Nginx).
- **2026-11-29 (Ciclo 4):** Sin retoques visuales pendientes; documentado plan seguro de enlace en `P001` (`docs/PLAN-INTEGRACION-P001.md`) respetando `DESIGN_SPEC.md` y excluyendo `P014-SeguBot`; verificación final en verde (10/10 `pytest`, 6/6 `node --check`, `183.85 KB`).
