"""Suite de integridad, seguridad, accesibilidad y rendimiento para P011-CodeLabStudio."""

from __future__ import annotations

import json
import re
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE_ORIGIN = "https://codelab.jw-solutions.com"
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


def test_required_deliverables_and_triad_exist() -> None:
    expected = [
        "AUDITORIA-P011.md",
        "docs/PlanDeTrabajo.md",
        "docs/pendientes.md",
        "docs/MapaDelProyecto.md",
        "docs/DESPLIEGUE-Y-PREVISUALIZACION.md",
        "deploy/nginx-codelabstudio.conf",
        "brand/MANUAL-DE-MARCA.md",
        "scripts/build_static_pages.py",
        "index.html",
        "sitemap.xml",
        "robots.txt",
        "assets/css/tokens.css",
        "assets/css/base.css",
        "assets/css/components.css",
        "assets/js/dom-safe.js",
        "assets/js/paths.js",
        "assets/js/tips.js",
        "assets/js/ecosystem.js",
        "assets/js/detail-page.js",
        "assets/js/main.js",
        "assets/svg/logo-codelabstudio.svg",
        "assets/svg/favicon.svg",
        "assets/svg/hero-lab-grid.svg",
        "data/learning-paths.json",
        "data/weekly-tips.json",
        "data/ecosystem.json",
    ]
    missing = [rel for rel in expected if not (ROOT / rel).is_file()]
    assert not missing, f"Archivos obligatorios faltantes: {missing}"


def test_learning_paths_schema_and_dedicated_pages() -> None:
    doc = json.loads((ROOT / "data" / "learning-paths.json").read_text(encoding="utf-8"))
    paths = doc.get("paths", [])
    assert len(paths) >= 3, "Se requieren al menos 3 rutas de aprendizaje base."
    for path in paths:
        assert path.get("id") and path.get("code") and path.get("title") and path.get("summary")
        assert isinstance(path.get("estimatedHours"), (int, float)) and path["estimatedHours"] > 0
        outcomes = path.get("learningOutcomes", [])
        roadmap = path.get("roadmap", [])
        assert len(outcomes) >= 3, f"Ruta {path['id']} debe detallar competencias claras."
        assert len(roadmap) >= 3, f"Ruta {path['id']} debe incluir un mapa de ruta estructurado."
        for stage in roadmap:
            assert stage.get("id") and stage.get("step") and stage.get("title") and stage.get("deliverable")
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


def test_zero_commercial_leaks_p014_or_secrets_in_deliverables() -> None:
    forbidden_patterns = [
        r"data-cf-commercial",
        r"paypal",
        r"segubot",
        r"\bp014\b",
        r"tier[\"']?\s*:\s*[\"']pay[\"']",
        r"sk_live_|AIza[0-9A-Za-z\-_]{35}|ghp_[0-9A-Za-z]{36}",
        r"[a-zA-Z0-9._%+-]+@(?!example\.com)[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}",
    ]
    combined = re.compile("|".join(forbidden_patterns), re.IGNORECASE)
    for file_path in _iter_deliverable_files():
        content = file_path.read_text(encoding="utf-8")
        match = combined.search(content)
        assert match is None, f"Patrón prohibido '{match.group(0)}' en {file_path.relative_to(ROOT)}"


def test_zero_innerhtml_in_js_and_wcag_csp_on_all_html_pages() -> None:
    for js_file in (ROOT / "assets" / "js").glob("*.js"):
        source = js_file.read_text(encoding="utf-8")
        assert ".innerHTML" not in source, f"Uso prohibido de innerHTML en {js_file.name}"

    for html_file in _iter_html_files():
        html_text = html_file.read_text(encoding="utf-8")
        rel = html_file.relative_to(ROOT)
        assert 'style="' not in html_text.lower(), f"Estilos inline prohibidos en {rel}"
        assert "Content-Security-Policy" in html_text, f"Falta CSP en {rel}"
        assert '<html lang="es">' in html_text, f"Falta lang='es' en {rel}"
        assert 'class="skip-link"' in html_text, f"Falta skip-link en {rel}"
        assert 'rel="canonical" href="https://codelab.jw-solutions.com/' in html_text, f"Canonical incorrecto en {rel}"
        assert 'hreflang="es"' in html_text and 'hreflang="x-default"' in html_text, f"Falta hreflang en {rel}"
        assert 'property="og:url" content="https://codelab.jw-solutions.com/' in html_text, f"og:url incorrecto en {rel}"
        assert 'aria-live="polite"' in html_text, f"Falta región aria-live en {rel}"
        assert "Explore More jw-solutions" in html_text, f"Falta bloque Explore More en {rel}"
        if html_file.name == "index.html" and html_file.parent != ROOT:
            assert 'aria-label="Ruta de navegación"' in html_text, f"Falta breadcrumb en {rel}"
            assert "../../index.html" in html_text, f"Falta enlace de retorno al inicio en {rel}"
            assert 'data-home-href="../../index.html"' in html_text, (
                f"Falta data-home-href correcto en {rel}"
            )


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


def test_static_budget_for_shared_vps() -> None:
    total_bytes = sum(p.stat().st_size for p in _iter_deliverable_files())
    assert total_bytes < 250 * 1024, f"Presupuesto estático excedido: {total_bytes} bytes"
