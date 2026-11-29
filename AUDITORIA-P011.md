# AUDITORIA-P011.md — Auditoría de Origen, Brechas y Aislamiento (`CodeLabStudio`)

- **Proyecto:** `P011-jw-solutions-CodeLabStudio` ("ACADEMIA")
- **Dominio objetivo:** `https://CodeLabStudio.jw-solutions.com/`
- **Ruta local:** `D:\IA_Model\TRAE\Proyectos\P011-jw-solutions-CodeLabStudio`
- **Origen auditado (solo lectura):** `D:\IA_Model\TRAE\Proyectos\P001-jw-solutions-website`
- **Proyectos hermanos verificados (solo lectura):** `P012-jw-solutions-Formatter`, `P013-TasaKambio`
- **Fecha de auditoría:** `2026-11-29`
- **Estado:** ✅ Completada (MVP base listo para despliegue estático ligero)

---

## 1. Resumen de Hallazgos en `P001-jw-solutions-website`

| Área Auditada en `P001` | Ubicación Real en `P001` | Hallazgo Técnico | Decisión para `P011` |
| :--- | :--- | :--- | :--- |
| **Currículo y Rutas de Academia** | `content/code-formatter-academy/paths.json`, `curriculum/`, `achievements.json`, `daily-challenges.json` | Existen 3 rutas (`data-bi`, `web-apis`, `enterprise-cloud`), 7 locales y 10 tecnologías, acopladas a un flujo comercial `free` + `pay` (PayPal) y al editor de `/tools/code-formatter/`. | **Adaptar estructura de datos** a un esquema limpio, agnóstico y 100% libre de nodos `tier: "pay"`, enfocado en rutas pedagógicas tipo `capacitateparaelempleo.org` (mapa de ruta + resultados de aprendizaje). |
| **Herramienta `/tools/code-formatter`** | `tools/code-formatter/index.html`, `assets/css/tools/code-formatter.css`, `assets/js/tools/code-formatter/` | Contiene **3 ocurrencias de `data-cf-commercial`** y **12 ocurrencias de `paypal` / `cf-pro` / `tier: "pay"`**. Es el origen de la futura separación hacia `P012-jw-solutions-Formatter`. | **No copiar código ni markup**; referenciar únicamente como enlace externo limpio en `Explore More jw-solutions` (`https://jw-solutions.com/tools/code-formatter/`). |
| **Vitrina Editorial · Semanal** | `index.html` (L790–947), `styles.css` (L3183+, prefijo `.aa-*`), `DESIGN_SPEC.md`, `content/articles.json` | Arquitectura probada estilo *Android Authority*: cabecera con barra lateral acentuada `4px`, píldoras filtro (`aria-pressed`, `aria-live="polite"`), Bento asimétrico `60%/40%` (Top 3), bloque inferior `65%/35%` (lista numerada `Top Insights` + `aside` sticky) y renderizado DOM sin `innerHTML`. | **Clonar arquitectura y flujo** en la sección `Weekly Tips` (`data/weekly-tips.json` + `assets/js/tips.js`), aplicando tokens propios de `CodeLabStudio` (`.cls-editorial-*`) y miniaturas SVG locales ligeras. |
| **Tips Técnicos de Código** | `content/code-formatter-tips/code-formatter-manifest.json` | Manifiesto JSON escalable con `slug`, `title`, `language`, `category`, `date`. Acoplado al pipeline de sindicación de `P001`. | **Crear manifiesto propio** `data/weekly-tips.json` con lote inicial de 4 tips de ingeniería/código limpio + modal de lectura rápida con snippet copiable. |
| **Calculadora FX (`P013-TasaKambio`)** | `index.html` (`#herramientas` L629–641 y `#modal-tool-fx` / `#fx-calc` L1225+) | Funciona como modal en `P001` (`https://jw-solutions.com/#calculadora`) consultando `ve.dolarapi.com`. La carpeta `P013-TasaKambio` existe vacía en local. | **Referenciar coherentemente** en `Explore More jw-solutions` apuntando a `https://jw-solutions.com/#calculadora` hasta que `P013` publique su subdominio propio. |
| **Identidad Visual y Marca** | `DESIGN_SPEC.md` (`#0B0E12` + `#FBB200` Dark Gold B2B) | Identidad corporativa de consultoría B2B de `jw-solutions.com`. No existía Manual de Marca ni recursos gráficos propios para `CodeLabStudio`. | **Crear desde cero** en `brand/MANUAL-DE-MARCA.md` y `assets/svg/` (paleta *Studio Slate + Electric Cyan + Academic Amber*, tipografía técnica y 7 activos SVG ligeros). |

---

## 2. Matriz de Reutilización vs. Creación desde Cero

| Componente | Estrategia | Origen / Destino en `P011` |
| :--- | :--- | :--- |
| Principios CSP y DOM seguro (0 `innerHTML`, 0 `style=` inline) | **Reutilizado** | `index.html`, `assets/js/dom-safe.js`, `assets/js/paths.js`, `assets/js/tips.js` |
| Arquitectura de Vitrina Editorial (Bento 60/40 + Lista numerada + Filtros accesibles) | **Clonado y Adaptado** | `index.html` (`#weekly-tips`), `assets/css/components.css`, `assets/js/tips.js`, `data/weekly-tips.json` |
| Modelo de datos de Rutas de Aprendizaje (inspirado en `paths.json` y `capacitateparaelempleo.org`) | **Rediseñado y Escalado** | `data/learning-paths.json`, `assets/js/paths.js` (mapa visual de etapas + competencias + progreso local) |
| Manual de Marca, Tokens CSS y Activos Vectoriales | **Creado desde cero** | `brand/MANUAL-DE-MARCA.md`, `assets/css/tokens.css`, `assets/svg/*.svg` |
| Bloque Footer `Explore More jw-solutions` (estilo `daxformatter.com`) | **Creado desde cero** | `data/ecosystem.json`, `assets/js/ecosystem.js`, `index.html` (`#footer`) |
| Tríada Documental y Suite de Pruebas `pytest` | **Creado desde cero** | `docs/PlanDeTrabajo.md`, `docs/pendientes.md`, `docs/MapaDelProyecto.md`, `tests/test_mvp_integrity.py` |

---

## 3. Verificación Explícita de Aislamiento, Seguridad y Restricciones

1. **Exclusión total de `P014-SeguBot`:** ✅ Confirmado. No se modificó ningún archivo de `P014-SeguBot` ni se incluyó mención o enlace alguno en `Explore More jw-solutions`, JSONs, HTML, CSS o JS.
2. **Limpieza de fugas comerciales (`pay`, `data-cf-commercial`):** ✅ Confirmado. A diferencia de `P001/tools/code-formatter/index.html` (donde se auditaron 3 atributos `data-cf-commercial` y 12 referencias comerciales/PayPal), `P011` tiene **0 ocurrencias** de `data-cf-commercial`, `paypal`, `tier: "pay"` o pasarelas de cobro.
3. **Cero secretos, credenciales o PII:** ✅ Confirmado. Sin claves API, sin correos personales ni listas de suscriptores, sin `.env` rastreados.
4. **Ahorro de recursos para VPS compartido (`107.172.159.114`, `MemoryMax=768M`):** ✅ Confirmado. Proyecto 100% estático (HTML5 + CSS3 + ES Modules vanilla + SVGs vectoriales), sin backend propio, sin procesos residentes en memoria y con peso total de assets muy inferior a 250 KB.
5. **Accesibilidad WCAG 2.2 AA:** ✅ Confirmado. Contraste validado >= 4.5:1 en texto normal y >= 3:1 en elementos UI, skip-link, landmarks semánticos, navegación completa por teclado, foco visible (`:focus-visible`), `aria-pressed`, `aria-live="polite"` y `prefers-reduced-motion`.

---

## 4. Enlaces Sugeridos hacia `P001-jw-solutions-website` (Solo Documentación — Cero Cambios en `P001`)

Cuando `[J]` autorice un ciclo futuro sobre `P001`, se sugieren las siguientes integraciones no destructivas:
1. Añadir `CodeLabStudio` (`https://CodeLabStudio.jw-solutions.com/`) en la sección `#herramientas` o en el footer de `P001` como la academia oficial independiente del ecosistema.
2. En `/tools/code-formatter/` (o su migración a `P012`), reemplazar el enlace interno de academia por un enlace limpio hacia `https://CodeLabStudio.jw-solutions.com/` una vez configurado el subdominio en DNS/Nginx.
3. Mantener los enlaces de `P012` y `P013` sincronizados en `data/ecosystem.json` de `P011` cuando sus subdominios dedicados entren en producción.
