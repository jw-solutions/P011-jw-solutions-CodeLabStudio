#!/usr/bin/env python3
"""Generador estático ultraligero para CodeLabStudio (P011).

Lee data/learning-paths.json, data/weekly-tips.json y data/ecosystem.json
y precompila páginas HTML5 estáticas accesibles (WCAG 2.2 AA, CSP estricta,
0 inline styles, 0 dependencias externas) para cada ruta y cada Weekly Tip,
además de sitemap.xml y robots.txt.
"""

from __future__ import annotations

import html
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE_ORIGIN = "https://codelab.jw-solutions.com"
CSP_POLICY = (
    "default-src 'self'; script-src 'self'; style-src 'self'; "
    "font-src 'self'; img-src 'self' data:; connect-src 'self'; "
    "base-uri 'self'; form-action 'self'; object-src 'none'"
)


def esc(value: object) -> str:
    """Escapa texto para inserción segura en HTML."""
    return html.escape(str(value or ""), quote=True)


def format_date_es(iso_date: str) -> str:
    months = [
        "Ene", "Feb", "Mar", "Abr", "May", "Jun",
        "Jul", "Ago", "Sep", "Oct", "Nov", "Dic",
    ]
    parts = str(iso_date).split("-")
    if len(parts) != 3:
        return esc(iso_date)
    year, month, day = parts
    try:
        month_label = months[int(month) - 1]
    except (ValueError, IndexError):
        month_label = month
    return f"{day} {month_label} {year}"


def render_network_cards(sites: list[dict], rel_root: str) -> str:
    cards: list[str] = []
    for site in sites:
        is_current = bool(site.get("current"))
        card_cls = "network-card network-card--current" if is_current else "network-card"
        if is_current:
            link_html = (
                f'<a class="network-site-name" href="{rel_root}index.html" '
                f'aria-current="page">{esc(site["name"])}</a>'
            )
        else:
            link_html = (
                f'<a class="network-site-name" href="{esc(site["url"])}" '
                f'target="_blank" rel="noopener noreferrer">{esc(site["name"])} ↗</a>'
            )
        cards.append(
            f"""          <article class="{card_cls}">
            <div class="network-card-top">
              {link_html}
              <span class="network-tag">{esc(site["tag"])}</span>
            </div>
            <p class="network-desc">{esc(site["summary"])}</p>
          </article>"""
        )
    return "\n".join(cards)


def render_shell(
    *,
    title: str,
    description: str,
    canonical_path: str,
    json_ld: dict,
    body_html: str,
    ecosystem_sites: list[dict],
    rel_root: str = "../../",
) -> str:
    canonical_url = f"{SITE_ORIGIN}/{canonical_path.lstrip('/')}"
    ld_json_str = json.dumps(json_ld, ensure_ascii=False, indent=2)
    network_cards = render_network_cards(ecosystem_sites, rel_root)

    return f"""<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="Content-Security-Policy" content="{CSP_POLICY}">
  <meta name="referrer" content="strict-origin-when-cross-origin">
  <title>{esc(title)}</title>
  <meta name="description" content="{esc(description)}">
  <meta name="robots" content="index, follow">
  <link rel="canonical" href="{esc(canonical_url)}">
  <link rel="alternate" hreflang="es" href="{esc(canonical_url)}">
  <link rel="alternate" hreflang="x-default" href="{esc(canonical_url)}">
  <link rel="icon" href="{rel_root}assets/svg/favicon.svg" type="image/svg+xml">

  <meta property="og:type" content="article">
  <meta property="og:title" content="{esc(title)}">
  <meta property="og:description" content="{esc(description)}">
  <meta property="og:url" content="{esc(canonical_url)}">

  <link rel="stylesheet" href="{rel_root}assets/css/tokens.css">
  <link rel="stylesheet" href="{rel_root}assets/css/base.css">
  <link rel="stylesheet" href="{rel_root}assets/css/components.css">

  <script type="application/ld+json">
{ld_json_str}
  </script>
</head>
<body>
  <a class="skip-link" href="#main">Saltar al contenido principal</a>

  <header class="site-header" id="header">
    <div class="container header-inner">
      <a href="{rel_root}index.html#inicio" class="brand-link" aria-label="CodeLabStudio Inicio">
        <img src="{rel_root}assets/svg/logo-codelabstudio.svg" alt="CodeLabStudio" width="232" height="36">
      </a>

      <button type="button" class="nav-toggle" id="nav-toggle" aria-expanded="false" aria-controls="site-nav" aria-label="Abrir menú de navegación">
        MENÚ
      </button>

      <nav class="site-nav" id="site-nav" aria-label="Navegación principal">
        <ul class="nav-list">
          <li><a class="nav-link" href="{rel_root}index.html#rutas">Rutas de Aprendizaje</a></li>
          <li><a class="nav-link" href="{rel_root}index.html#weekly-tips">Weekly Tips</a></li>
          <li><a class="nav-link" href="#ecosystem-network">Ecosistema</a></li>
          <li>
            <a class="nav-link nav-link--ecosystem" href="https://jw-solutions.com/" target="_blank" rel="noopener noreferrer">
              jw-solutions.com ↗
            </a>
          </li>
        </ul>
      </nav>
    </div>
  </header>

  <main id="main">
{body_html}
  </main>

  <footer class="site-footer" id="footer">
    <div class="container">
      <section class="network-block" id="ecosystem-network" aria-labelledby="network-heading">
        <div class="network-header">
          <h2 id="network-heading" class="network-title">Explore More jw-solutions</h2>
          <p class="network-subtitle">Sitios y herramientas activas del ecosistema JW Solutions.</p>
        </div>

        <div class="network-grid" id="ecosystem-network-grid" data-manifest="{rel_root}data/ecosystem.json" data-home-href="{rel_root}index.html">
{network_cards}
        </div>
      </section>

      <div class="footer-bottom">
        <p>© 2026 CodeLabStudio · Ecosistema JW Solutions. Arquitectura estática ligera y accesible (WCAG 2.2 AA).</p>
        <div class="footer-links-inline">
          <a href="{rel_root}index.html#rutas">Rutas</a>
          <a href="{rel_root}index.html#weekly-tips">Weekly Tips</a>
          <a href="https://jw-solutions.com/privacidad/" target="_blank" rel="noopener noreferrer">Privacidad</a>
          <a href="https://jw-solutions.com/terminos/" target="_blank" rel="noopener noreferrer">Términos</a>
        </div>
      </div>
    </div>
  </footer>

  <script type="module" src="{rel_root}assets/js/detail-page.js"></script>
</body>
</html>
"""


def build_path_page(path: dict, all_paths: list[dict], ecosystem_sites: list[dict]) -> str:
    outcomes_html = "\n".join(
        f"""              <li class="outcome-item">
                <span class="outcome-marker" aria-hidden="true">✓</span>
                <span>{esc(item)}</span>
              </li>"""
        for item in path.get("learningOutcomes", [])
    )
    roles_html = "\n".join(
        f'              <span class="meta-pill">{esc(role)}</span>'
        for role in path.get("targetRoles", [])
    )

    steps_html_parts: list[str] = []
    for stage in path.get("roadmap", []):
        topics = "\n".join(
            f'                  <span class="topic-chip">{esc(t)}</span>'
            for t in stage.get("topics", [])
        )
        steps_html_parts.append(
            f"""              <li class="roadmap-step" data-step-id="{esc(stage["id"])}">
                <span class="step-badge" aria-hidden="true">{esc(stage["step"])}</span>
                <div>
                  <div class="step-head">
                    <h3 class="step-title">{esc(stage["title"])}</h3>
                    <span class="step-duration">{esc(stage["duration"])}</span>
                  </div>
                  <p class="step-deliverable">Entregable: {esc(stage["deliverable"])}</p>
                  <div class="step-topics">
{topics}
                  </div>
                  <button type="button" class="step-toggle" data-step-toggle="{esc(stage["id"])}" aria-pressed="false">
                    Marcar etapa como completada
                  </button>
                </div>
              </li>"""
        )
    steps_html = "\n".join(steps_html_parts)

    other_links = "\n".join(
        f"""            <a class="detail-nav-card" href="../{esc(p["id"])}/">
              <span class="path-code">{esc(p["code"])} · {esc(p["estimatedHours"])} h</span>
              <span class="detail-nav-title">{esc(p["title"])}</span>
            </a>"""
        for p in all_paths
        if p["id"] != path["id"]
    )

    body_html = f"""    <section class="section detail-hero" aria-labelledby="detail-title">
      <div class="container">
        <nav class="breadcrumb" aria-label="Ruta de navegación">
          <ol class="breadcrumb-list">
            <li><a href="../../index.html">Inicio</a></li>
            <li><a href="../../index.html#rutas">Rutas de Aprendizaje</a></li>
            <li aria-current="page">{esc(path["code"])}</li>
          </ol>
        </nav>

        <div class="path-detail-header">
          <div>
            <div class="path-detail-meta">
              <span class="meta-pill meta-pill--accent">{esc(path["code"])} · {esc(path["badge"])}</span>
              <span class="meta-pill">{esc(path["level"])}</span>
              <span class="meta-pill">{esc(path["estimatedHours"])} horas estimadas</span>
              <span class="meta-pill">{len(path.get("roadmap", []))} etapas</span>
            </div>
            <h1 id="detail-title" class="hero-title">{esc(path["title"])}</h1>
            <p class="hero-desc">{esc(path["summary"])}</p>
          </div>

          <div class="path-progress-box" id="detail-progress-box" data-path-id="{esc(path["id"])}">
            <div class="progress-label">
              <span>Progreso local</span>
              <span id="detail-progress-text">0/{len(path.get("roadmap", []))} (0%)</span>
            </div>
            <progress class="cls-progress" id="detail-progress-bar" value="0" max="100" aria-label="Progreso en {esc(path["title"])}"></progress>
          </div>
        </div>

        <p class="sr-only" id="detail-status" role="status" aria-live="polite"></p>
      </div>
    </section>

    <section class="section section--light" aria-labelledby="roadmap-section-title">
      <div class="container">
        <div class="path-detail-grid">
          <aside class="outcomes-panel" aria-label="Lo que aprenderás en esta ruta">
            <h2 class="outcomes-title">Lo que aprenderás al finalizar</h2>
            <ul class="outcomes-list">
{outcomes_html}
            </ul>
            <div class="roles-list" aria-label="Perfiles objetivo">
{roles_html}
            </div>
          </aside>

          <div>
            <h2 id="roadmap-section-title" class="roadmap-title">Mapa de ruta secuencial</h2>
            <ol class="roadmap-list">
{steps_html}
            </ol>
          </div>
        </div>

        <div class="detail-back-row">
          <a class="btn btn--secondary" href="../../index.html#rutas">← Volver a todas las rutas</a>
          <a class="btn btn--primary" href="https://formatter.jw-solutions.com/" target="_blank" rel="noopener noreferrer">
            Practicar código en Code Formatter ↗
          </a>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="other-paths-title">
      <div class="container">
        <h2 id="other-paths-title" class="cls-top-heading">Otras rutas en CodeLabStudio</h2>
        <div class="detail-nav-grid">
{other_links}
        </div>
      </div>
    </section>"""

    json_ld = {
        "@context": "https://schema.org",
        "@type": "Course",
        "name": path["title"],
        "description": path["summary"],
        "url": f"{SITE_ORIGIN}/rutas/{path['id']}/",
        "inLanguage": "es",
        "provider": {
            "@type": "EducationalOrganization",
            "name": "CodeLabStudio",
            "sameAs": f"{SITE_ORIGIN}/",
        },
    }

    return render_shell(
        title=f"{path['title']} ({path['code']}) | CodeLabStudio",
        description=path["summary"],
        canonical_path=f"rutas/{path['id']}/",
        json_ld=json_ld,
        body_html=body_html,
        ecosystem_sites=ecosystem_sites,
    )


def build_tip_page(tip: dict, index: int, all_tips: list[dict], ecosystem_sites: list[dict]) -> str:
    prev_tip = all_tips[index - 1] if index > 0 else None
    next_tip = all_tips[index + 1] if index + 1 < len(all_tips) else None

    nav_cards: list[str] = []
    if prev_tip:
        nav_cards.append(
            f"""          <a class="detail-nav-card" href="../{esc(prev_tip["slug"])}/">
            <span class="path-code">← Anterior · {esc(prev_tip["week"])}</span>
            <span class="detail-nav-title">{esc(prev_tip["title"])}</span>
          </a>"""
        )
    if next_tip:
        nav_cards.append(
            f"""          <a class="detail-nav-card" href="../{esc(next_tip["slug"])}/">
            <span class="path-code">Siguiente · {esc(next_tip["week"])} →</span>
            <span class="detail-nav-title">{esc(next_tip["title"])}</span>
          </a>"""
        )

    body_html = f"""    <section class="section detail-hero" aria-labelledby="tip-page-title">
      <div class="container detail-article">
        <nav class="breadcrumb" aria-label="Ruta de navegación">
          <ol class="breadcrumb-list">
            <li><a href="../../index.html">Inicio</a></li>
            <li><a href="../../index.html#weekly-tips">Weekly Tips</a></li>
            <li aria-current="page">{esc(tip["week"])}</li>
          </ol>
        </nav>

        <div class="cls-meta">
          <span class="cls-cat-badge">{esc(tip["category"])}</span>
          <time datetime="{esc(tip["date"])}">{esc(tip["week"])} · {format_date_es(tip["date"])}</time>
          <span>{esc(tip.get("readTime", 4))} min lectura</span>
        </div>

        <h1 id="tip-page-title" class="hero-title">{esc(tip["title"])}</h1>
        <p class="hero-desc">{esc(tip["excerpt"])}</p>

        <figure class="detail-figure">
          <img class="cls-media-img" src="../../{esc(tip["cover"])}" alt="{esc(tip.get("coverAlt", tip["title"]))}" width="1200" height="675" decoding="async">
        </figure>

        <div class="detail-code-section">
          <h2 class="outcomes-title">Patrón recomendado</h2>
          <pre class="tip-code-block"><code id="detail-code-snippet">{esc(tip["codeSnippet"])}</code></pre>
          <div class="tip-modal-actions">
            <button type="button" class="btn btn--primary" id="detail-copy-btn">Copiar snippet</button>
            <span class="copy-feedback" id="detail-copy-feedback" role="status" aria-live="polite"></span>
          </div>
        </div>

        <div class="tip-takeaway">
          <strong>Regla clave:</strong> {esc(tip["takeaway"])}
        </div>

        <div class="detail-back-row">
          <a class="btn btn--secondary" href="../../index.html#weekly-tips">← Volver a Weekly Tips</a>
          <a class="btn btn--secondary" href="https://formatter.jw-solutions.com/" target="_blank" rel="noopener noreferrer">
            Probar en Code Formatter ↗
          </a>
        </div>

        <div class="detail-nav-grid" aria-label="Navegación entre Weekly Tips">
{chr(10).join(nav_cards)}
        </div>
      </div>
    </section>"""

    json_ld = {
        "@context": "https://schema.org",
        "@type": "TechArticle",
        "headline": tip["title"],
        "description": tip["excerpt"],
        "datePublished": tip["date"],
        "inLanguage": "es",
        "url": f"{SITE_ORIGIN}/tips/{tip['slug']}/",
        "author": {
            "@type": "EducationalOrganization",
            "name": "CodeLabStudio",
        },
    }

    return render_shell(
        title=f"{tip['title']} | Weekly Tips · CodeLabStudio",
        description=tip["excerpt"],
        canonical_path=f"tips/{tip['slug']}/",
        json_ld=json_ld,
        body_html=body_html,
        ecosystem_sites=ecosystem_sites,
    )


def build_sitemap(paths: list[dict], tips: list[dict], updated_at: str) -> str:
    urls = [
        (f"{SITE_ORIGIN}/", updated_at, "weekly", "1.0"),
        *[
            (f"{SITE_ORIGIN}/rutas/{p['id']}/", updated_at, "monthly", "0.9")
            for p in paths
        ],
        *[
            (f"{SITE_ORIGIN}/tips/{t['slug']}/", t.get("date", updated_at), "monthly", "0.8")
            for t in tips
        ],
    ]
    entries = "\n".join(
        f"""  <url>
    <loc>{esc(loc)}</loc>
    <lastmod>{esc(lastmod)}</lastmod>
    <changefreq>{freq}</changefreq>
    <priority>{prio}</priority>
  </url>"""
        for loc, lastmod, freq, prio in urls
    )
    return (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        f"{entries}\n"
        "</urlset>\n"
    )


def main() -> None:
    paths_doc = json.loads((ROOT / "data" / "learning-paths.json").read_text(encoding="utf-8"))
    tips_doc = json.loads((ROOT / "data" / "weekly-tips.json").read_text(encoding="utf-8"))
    eco_doc = json.loads((ROOT / "data" / "ecosystem.json").read_text(encoding="utf-8"))

    paths = paths_doc.get("paths", [])
    tips = tips_doc.get("tips", [])
    sites = eco_doc.get("sites", [])
    updated_at = paths_doc.get("updatedAt", "2026-11-29")

    generated: list[str] = []

    for path in paths:
        out_dir = ROOT / "rutas" / path["id"]
        out_dir.mkdir(parents=True, exist_ok=True)
        out_file = out_dir / "index.html"
        out_file.write_text(build_path_page(path, paths, sites), encoding="utf-8")
        generated.append(str(out_file.relative_to(ROOT)))

    for idx, tip in enumerate(tips):
        out_dir = ROOT / "tips" / tip["slug"]
        out_dir.mkdir(parents=True, exist_ok=True)
        out_file = out_dir / "index.html"
        out_file.write_text(build_tip_page(tip, idx, tips, sites), encoding="utf-8")
        generated.append(str(out_file.relative_to(ROOT)))

    sitemap_file = ROOT / "sitemap.xml"
    sitemap_file.write_text(build_sitemap(paths, tips, updated_at), encoding="utf-8")
    generated.append("sitemap.xml")

    robots_file = ROOT / "robots.txt"
    robots_file.write_text(
        f"User-agent: *\nAllow: /\n\nSitemap: {SITE_ORIGIN}/sitemap.xml\n",
        encoding="utf-8",
    )
    generated.append("robots.txt")

    print(f"[CodeLabStudio] Generados {len(generated)} archivos estáticos:")
    for item in generated:
        print(f"  - {item}")


if __name__ == "__main__":
    main()
