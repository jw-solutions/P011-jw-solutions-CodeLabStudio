# Plan Seguro de Enlace e Integración en `P001-jw-solutions-website`

- **Documento de referencia (solo planificación en `P011` — CERO modificaciones aplicadas a `P001`, `P012`, `P013` o `P014`).**
- **Destino a enlazar:** `https://CodeLabStudio.jw-solutions.com/` (`P011-jw-solutions-CodeLabStudio`)
- **Sitio consumidor futuro:** `D:\IA_Model\TRAE\Proyectos\P001-jw-solutions-website` (`https://jw-solutions.com/`)
- **Fecha:** `2026-11-29`

---

## 1. Respeto Estricto al Contrato de Inmutabilidad de `P001`

Antes de aplicar cualquier enlace en `P001` (cuando `[J]` lo autorice en un ciclo dedicado sobre `P001`), se deben respetar sin excepción las reglas de `P001/DESIGN_SPEC.md`:
1. **Hash CSP intacto:** No tocar el `<script>` inline del `<head>` (`P001/index.html` L39–64).
2. **Cero `style="..."` inline:** Todo estilo debe usar las clases existentes en `P001/styles.css`.
3. **Sistema i18n nativo de `P001`:** Todo texto visible nuevo debe declarar pares explícitos `[data-lang="es"]` y `[data-lang="en"]` (nunca `data-i18n`).
4. **Cero modificaciones destructivas:** Mantener intactos `#fx-calc`, `#modal-tool-fx`, `#modal-tool-code` y todas las subrutas existentes.
5. **Exclusión obligatoria de `P014-SeguBot`:** Prohibido incluir enlaces o menciones a `P014-SeguBot` en bloques del ecosistema mientras no esté activo y comercializable.

---

## 2. Puntos Exactos Recomendados para Enlazar `CodeLabStudio` en `P001`

### Punto A — Sección `#herramientas` (`P001/index.html` L614–671, `.tools-grid`)
Agregar o actualizar una tarjeta de ecosistema para **CodeLabStudio** junto a las herramientas hermanas ya presentes en `P001`:
- **Calculadora de Cambio Monetario (`P013-TasaKambio`):** `P001/index.html` L628–641 (`#modal-tool-fx` / deep link `#calculadora`).
- **Code Formatter (`P012-jw-solutions-Formatter`):** `P001/index.html` L642–657 (`tools/code-formatter/?lang=es` / `?lang=en`).
- **Propuesta de enlace para `CodeLabStudio` (`P011`):**
  - URL: `https://CodeLabStudio.jw-solutions.com/`
  - Atributos obligatorios: `target="_blank" rel="noopener noreferrer"`
  - Copy ES: *"CodeLabStudio — Academia práctica con rutas de aprendizaje estructuradas y Weekly Tips de código limpio."*
  - Copy EN: *"CodeLabStudio — Hands-on academy with structured learning paths and weekly clean-code tips."*
  - Badge: `Academia · Gratis` / `Academy · Free` (sin atributos `data-cf-commercial` ni pasarelas de pago).

### Punto B — Footer `#footer` (`P001/index.html` L1177–1187, `.footer-links`)
Añadir un ítem limpio en la columna de enlaces rápidos (o en un bloque espejo `Explore More jw-solutions` homologado entre `P001`, `P011`, `P012` y `P013`):
- Enlace: `<a href="https://CodeLabStudio.jw-solutions.com/" target="_blank" rel="noopener noreferrer">`
- Texto bilingüe: `CodeLabStudio (Academia)` / `CodeLabStudio (Academy)`
- Sitios permitidos en el bloque de red:
  1. `JW Solutions` (`https://jw-solutions.com/`)
  2. `CodeLabStudio` (`https://CodeLabStudio.jw-solutions.com/`)
  3. `Code Formatter` (`https://jw-solutions.com/tools/code-formatter/` → futuro subdominio `P012`)
  4. `TasaKambio` (`https://jw-solutions.com/#calculadora` → futuro subdominio `P013`)
- **Excluido por política:** `P014-SeguBot`.

### Punto C — Sincronización Futura cuando `P012` y `P013` Publiquen Subdominio Propio
Cuando `P012-jw-solutions-Formatter` o `P013-TasaKambio` salgan a producción con subdominio dedicado:
1. Actualizar únicamente las URLs en `P011/data/ecosystem.json`.
2. Ejecutar `python scripts/build_static_pages.py` en `P011` para regenerar las 7 páginas dedicadas y `sitemap.xml` en un solo paso.
3. Correr `pytest -v tests/test_mvp_integrity.py` antes de subir el release estático al VPS (`107.172.159.114`).
