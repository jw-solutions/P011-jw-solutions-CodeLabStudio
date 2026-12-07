"""Suite de integridad, seguridad, accesibilidad, i18n y rendimiento para P011-CodeLabStudio."""

from __future__ import annotations

import json
import re
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE_ORIGIN = "https://codelab.jw-solutions.com"
SUPPORTED_LANGS = ("es", "en", "pt-BR", "pt-PT", "fr", "de", "it")
DELIVERABLE_DIRS = [ROOT / "assets", ROOT / "data", ROOT / "rutas", ROOT / "tips"]
DELIVERABLE_FILES = [ROOT / "index.html", ROOT / "sitemap.xml", ROOT / "robots.txt"]


def _iter_deliverable_files() -> list[Path]:
    files = [p for p in DELIVERABLE_FILES if p.is_file()]
    for folder in DELIVERABLE_DIRS:
        if folder.exists():
            files.extend(p for p in folder.rglob("*") if p.is_file())
    return files


def _iter_html_files() -> list[Path]:
    return [p for p in _iter_deliverable_files() if p.suffix.lower() == ".html"]


def _extract_js_locale_keys(js_text: str) -> set[str]:
    return set(re.findall(r"^\s+([a-zA-Z0-9_]+)\s*:", js_text, flags=re.MULTILINE))


def test_required_deliverables_and_triad_exist() -> None:
    expected = [
        "AUDITORIA-P011.md",
        "docs/PlanDeTrabajo.md",
        "docs/pendientes.md",
        "docs/MapaDelProyecto.md",
        "docs/DESPLIEGUE-Y-PREVISUALIZACION.md",
        "docs/ARQUITECTURA-AUTH-Y-PRO-P011.md",
        "config/features-matrix.json",
        "deploy/nginx-codelabstudio.conf",
        "brand/MANUAL-DE-MARCA.md",
        "scripts/build_static_pages.py",
        "index.html",
        "sitemap.xml",
        "robots.txt",
        "assets/css/tokens.css",
        "assets/css/base.css",
        "assets/css/components.css",
        "assets/css/seasonal-ambient.css",
        "assets/js/dom-safe.js",
        "assets/js/i18n.js",
        "assets/js/api-client.js",
        "assets/js/account-pro.js",
        "assets/js/cover-letter.js",
        "assets/js/incident-lab.js",
        "assets/js/git-review-lab.js",
        "assets/js/ci-automation-lab.js",
        "assets/js/foundation-lab.js",
        "assets/js/disclosure.js",
        "assets/js/paths.js",
        "assets/js/tips.js",
        "assets/js/ecosystem.js",
        "assets/js/detail-page.js",
        "assets/js/seasonal-ambient.js",
        "assets/js/main.js",
        "assets/svg/logo-codelabstudio.svg",
        "assets/svg/favicon.svg",
        "assets/svg/hero-lab-grid.svg",
        "assets/img/apple-touch-icon.png",
        "data/learning-paths.json",
        "data/weekly-tips.json",
        "data/ecosystem.json",
    ]
    for code in SUPPORTED_LANGS:
        expected.append(f"assets/js/locales/{code}.js")
    for code in SUPPORTED_LANGS[1:]:
        expected.append(f"data/i18n/{code}.json")
    missing = [rel for rel in expected if not (ROOT / rel).is_file()]
    assert not missing, f"Archivos obligatorios faltantes: {missing}"


def test_learning_paths_schema_and_dedicated_pages() -> None:
    doc = json.loads((ROOT / "data" / "learning-paths.json").read_text(encoding="utf-8"))
    paths = doc.get("paths", [])
    assert len(paths) >= 7, "Se requieren al menos 7 rutas de aprendizaje."
    path_ids = {p.get("id") for p in paths}
    for required_pid in (
        "github-portfolio",
        "incident-debugging-prod",
        "git-workflows-code-review",
        "ci-automation-scripts",
    ):
        assert required_pid in path_ids, f"Falta la ruta {required_pid} en data/learning-paths.json."
    for path in paths:
        assert path.get("id") and path.get("slug") == path.get("id") and path.get("code") and path.get("title") and path.get("summary")
        assert isinstance(path.get("estimatedHours"), (int, float)) and path["estimatedHours"] > 0
        outcomes = path.get("learningOutcomes", [])
        roadmap = path.get("roadmap", [])
        assert len(outcomes) >= 3, f"Ruta {path['id']} debe detallar competencias claras."
        assert len(roadmap) >= 4, f"Ruta {path['id']} debe incluir un mapa de ruta de 4 etapas."
        for stage in roadmap:
            assert stage.get("id") and stage.get("step") and stage.get("title") and stage.get("deliverable")
            assert stage.get("tier") in ("free", "pro"), f"Etapa {stage.get('id')} sin tier explícito"
        if path["id"] in ("web-clean-code", "js-modern-debug", "quality-perf-arch"):
            tiers = [s.get("tier") for s in roadmap]
            assert tiers == ["free", "free", "free", "free"], (
                f"{path['id']} debe mantener etapas base ['free', 'free', 'free', 'free'], obtenido={tiers}"
            )
        if path["id"] in (
            "github-portfolio",
            "incident-debugging-prod",
            "git-workflows-code-review",
            "ci-automation-scripts",
        ):
            tiers = [s.get("tier") for s in roadmap]
            assert tiers == ["free", "free", "pro", "pro"], (
                f"{path['id']} debe tener etapas ['free', 'free', 'pro', 'pro'], obtenido={tiers}"
            )
        dedicated = ROOT / "rutas" / path["id"] / "index.html"
        assert dedicated.is_file(), f"Falta página dedicada para ruta: {dedicated}"


def test_weekly_tips_schema_assets_and_dedicated_pages() -> None:
    doc = json.loads((ROOT / "data" / "weekly-tips.json").read_text(encoding="utf-8"))
    tips = doc.get("tips", [])
    assert 3 <= len(tips) <= 10, "Se requieren de 3 a 4 Weekly Tips base."
    for tip in tips:
        assert tip.get("slug") and tip.get("week") and tip.get("title") and tip.get("category")
        assert tip.get("date") and tip.get("excerpt") and tip.get("codeSnippet") and tip.get("takeaway")
        cover_path = ROOT / tip["cover"]
        assert cover_path.is_file(), f"Portada SVG faltante: {tip['cover']}"
        dedicated = ROOT / "tips" / tip["slug"] / "index.html"
        assert dedicated.is_file(), f"Falta página dedicada para tip: {dedicated}"


def test_all_internal_links_assets_and_anchors_resolve() -> None:
    ref_re = re.compile(r'(?:src|href|data-manifest|data-home-href)="([^"]+)"')
    id_re = re.compile(r'\bid="([^"]+)"')
    html_files = _iter_html_files()
    assert len(html_files) >= 8, "Deben existir index.html + 3 rutas + 4 tips."

    ids_by_file: dict[Path, set[str]] = {
        f.resolve(): set(id_re.findall(f.read_text(encoding="utf-8")))
        for f in html_files
    }

    for html_file in html_files:
        text = html_file.read_text(encoding="utf-8")
        refs = ref_re.findall(text)
        assert refs, f"{html_file.relative_to(ROOT)} no contiene referencias."
        for raw_ref in refs:
            if raw_ref.startswith(("https://", "http://", "mailto:", "tel:", "data:")):
                continue

            path_part, _, fragment = raw_ref.partition("#")
            if not path_part:
                target_file = html_file.resolve()
            else:
                candidate = (html_file.parent / path_part).resolve()
                if candidate.is_dir():
                    target_file = (candidate / "index.html").resolve()
                else:
                    target_file = candidate

            assert target_file.is_file(), (
                f"Enlace interno roto '{raw_ref}' en {html_file.relative_to(ROOT)}"
            )
            if fragment and target_file.suffix.lower() == ".html":
                target_ids = ids_by_file.get(target_file, set())
                assert fragment in target_ids, (
                    f"Ancla '#{fragment}' inexistente en {target_file.relative_to(ROOT)} "
                    f"(referenciada desde {html_file.relative_to(ROOT)})"
                )


def test_ecosystem_footer_consistency_and_excludes_p014_segubot() -> None:
    doc = json.loads((ROOT / "data" / "ecosystem.json").read_text(encoding="utf-8"))
    assert doc.get("heading") == "+ jw-solutions"
    sites = doc.get("sites", [])
    assert len(sites) == 4
    serialized = json.dumps(doc).lower()
    assert "segubot" not in serialized
    assert "p014" not in serialized
    urls = {s["url"] for s in sites}
    assert "https://jw-solutions.com/" in urls
    assert "https://formatter.jw-solutions.com/" in urls
    assert "https://ratecents.jw-solutions.com/" in urls
    assert f"{SITE_ORIGIN}/" in urls


def test_zero_internal_project_codes_in_public_deliverables() -> None:
    code_re = re.compile(r"\bP0\d{2}\b", re.IGNORECASE)
    binary_exts = {".png", ".jpg", ".jpeg", ".webp", ".ico"}
    for file_path in _iter_deliverable_files():
        if file_path.suffix.lower() in binary_exts:
            continue
        content = file_path.read_text(encoding="utf-8")
        match = code_re.search(content)
        assert match is None, (
            f"Código interno de proyecto '{match.group(0)}' expuesto en {file_path.relative_to(ROOT)}"
        )


def test_zero_commercial_leaks_p014_or_secrets_in_deliverables() -> None:
    forbidden_patterns = [
        r"data-cf-commercial",
        r"segubot",
        r"\bp014\b",
        r"tier[\"']?\s*:\s*[\"']pay[\"']",
        r"188552430|JW_Sol",
        r"sk_live_|AIza[0-9A-Za-z\-_]{35}|ghp_[0-9A-Za-z]{36}",
        r"[a-zA-Z0-9._%+-]+@(?!example\.com)[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}",
    ]
    combined = re.compile("|".join(forbidden_patterns), re.IGNORECASE)
    binary_exts = {".png", ".jpg", ".jpeg", ".webp", ".ico"}
    for file_path in _iter_deliverable_files():
        if file_path.suffix.lower() in binary_exts:
            continue
        content = file_path.read_text(encoding="utf-8")
        match = combined.search(content)
        assert match is None, f"Patrón prohibido '{match.group(0)}' en {file_path.relative_to(ROOT)}"


def test_i18n_seven_locales_parity_and_content_bundles() -> None:
    es_keys = _extract_js_locale_keys((ROOT / "assets" / "js" / "locales" / "es.js").read_text(encoding="utf-8"))
    assert len(es_keys) >= 60, "Diccionario base es.js demasiado pequeño."
    for code in SUPPORTED_LANGS[1:]:
        locale_path = ROOT / "assets" / "js" / "locales" / f"{code}.js"
        keys = _extract_js_locale_keys(locale_path.read_text(encoding="utf-8"))
        assert keys == es_keys, (
            f"Desalineación de claves en {locale_path.name}: "
            f"faltan={es_keys - keys}, sobran={keys - es_keys}"
        )

    base_paths = {p["id"] for p in json.loads((ROOT / "data" / "learning-paths.json").read_text(encoding="utf-8"))["paths"]}
    base_tips = {t["slug"] for t in json.loads((ROOT / "data" / "weekly-tips.json").read_text(encoding="utf-8"))["tips"]}
    base_sites = {s["id"] for s in json.loads((ROOT / "data" / "ecosystem.json").read_text(encoding="utf-8"))["sites"]}

    for code in SUPPORTED_LANGS[1:]:
        bundle = json.loads((ROOT / "data" / "i18n" / f"{code}.json").read_text(encoding="utf-8"))
        assert bundle.get("lang") == code
        assert set(bundle.get("paths", {}).keys()) == base_paths, f"Rutas incompletas en data/i18n/{code}.json"
        assert set(bundle.get("tips", {}).keys()) == base_tips, f"Tips incompletos en data/i18n/{code}.json"
        assert set(bundle.get("ecosystem", {}).keys()) == base_sites, f"Ecosystem incompleto en data/i18n/{code}.json"


def test_zero_innerhtml_in_js_and_wcag_csp_on_all_html_pages() -> None:
    for js_file in (ROOT / "assets" / "js").rglob("*.js"):
        source = js_file.read_text(encoding="utf-8")
        assert ".innerHTML" not in source, f"Uso prohibido de innerHTML en {js_file.relative_to(ROOT)}"

    csp_re = re.compile(r'<meta http-equiv="Content-Security-Policy" content="([^"]+)">')
    index_html = (ROOT / "index.html").read_text(encoding="utf-8")
    index_csp_match = csp_re.search(index_html)
    assert index_csp_match, "Falta meta CSP en index.html"
    expected_csp = index_csp_match.group(1)

    headers_text = (ROOT / "_headers").read_text(encoding="utf-8")
    assert f"Content-Security-Policy: {expected_csp}; frame-ancestors 'none'" in headers_text, (
        "Desalineación CSP 1:1 en _headers"
    )
    nginx_text = (ROOT / "deploy" / "nginx-codelabstudio.conf").read_text(encoding="utf-8")
    assert f'add_header Content-Security-Policy "{expected_csp}; frame-ancestors \'none\'" always;' in nginx_text, (
        "Desalineación CSP 1:1 en deploy/nginx-codelabstudio.conf"
    )

    for html_file in _iter_html_files():
        html_text = html_file.read_text(encoding="utf-8")
        rel = html_file.relative_to(ROOT)
        assert 'style="' not in html_text.lower(), f"Estilos inline prohibidos en {rel}"
        csp_match = csp_re.search(html_text)
        assert csp_match and csp_match.group(1) == expected_csp, f"Desalineación CSP en {rel}"
        assert '<html lang="es"' in html_text, f"Falta lang='es' en {rel}"
        assert 'class="skip-link"' in html_text, f"Falta skip-link en {rel}"
        assert 'rel="canonical" href="https://codelab.jw-solutions.com/' in html_text, f"Canonical incorrecto en {rel}"
        for code in SUPPORTED_LANGS:
            assert f'hreflang="{code}"' in html_text, f"Falta hreflang='{code}' en {rel}"
        assert 'hreflang="x-default"' in html_text, f"Falta hreflang='x-default' en {rel}"
        assert 'id="cls-ui-lang"' in html_text, f"Falta selector de idioma #cls-ui-lang en {rel}"
        assert 'property="og:url" content="https://codelab.jw-solutions.com/' in html_text, f"og:url incorrecto en {rel}"
        assert 'aria-live="polite"' in html_text, f"Falta región aria-live en {rel}"
        assert 'class="network-plus"' in html_text and 'class="network-brand">jw-solutions</span>' in html_text, (
            f"Falta cabecera '+ jw-solutions' en {rel}"
        )
        assert "Explore More jw-solutions" not in html_text, f"Texto legado 'Explore More' aún presente en {rel}"
        assert ">© 2026 CodeLabStudio</p>" in html_text, f"Footer exacto '© 2026 CodeLabStudio' faltante en {rel}"
        assert "Arquitectura estática ligera y accesible" not in html_text, f"Footer largo legado aún presente en {rel}"
        if html_file.name == "index.html" and html_file.parent != ROOT:
            assert 'aria-label="Ruta de navegación"' in html_text, f"Falta breadcrumb en {rel}"
            assert "../../index.html" in html_text, f"Falta enlace de retorno al inicio en {rel}"
            assert 'data-home-href="../../index.html"' in html_text, (
                f"Falta data-home-href correcto en {rel}"
            )


def test_routes_have_direct_navigation_and_accessible_roadmap_accordion() -> None:
    index_html = (ROOT / "index.html").read_text(encoding="utf-8")
    assert 'id="paths-grid"' in index_html, "Falta #paths-grid en index.html"
    assert 'id="path-detail"' not in index_html, "Panel inline redundante #path-detail debe estar eliminado en index.html"
    assert index_html.count('class="path-card"') == 7, "index.html debe incluir 7 enlaces directos .path-card"

    paths_js = (ROOT / "assets" / "js" / "paths.js").read_text(encoding="utf-8")
    assert "rutas/${encodeURIComponent(slug)}/index.html" in paths_js, "paths.js debe enlazar directo a rutas/<slug>/index.html"
    assert "cls:progress-changed" in paths_js, "paths.js debe sincronizar progreso ante cls:progress-changed"
    assert "explorePathCta" in paths_js, "paths.js debe mostrar CTA traducible explorePathCta"

    for route_html in (ROOT / "rutas").glob("*/index.html"):
        text = route_html.read_text(encoding="utf-8")
        rel = route_html.relative_to(ROOT)
        assert text.count("Practicar código en Code Formatter ↗") == 2, (
            f"{rel} debe incluir el botón 'Practicar código en Code Formatter ↗' tras Progreso local y al final."
        )
        assert 'id="roadmap-toggle-btn"' in text, f"Falta botón acordeón en {rel}"
        assert 'aria-expanded="false"' in text and 'aria-controls="roadmap-panel-content"' in text, (
            f"Faltan atributos ARIA del acordeón recogido por defecto en {rel}"
        )


def test_progressive_disclosure_collapsed_by_default_and_valid_aria_controls() -> None:
    btn_re = re.compile(r"<button\b[^>]*data-disclosure-toggle[^>]*>", re.IGNORECASE)
    ctrl_re = re.compile(r'aria-controls="([^"]+)"')
    id_re = re.compile(r'\bid="([^"]+)"')

    index_html = (ROOT / "index.html").read_text(encoding="utf-8")
    for expected_panel in (
        "weekly-tips-panel",
        "plans-compare-panel",
        "plans-faq-panel",
        "certs-list-panel",
        "cover-home-panel",
    ):
        assert f'aria-controls="{expected_panel}"' in index_html, f"Falta control disclosure '{expected_panel}' en index.html"
        assert f'id="{expected_panel}" hidden' in index_html, f"Panel '{expected_panel}' debe iniciar hidden en index.html"
    assert "ecosystem-network-panel" not in index_html, "El footer + jw-solutions no debe usar panel colapsable."

    for html_file in _iter_html_files():
        txt = html_file.read_text(encoding="utf-8")
        rel = html_file.relative_to(ROOT)
        ids = set(id_re.findall(txt))
        buttons = btn_re.findall(txt)
        if html_file == ROOT / "index.html" or (ROOT / "rutas") in html_file.parents:
            assert buttons, f"{rel} debe incluir al menos un control [data-disclosure-toggle]"
        for btn_tag in buttons:
            assert 'aria-expanded="false"' in btn_tag, f"Botón disclosure debe iniciar aria-expanded='false' en {rel}"
            m = ctrl_re.search(btn_tag)
            assert m and m.group(1) in ids, f"aria-controls inválido en {rel}: {btn_tag}"
            panel_id = m.group(1)
            assert f'id="{panel_id}" hidden' in txt, f"Panel '#{panel_id}' debe iniciar con atributo hidden en {rel}"
        assert 'class="ecosystem-strip"' in txt and 'id="ecosystem-strip"' in txt, (
            f"Falta franja .ecosystem-strip en {rel}"
        )
        assert 'class="eco-item is-current"' in txt and 'aria-current="page"' in txt, (
            f"Falta marcado .is-current / aria-current='page' en {rel}"
        )
        assert 'role="tooltip"' in txt, f"Falta tooltip accesible en footer de {rel}"

    disclosure_js = (ROOT / "assets" / "js" / "disclosure.js").read_text(encoding="utf-8")
    assert "hashchange" in disclosure_js and "cls:lang" in disclosure_js and "openDisclosureForHash" in disclosure_js
    tips_js = (ROOT / "assets" / "js" / "tips.js").read_text(encoding="utf-8")
    assert "setDisclosureOpen('weekly-tips-panel', true)" in tips_js


def test_features_matrix_and_account_pro_capabilities() -> None:
    matrix = json.loads((ROOT / "config" / "features-matrix.json").read_text(encoding="utf-8"))
    assert matrix.get("mode") == "hybrid-static"
    assert matrix.get("api_base_default") == "https://api.jw-solutions.com"
    feature_ids = {f.get("id") for f in matrix.get("features", []) if f.get("active")}
    for required_id in (
        "accounts_and_progress_sync",
        "plans_basic_and_pro",
        "certificates_verifiable",
        "payments_and_verification",
        "github_portfolio_base",
        "github_portfolio_pro_and_cover_letter",
        "incident_debugging_base",
        "incident_debugging_pro_lab_and_postmortem",
        "git_workflows_base",
        "git_workflows_pro_review_lab",
        "ci_automation_base",
        "ci_automation_pro_pipeline_lab",
        "foundation_paths_interactive_lab",
    ):
        assert required_id in feature_ids, f"Falta capacidad activa '{required_id}' en features-matrix.json"

    index_html = (ROOT / "index.html").read_text(encoding="utf-8")
    for marker in (
        'name="cls-api-base"',
        'id="cls-btn-account"',
        'id="cls-auth-modal"',
        'id="planes"',
        'id="certificados"',
        'id="cls-cert-verify-form"',
        'id="carta-presentacion"',
        'id="cls-cover-form"',
        'id="cls-cover-output"',
        'id="cls-cover-copy"',
        'id="cls-pro-modal"',
        'id="cls-tx-report-form"',
    ):
        assert marker in index_html, f"Falta componente '{marker}' en index.html"

    gh_html = (ROOT / "rutas" / "github-portfolio" / "index.html").read_text(encoding="utf-8")
    for marker in (
        'stage-tier-badge--free',
        'stage-tier-badge--pro',
        'id="carta-presentacion"',
        'id="cls-cover-form"',
        'id="cls-cover-output"',
    ):
        assert marker in gh_html, f"Falta componente '{marker}' en rutas/github-portfolio/index.html"

    inc_html = (ROOT / "rutas" / "incident-debugging-prod" / "index.html").read_text(encoding="utf-8")
    for marker in (
        'stage-tier-badge--free',
        'stage-tier-badge--pro',
        'id="incident-simulator"',
        'id="inc-triage-list"',
        'id="inc-sim-tabs"',
        'id="inc-sim-stage"',
        'id="postmortem-generator"',
        'id="cls-pm-form"',
        'for="inc-pm-system"',
        'for="inc-pm-rootcause"',
        'id="cls-pm-md-output"',
        'id="cls-pm-cv-output"',
        'id="cls-pm-copy-md"',
        'id="cls-pm-copy-cv"',
    ):
        assert marker in inc_html, f"Falta componente '{marker}' en rutas/incident-debugging-prod/index.html"

    git_html = (ROOT / "rutas" / "git-workflows-code-review" / "index.html").read_text(encoding="utf-8")
    for marker in (
        'stage-tier-badge--free',
        'stage-tier-badge--pro',
        'id="git-review-lab"',
        'id="git-pr-checklist"',
        'id="git-sim-tabs"',
        'id="git-sim-stage"',
        'id="review-notes-generator"',
        'id="cls-git-form"',
        'for="git-pr-scope"',
        'for="git-pr-review"',
        'id="cls-git-md-output"',
        'id="cls-git-cv-output"',
        'id="cls-git-copy-md"',
        'id="cls-git-copy-cv"',
    ):
        assert marker in git_html, f"Falta componente '{marker}' en rutas/git-workflows-code-review/index.html"

    ci_html = (ROOT / "rutas" / "ci-automation-scripts" / "index.html").read_text(encoding="utf-8")
    for marker in (
        'stage-tier-badge--free',
        'stage-tier-badge--pro',
        'id="ci-automation-lab"',
        'id="ci-checklist-list"',
        'id="ci-sim-tabs"',
        'id="ci-sim-stage"',
        'id="ci-workflow-generator"',
        'id="cls-ci-form"',
        'for="ci-wf-name"',
        'for="ci-wf-checks"',
        'id="cls-ci-yaml-output"',
        'id="cls-ci-cv-output"',
        'id="cls-ci-copy-yaml"',
        'id="cls-ci-copy-cv"',
    ):
        assert marker in ci_html, f"Falta componente '{marker}' en rutas/ci-automation-scripts/index.html"

    for base_pid in ("web-clean-code", "js-modern-debug", "quality-perf-arch"):
        b_html = (ROOT / "rutas" / base_pid / "index.html").read_text(encoding="utf-8")
        for marker in (
            'stage-tier-badge--free',
            f'id="foundation-lab" data-flab-path="{base_pid}"',
            'id="flab-check-list"',
            'id="flab-tabs"',
            'id="flab-stage"',
            'id="flab-cv-output"',
            'id="flab-copy-cv"',
        ):
            assert marker in b_html, f"Falta componente '{marker}' en rutas/{base_pid}/index.html"

    for html_file in _iter_html_files():
        text = html_file.read_text(encoding="utf-8")
        rel = html_file.relative_to(ROOT)
        assert 'name="cls-api-base"' in text, f"Falta meta cls-api-base en {rel}"
        assert 'id="cls-btn-account"' in text, f"Falta botón de cuenta en {rel}"


def test_sitemap_exact_parity_with_generated_routes_and_tips() -> None:
    paths_doc = json.loads((ROOT / "data" / "learning-paths.json").read_text(encoding="utf-8"))
    tips_doc = json.loads((ROOT / "data" / "weekly-tips.json").read_text(encoding="utf-8"))

    expected_urls = {f"{SITE_ORIGIN}/"}
    expected_urls.update(f"{SITE_ORIGIN}/rutas/{p['id']}/" for p in paths_doc["paths"])
    expected_urls.update(f"{SITE_ORIGIN}/tips/{t['slug']}/" for t in tips_doc["tips"])

    tree = ET.parse(ROOT / "sitemap.xml")
    ns = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}
    actual_urls = {
        elem.text.strip()
        for elem in tree.findall("sm:url/sm:loc", ns)
        if elem.text
    }
    assert actual_urls == expected_urls, (
        f"Desalineación sitemap.xml: esperado={expected_urls}, obtenido={actual_urls}"
    )

    robots = (ROOT / "robots.txt").read_text(encoding="utf-8")
    assert f"Sitemap: {SITE_ORIGIN}/sitemap.xml" in robots


def test_nginx_reference_config_is_strictly_static_and_hardened() -> None:
    conf = (ROOT / "deploy" / "nginx-codelabstudio.conf").read_text(encoding="utf-8")
    lower = conf.lower()
    assert "proxy_pass" not in lower, "Nginx no debe proxificar procesos backend."
    assert "fastcgi_pass" not in lower, "Nginx no debe ejecutar FastCGI."
    assert "segubot" not in lower, "Configuración Nginx de P011 no debe referenciar segubot."
    for header in (
        "Content-Security-Policy",
        "X-Content-Type-Options",
        "X-Frame-Options",
        "Referrer-Policy",
        "Cache-Control",
    ):
        assert header in conf, f"Falta cabecera '{header}' en deploy/nginx-codelabstudio.conf"


def test_brand_logo_and_icons_integrity() -> None:
    for rel in ("assets/svg/logo-codelabstudio.svg", "assets/svg/favicon.svg"):
        svg_path = ROOT / rel
        raw = svg_path.read_text(encoding="utf-8")
        assert "<script" not in raw.lower(), f"Script prohibido en SVG: {rel}"
        assert svg_path.stat().st_size < 3072, f"SVG excede 3 KB: {rel}"
        root = ET.fromstring(raw)
        assert root.tag.endswith("svg"), f"Raíz XML inválida en {rel}"

    icon_path = ROOT / "assets" / "img" / "apple-touch-icon.png"
    raw_bytes = icon_path.read_bytes()
    assert raw_bytes.startswith(b"\x89PNG\r\n\x1a\n"), "apple-touch-icon.png no tiene cabecera PNG válida."
    assert len(raw_bytes) < 35 * 1024, f"apple-touch-icon.png demasiado pesado: {len(raw_bytes)} bytes"

    for html_file in _iter_html_files():
        html_text = html_file.read_text(encoding="utf-8")
        assert 'rel="apple-touch-icon"' in html_text, f"Falta apple-touch-icon en {html_file.relative_to(ROOT)}"


def test_static_budget_for_shared_vps() -> None:
    all_files = _iter_deliverable_files()
    total_bytes = sum(p.stat().st_size for p in all_files)

    home_initial_files = [
        ROOT / "index.html",
        *(ROOT / "assets" / "css").glob("*.css"),
        *(
            p
            for p in (ROOT / "assets" / "js").glob("*.js")
            if p.name not in ("detail-page.js", "incident-lab.js", "git-review-lab.js", "ci-automation-lab.js", "foundation-lab.js", "seasonal-ambient.js")
        ),
        ROOT / "assets" / "js" / "locales" / "es.js",
        ROOT / "data" / "learning-paths.json",
        ROOT / "data" / "weekly-tips.json",
        ROOT / "data" / "ecosystem.json",
        *(ROOT / "assets" / "svg").glob("*.svg"),
    ]
    home_initial_bytes = sum(p.stat().st_size for p in home_initial_files if p.is_file())

    lazy_i18n_bytes = sum(
        p.stat().st_size
        for p in all_files
        if (
            (ROOT / "data" / "i18n") in p.parents
            or ((ROOT / "assets" / "js" / "locales") in p.parents and p.name != "es.js")
        )
    )
    base_bytes = total_bytes - lazy_i18n_bytes

    assert home_initial_bytes < 250 * 1024, (
        f"Carga inicial de portada (ES) excedida: {home_initial_bytes} bytes"
    )
    for code in SUPPORTED_LANGS[1:]:
        lang_bytes = (
            (ROOT / "assets" / "js" / "locales" / f"{code}.js").stat().st_size
            + (ROOT / "data" / "i18n" / f"{code}.json").stat().st_size
        )
        assert lang_bytes < 86 * 1024, (
            f"Paquete lazy i18n '{code}' excede 86 KB: {lang_bytes} bytes"
        )
    assert base_bytes < 700 * 1024, f"Presupuesto base en disco excedido: {base_bytes} bytes"
    assert total_bytes < 1180 * 1024, f"Presupuesto estático total (7 idiomas) excedido: {total_bytes} bytes"


def test_seven_routes_twenty_eight_unique_ordered_stages_and_deep_i18n_coverage() -> None:
    paths_doc = json.loads((ROOT / "data" / "learning-paths.json").read_text(encoding="utf-8"))
    paths = paths_doc.get("paths", [])
    path_ids = [p["id"] for p in paths]
    assert len(path_ids) == len(set(path_ids)) == 7

    step_ids: list[str] = []
    for p in paths:
        steps = p["roadmap"]
        assert [s["step"] for s in steps] == ["01", "02", "03", "04"], f"Orden inválido en {p['id']}"
        for s in steps:
            step_ids.append(s["id"])
            assert all(str(s.get(k, "")).strip() for k in ("id", "step", "title", "duration", "deliverable"))
            assert len(s.get("topics", [])) >= 3
    assert len(step_ids) == len(set(step_ids)) == 28

    expected_inc_scenarios = {"race-checkout", "memory-leak", "auth-cors", "retry-storm"}
    expected_git_scenarios = {"merge-conflict-dup", "silent-behavior-pr", "secret-noise-commit", "messy-rebase-local"}
    expected_ci_scenarios = {"fragile-pr-step", "excessive-minutes-cache", "secret-log-leak", "nondeterministic-release"}
    for code in SUPPORTED_LANGS[1:]:
        bundle = json.loads((ROOT / "data" / "i18n" / f"{code}.json").read_text(encoding="utf-8"))
        for p in paths:
            pb = bundle["paths"][p["id"]]
            assert all(str(pb.get(k, "")).strip() for k in ("code", "badge", "level", "title", "summary"))
            assert len(pb["learningOutcomes"]) == len(p["learningOutcomes"])
            assert len(pb["targetRoles"]) == len(p["targetRoles"])
            for s in p["roadmap"]:
                sb = pb["roadmap"][s["id"]]
                assert sb["title"].strip() and sb["deliverable"].strip()
                assert len(sb["topics"]) == len(s["topics"])
        for sc_key, expected_ids in (
            ("incidentScenarios", expected_inc_scenarios),
            ("gitScenarios", expected_git_scenarios),
            ("ciScenarios", expected_ci_scenarios),
        ):
            sc_map = bundle.get(sc_key, {})
            assert set(sc_map.keys()) == expected_ids, f"{sc_key} incompletos en data/i18n/{code}.json"
            for sid in expected_ids:
                assert sc_map[sid].get("title") and sc_map[sid].get("symptom") and len(sc_map[sid].get("actions", [])) == 3
        flabs = bundle.get("foundationLabs", {})
        assert set(flabs.keys()) == {"web-clean-code", "js-modern-debug", "quality-perf-arch"}, (
            f"foundationLabs incompleto en data/i18n/{code}.json"
        )
        for pid in ("web-clean-code", "js-modern-debug", "quality-perf-arch"):
            assert len(flabs[pid].get("checks", [])) == 4 and flabs[pid].get("cvBullet") and len(flabs[pid].get("scenarios", [])) == 2


def test_zero_missing_or_orphaned_i18n_keys_across_html_and_js() -> None:
    es_keys = _extract_js_locale_keys((ROOT / "assets" / "js" / "locales" / "es.js").read_text(encoding="utf-8"))
    used_html: set[str] = set()
    for hf in _iter_html_files():
        txt = hf.read_text(encoding="utf-8")
        for attr in (
            "data-i18n",
            "data-i18n-aria",
            "data-i18n-placeholder",
            "data-page-title-key",
            "data-i18n-expand",
            "data-i18n-collapse",
        ):
            used_html.update(re.findall(rf'{attr}="([a-zA-Z0-9_]+)"', txt))

    used_js: set[str] = set()
    for jf in (ROOT / "assets" / "js").glob("*.js"):
        txt = jf.read_text(encoding="utf-8")
        used_js.update(re.findall(r"\b(?:t|setStatus)\('([a-zA-Z0-9_]+)'", txt))
        used_js.update(
            re.findall(
                r"'(planBen[A-Za-z0-9_]+|authSubmit[A-Za-z0-9_]+|coverToneIntro[A-Za-z0-9_]+|incTriage[1-4]|incPmCopy(?:Md|Cv)Ok|gitPrCheck[1-4]|gitGenCopy(?:Md|Cv)Ok|ciCheck[1-4]|ciGenCopy(?:Yaml|Cv)Ok|flabCopyCvOk)'",
                txt,
            )
        )

    all_used = used_html | used_js
    assert not (all_used - es_keys), f"Claves i18n faltantes: {sorted(all_used - es_keys)}"
    assert not (es_keys - all_used - {"langName"}), f"Claves i18n huérfanas: {sorted(es_keys - all_used - {'langName'})}"


def test_js_resilience_timeouts_error_handling_and_focus_preservation() -> None:
    api_js = (ROOT / "assets" / "js" / "api-client.js").read_text(encoding="utf-8")
    assert "AbortController" in api_js and "REQUEST_TIMEOUT_MS" in api_js

    account_js = (ROOT / "assets" / "js" / "account-pro.js").read_text(encoding="utf-8")
    assert "apiOfflineNotice" in account_js and "res.status === 401 || res.status === 403" in account_js

    cover_js = (ROOT / "assets" / "js" / "cover-letter.js").read_text(encoding="utf-8")
    assert "if (!lastGenerated.trim())" in cover_js and "cls:auth-changed" in cover_js

    for mod_name, markers in (
        ("incident-lab.js", ("cls:auth-changed", "cls:lang", "incPmValidationErr", "data-log-filter", "data-action-id", "?.focus()")),
        ("git-review-lab.js", ("cls:auth-changed", "cls:lang", "gitGenValidationErr", "data-git-filter", "data-git-action", "?.focus()")),
        ("ci-automation-lab.js", ("cls:auth-changed", "cls:lang", "ciGenValidationErr", "data-ci-filter", "data-ci-action", "?.focus()")),
        ("foundation-lab.js", ("cls:auth-changed", "cls:lang", "data-flab-scen", "data-flab-action", "?.focus()")),
    ):
        src = (ROOT / "assets" / "js" / mod_name).read_text(encoding="utf-8")
        for marker in markers:
            assert marker in src, f"Falta '{marker}' en assets/js/{mod_name}"

    for code in SUPPORTED_LANGS:
        loc_txt = (ROOT / "assets" / "js" / "locales" / f"{code}.js").read_text(encoding="utf-8")
        assert re.search(r"planFreeB1:\s*'7 ", loc_txt), f"planFreeB1 debe reflejar 7 rutas en {code}.js"
        assert re.search(r"metricPathsValue:\s*'7 ", loc_txt), f"metricPathsValue debe reflejar 7 rutas en {code}.js"
        assert re.search(r"metricStepsValue:\s*'28 ", loc_txt), f"metricStepsValue debe reflejar 28 etapas en {code}.js"

    ecosystem_js = (ROOT / "assets" / "js" / "ecosystem.js").read_text(encoding="utf-8")
    assert "createElementNS" in ecosystem_js and "eco-tooltip" in ecosystem_js and "aria-describedby" in ecosystem_js


def test_header_layout_and_hidden_controls_integrity() -> None:
    base_css = (ROOT / "assets" / "css" / "base.css").read_text(encoding="utf-8")
    assert re.search(r"\[hidden\]\s*\{[^}]*display:\s*none\s*!important", base_css), (
        "assets/css/base.css debe proteger [hidden] con display: none !important"
    )

    comp_css = (ROOT / "assets" / "css" / "components.css").read_text(encoding="utf-8")
    for token in (
        ".header-actions",
        ".nav-account-item",
        ".nav-lang-item",
        ".nav-user-badge:empty",
        "white-space: nowrap;",
        "flex-shrink: 0;",
        "max-width: 142px;",
    ):
        assert token in comp_css, f"Falta regla de blindaje del header '{token}' en components.css"

    for html_file in _iter_html_files():
        text = html_file.read_text(encoding="utf-8")
        rel = html_file.relative_to(ROOT)
        assert 'class="header-actions"' in text, f"Falta .header-actions en {rel}"
        assert 'class="nav-account-item"' in text, f"Falta .nav-account-item en {rel}"
        assert 'class="nav-lang-item"' in text, f"Falta .nav-lang-item en {rel}"
        assert '<span id="cls-user-badge" class="nav-user-badge" hidden></span>' in text, (
            f"#cls-user-badge debe iniciar vacío y hidden en {rel}"
        )
        assert 'id="cls-btn-logout" class="nav-account-btn" hidden' in text, (
            f"#cls-btn-logout debe iniciar hidden en {rel}"
        )

        nav_close_pos = text.find("</nav>")
        actions_pos = text.find('class="header-actions"')
        acc_pos = text.find('id="cls-btn-account"')
        lang_pos = text.find('id="cls-ui-lang"')
        menu_pos = text.find('id="nav-toggle"')
        assert nav_close_pos != -1 and actions_pos > nav_close_pos, (
            f".header-actions debe estar fuera de #site-nav en {rel}"
        )
        assert actions_pos < acc_pos < lang_pos < menu_pos, (
            f"Orden inválido en .header-actions de {rel}: debe ser #cls-btn-account -> #cls-ui-lang -> #nav-toggle"
        )


def test_plans_section_conversion_faq_and_responsive_grid() -> None:
    index_html = (ROOT / "index.html").read_text(encoding="utf-8")
    for marker in (
        'data-i18n="planFreeCta"',
        'data-i18n="planPro30Cta"',
        'data-i18n="planPro90Cta"',
        'data-i18n="planPro365Cta"',
        'class="plans-trust-strip" data-i18n="plansTrustStrip"',
        'data-disclosure-btn aria-expanded="false" aria-controls="plans-faq-panel"',
        'id="plans-faq-panel" hidden',
        'data-i18n="plansFaqQ1"',
        'data-i18n="plansFaqQ2"',
        'data-i18n="plansFaqQ3"',
    ):
        assert marker in index_html, f"Falta optimización de #planes '{marker}' en index.html"

    comp_css = (ROOT / "assets" / "css" / "components.css").read_text(encoding="utf-8")
    for token in (
        "@media (min-width: 640px)",
        "@media (min-width: 1120px)",
        ".plan-card > .btn",
        ".plans-trust-strip",
        ".plans-faq-list",
    ):
        assert token in comp_css, f"Falta regla responsiva/FAQ de #planes '{token}' en components.css"

    required_plan_keys = {
        "planPro30Cta",
        "planPro90Cta",
        "planPro365Cta",
        "planBenStack90",
        "plansTrustStrip",
        "plansFaqToggle",
        "plansFaqQ1",
        "plansFaqA1",
        "plansFaqQ2",
        "plansFaqA2",
        "plansFaqQ3",
        "plansFaqA3",
    }
    for code in SUPPORTED_LANGS:
        keys = _extract_js_locale_keys(
            (ROOT / "assets" / "js" / "locales" / f"{code}.js").read_text(encoding="utf-8")
        )
        missing = required_plan_keys - keys
        assert not missing, f"Faltan claves de #planes/FAQ en {code}.js: {sorted(missing)}"


def test_seasonal_ambient_accessibility_and_parity() -> None:
    sa_css = (ROOT / "assets" / "css" / "seasonal-ambient.css").read_text(encoding="utf-8")
    assert "pointer-events: none;" in sa_css and "prefers-reduced-motion: reduce" in sa_css
    sa_js = (ROOT / "assets" / "js" / "seasonal-ambient.js").read_text(encoding="utf-8")
    assert ".innerHTML" not in sa_js and ".style." not in sa_js
    assert "prefers-reduced-motion: reduce" in sa_js and "visibilitychange" in sa_js
    for season in ("christmas", "newyear", "valentine", "halloween"):
        assert f"'{season}'" in sa_js
    for html_file in _iter_html_files():
        txt = html_file.read_text(encoding="utf-8")
        assert "seasonal-ambient.css" in txt, f"Falta seasonal-ambient.css en {html_file.relative_to(ROOT)}"


def test_certificates_actionable_preview_modal_and_route_navigation() -> None:
    index_html = (ROOT / "index.html").read_text(encoding="utf-8")
    for marker in (
        'id="cls-cert-auth-bar"',
        'id="cls-cert-preview-modal"',
        'id="cls-cert-pv-title"',
        'id="cls-cert-pv-body"',
    ):
        assert marker in index_html, f"Falta componente de #certificados '{marker}' en index.html"

    account_js = (ROOT / "assets" / "js" / "account-pro.js").read_text(encoding="utf-8")
    for token in (
        "cls-cert-preview-modal",
        "renderCertPreviewModal",
        "rutas/${path.slug || path.id}/index.html",
        "previewTriggerBtn?.focus()",
        "openAuthWithNotice",
        "goToPlans",
    ):
        assert token in account_js, f"Falta flujo accionable '{token}' en account-pro.js"

    required_cert_keys = {
        "certAuthBanner",
        "certPvTitle",
        "certPvGuest",
        "certPvVerifyLink",
        "certPvGoPath",
        "certPvLoginSave",
        "certPvLoginIssue",
        "certPvSeePlans",
        "certPvIssueOfficial",
    }
    for code in SUPPORTED_LANGS:
        keys = _extract_js_locale_keys(
            (ROOT / "assets" / "js" / "locales" / f"{code}.js").read_text(encoding="utf-8")
        )
        missing = required_cert_keys - keys
        assert not missing, f"Faltan claves de #certificados/modal en {code}.js: {sorted(missing)}"


def test_responsive_typography_reflow_hidpi_and_svg_hygiene() -> None:
    tokens_css = (ROOT / "assets" / "css" / "tokens.css").read_text(encoding="utf-8")
    for var_name in ("--text-h1", "--text-h2", "--text-h3", "--text-h4", "--text-editorial-lead"):
        m = re.search(rf"{re.escape(var_name)}:\s*clamp\([^)]*rem[^)]*\+[^)]*vw[^)]*\);", tokens_css)
        assert m, f"{var_name} debe usar clamp() con rem + vw para WCAG 1.4.4 en tokens.css"

    base_css = (ROOT / "assets" / "css" / "base.css").read_text(encoding="utf-8")
    for token in ("overflow-x: clip;", "overflow-wrap: break-word;", "text-size-adjust: 100%;"):
        assert token in base_css, f"Falta protección de reflow/tipografía '{token}' en base.css"

    comp_css = (ROOT / "assets" / "css" / "components.css").read_text(encoding="utf-8")
    for token in (
        "calc(100dvh - 72px)",
        "calc(100dvh - 1.5rem)",
        "overscroll-behavior: contain;",
        "@media (max-width: 420px)",
        "@media (max-height: 480px) and (orientation: landscape)",
        "max-width: min(260px, calc(100vw - 2rem));",
        ".eco-item:nth-child(odd) .eco-tooltip",
        ".eco-item:nth-child(even) .eco-tooltip",
    ):
        assert token in comp_css, f"Falta regla responsiva/landscape/tooltip '{token}' en components.css"

    sa_js = (ROOT / "assets" / "js" / "seasonal-ambient.js").read_text(encoding="utf-8")
    for token in ("devicePixelRatio", "setTransform", "orientationchange"):
        assert token in sa_js, f"Falta soporte HiDPI/rotación '{token}' en seasonal-ambient.js"

    for svg_file in (ROOT / "assets" / "svg").glob("*.svg"):
        root = ET.fromstring(svg_file.read_text(encoding="utf-8"))
        assert root.attrib.get("viewBox"), f"SVG sin atributo viewBox explícito: {svg_file.name}"

    eco_js = (ROOT / "assets" / "js" / "ecosystem.js").read_text(encoding="utf-8")
    assert "setAttribute('viewBox', '0 0 24 24')" in eco_js, "ecosystem.js debe fijar viewBox en .eco-logo"


def test_ratecents_brand_sync_in_ecosystem_strip_and_i18n() -> None:
    doc = json.loads((ROOT / "data" / "ecosystem.json").read_text(encoding="utf-8"))
    by_id = {s["id"]: s for s in doc["sites"]}
    assert "tasakambio" not in by_id, "La clave heredada 'tasakambio' debe migrar a 'ratecents'."
    assert by_id["ratecents"]["name"] == "RateCents"
    assert by_id["ratecents"]["url"] == "https://ratecents.jw-solutions.com/"
    assert by_id["code-formatter"]["name"] == "JW Code Formatter"
    for code in ("en", "pt-BR", "pt-PT", "fr", "de", "it"):
        bundle = json.loads((ROOT / "data" / "i18n" / f"{code}.json").read_text(encoding="utf-8"))
        assert "ratecents" in bundle["ecosystem"] and "tasakambio" not in bundle["ecosystem"], code
    for page in [ROOT / "index.html", *(ROOT / "rutas").rglob("index.html"), *(ROOT / "tips").rglob("index.html")]:
        html_txt = page.read_text(encoding="utf-8")
        assert "TasaKambio" not in html_txt, f"Marca heredada en {page.relative_to(ROOT)}"
        assert 'href="https://ratecents.jw-solutions.com/" target="_blank" rel="noopener noreferrer"' in html_txt