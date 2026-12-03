# Manual de Marca — CodeLabStudio (`P011-jw-solutions-CodeLabStudio`)

- **Producto:** CodeLabStudio ("ACADEMIA" del ecosistema JW Solutions)
- **Dominio:** `https://codelab.jw-solutions.com/`
- **Versión:** `1.0` (`2026-11-29`)
- **Principio Rector:** Identidad propia, técnica, clara y orientada a la práctica real, manteniendo parentesco armónico con `jw-solutions.com` sin clonar su piel corporativa B2B.

---

## 1. Posicionamiento y Personalidad

- **Qué es CodeLabStudio:** Un laboratorio académico práctico donde desarrolladores y analistas dominan fundamentos sólidos de ingeniería web, código limpio, seguridad defensiva y rendimiento mediante rutas estructuradas paso a paso y tips semanales aplicables en producción.
- **Tono de voz:** Académico-práctico, directo, estructurado y orientado a evidencia. Evita promesas vacías o jerga promocional; prioriza claridad pedagógica, ejemplos verificables y criterios de calidad reales.
- **Relación con `jw-solutions.com`:** `CodeLabStudio` es una propiedad independiente de la familia JW Solutions. Su vínculo se expresa mediante el acento secundario *Studio Amber* (`#F59E0B`), el estándar técnico compartido (seguridad, WCAG 2.2 AA, rendimiento) y el bloque de red `Explore More jw-solutions`.

---

## 2. Sistema Cromático y Tokens CSS (WCAG 2.2 AA Verificado)

### Superficies y Texto (Modo Dark Lab — Base)

| Token CSS | Valor HEX / RGBA | Uso | Contraste vs. Fondo |
| :--- | :--- | :--- | :--- |
| `--cls-bg` | `#0A0F1A` | Fondo principal (*Deep Lab Slate*) | — |
| `--cls-surface` | `#111827` | Tarjetas, paneles y contenedores | — |
| `--cls-surface-elevated` | `#1A2334` | Estados hover, bloques de código, modal | — |
| `--cls-text` | `#F1F5F9` | Texto principal | `16.8:1` (AAA) |
| `--cls-muted` | `#94A3B8` | Metadatos, descripciones secundarias | `6.8:1` sobre `#0A0F1A` / `5.5:1` sobre `#111827` (AA+) |
| `--cls-border` | `rgba(148, 163, 184, 0.22)` | Bordes sutiles y separadores | — |

### Acentos Propios de CodeLabStudio

| Token CSS | Valor HEX | Uso | Contraste |
| :--- | :--- | :--- | :--- |
| `--cls-cyan` | `#22D3EE` | Acento primario (*Electric Lab Cyan*): CTAs, foco, enlaces activos, badges de laboratorio | `11.4:1` sobre `#0A0F1A` (AAA) |
| `--cls-cyan-ink` | `#06131F` | Texto sobre botones `--cls-cyan` | `10.8:1` (AAA) |
| `--cls-amber` | `#F59E0B` | Acento secundario (*Studio Amber*): puente visual con JW Solutions, badges de nivel/semana | `8.9:1` sobre `#0A0F1A` (AAA) |
| `--cls-mint` | `#34D399` | Estado completado, progreso de ruta, validación correcta | `10.5:1` sobre `#0A0F1A` (AAA) |

### Secciones Claras Alternas (`.section--light`)

| Token CSS | Valor HEX | Uso | Contraste |
| :--- | :--- | :--- | :--- |
| `--cls-light-bg` | `#F8FAFC` | Fondo sección clara | — |
| `--cls-light-surface` | `#FFFFFF` | Tarjetas sobre fondo claro | — |
| `--cls-light-text` | `#0F172A` | Texto principal sobre claro | `17.4:1` (AAA) |
| `--cls-light-muted` | `#475569` | Texto secundario sobre claro | `7.1:1` (AAA) |
| `--cls-light-accent` | `#0369A1` | Enlaces y acentos sobre fondo claro (nunca usar `#22D3EE` como texto sobre blanco) | `6.1:1` (AA+) |

---

## 3. Tipografía

- **Títulos y encabezados (`--cls-font-heading`):** `'Space Grotesk', system-ui, -apple-system, 'Segoe UI', sans-serif` — geometría técnica y limpia para títulos de rutas y etapas.
- **Cuerpo de lectura (`--cls-font-body`):** `'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif` — máxima legibilidad en párrafos y listas de competencias.
- **Código y etiquetas de módulo (`--cls-font-mono`):** `'JetBrains Mono', ui-monospace, 'Cascadia Code', Consolas, monospace` — bloques de código, numeración `RUTA-01`, `W01` y badges técnicos.
- **Regla de rendimiento:** Las fuentes web se cargan de forma opcional/no bloqueante con `display=swap`; si el entorno bloquea fuentes externas, el stack del sistema mantiene la jerarquía intacta sin saltos de layout.

---

## 4. Logotipo y Recursos Gráficos (`assets/svg/`)

Todos los recursos gráficos del MVP son **SVG vectoriales puros** (sin scripts embebidos, sin bitmaps pesados, < 3 KB cada uno):

| Archivo | Propósito | Dimensiones / Ratio |
| :--- | :--- | :--- |
| `assets/svg/logo-codelabstudio.svg` | Logotipo horizontal (isotipo *squircle* neón `</>` con borde cian biselado + wordmark `CodeLabStudio`) | `232×36` |
| `assets/svg/favicon.svg` | Isotipo cuadrado *squircle* neón para pestañas y marcadores | `32×32` |
| `assets/img/apple-touch-icon.png` | Icono raster optimizado (`28 KB`, sin EXIF) para iOS y accesos directos | `180×180` |
| `assets/svg/hero-lab-grid.svg` | Ilustración vectorial del laboratorio de rutas y progresión | `560×380` |
| `assets/svg/tip-cover-security.svg` | Portada 16:9 para tip de Seguridad / DOM seguro | `1200×675` (viewBox) |
| `assets/svg/tip-cover-css.svg` | Portada 16:9 para tip de CSS Tokens y WCAG 2.2 AA | `1200×675` (viewBox) |
| `assets/svg/tip-cover-js.svg` | Portada 16:9 para tip de JavaScript ES Modules | `1200×675` (viewBox) |
| `assets/svg/tip-cover-perf.svg` | Portada 16:9 para tip de Rendimiento y Checklist VPS | `1200×675` (viewBox) |

---

## 5. Reglas de Uso (Do's & Don'ts)

### Sí hacer (Do)
- Usar `--cls-cyan` (`#22D3EE`) únicamente sobre fondos oscuros (`#0A0F1A` / `#111827`) y `--cls-light-accent` (`#0369A1`) sobre fondos claros (`#F8FAFC` / `#FFFFFF`).
- Mantener margen libre mínimo de `8px` alrededor del isotipo en headers y footers.
- Respetar el foco visible (`outline: 3px solid var(--cls-cyan); outline-offset: 2px;`) en todo elemento interactivo.

### No hacer (Don't)
- No reutilizar la paleta Dark Gold B2B de `P001` como color primario en `CodeLabStudio`.
- No incrustar iconos o badges comerciales (`Pro`, `PayPal`, `data-cf-commercial`) ni mezclar marcas ajenas al ecosistema activo.
- No subir imágenes rasterizadas sin optimizar (PNG/JPG > 100 KB) que penalicen el ancho de banda o el VPS compartido (`MemoryMax=768M`).
