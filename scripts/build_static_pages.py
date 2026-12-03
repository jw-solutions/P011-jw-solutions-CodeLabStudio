#!/usr/bin/env python3
"""Generador estático ultraligero para CodeLabStudio.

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
SUPPORTED_LANGS = ("es", "en", "pt-BR", "pt-PT", "fr", "de", "it")
CSP_POLICY = (
    "default-src 'self'; script-src 'self' https://*.googletagmanager.com; "
    "style-src 'self'; font-src 'self'; "
    "img-src 'self' data: https://*.google-analytics.com https://*.googletagmanager.com; "
    "connect-src 'self' https://api.jw-solutions.com https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com; "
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


def render_hreflang_links(canonical_url: str) -> str:
    lines = [f'  <link rel="alternate" hreflang="es" href="{esc(canonical_url)}">']
    for code in SUPPORTED_LANGS[1:]:
        lines.append(f'  <link rel="alternate" hreflang="{code}" href="{esc(canonical_url)}?lang={code}">')
    lines.append(f'  <link rel="alternate" hreflang="x-default" href="{esc(canonical_url)}">')
    return "\n".join(lines)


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
    hreflangs = render_hreflang_links(canonical_url)

    return f"""<!DOCTYPE html>
<html lang="es" data-i18n-root="{rel_root}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="Content-Security-Policy" content="{CSP_POLICY}">
  <meta name="cls-api-base" content="https://api.jw-solutions.com">
  <meta name="referrer" content="strict-origin-when-cross-origin">
  <title>{esc(title)}</title>
  <meta name="description" content="{esc(description)}">
  <meta name="robots" content="index, follow">
  <link rel="canonical" href="{esc(canonical_url)}">
{hreflangs}
  <link rel="icon" href="{rel_root}assets/svg/favicon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" sizes="180x180" href="{rel_root}assets/img/apple-touch-icon.png">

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
  <a class="skip-link" href="#main" data-i18n="skipToContent">Saltar al contenido principal</a>

  <header class="site-header" id="header">
    <div class="container header-inner">
      <a href="{rel_root}index.html#inicio" class="brand-link" aria-label="CodeLabStudio Inicio" data-i18n-aria="brandHomeAria">
        <img src="{rel_root}assets/svg/logo-codelabstudio.svg" alt="CodeLabStudio" width="232" height="36">
      </a>

      <button type="button" class="nav-toggle" id="nav-toggle" aria-expanded="false" aria-controls="site-nav" aria-label="Abrir menú de navegación" data-i18n="menuToggle" data-i18n-aria="menuToggleAria">
        MENÚ
      </button>

      <nav class="site-nav" id="site-nav" aria-label="Navegación principal" data-i18n-aria="navMainAria">
        <ul class="nav-list">
          <li><a class="nav-link" href="{rel_root}index.html#rutas" data-i18n="navPaths">Rutas de Aprendizaje</a></li>
          <li><a class="nav-link" href="{rel_root}index.html#weekly-tips" data-i18n="navTips">Weekly Tips</a></li>
          <li><a class="nav-link" href="{rel_root}index.html#planes" data-i18n="navPlans">Planes</a></li>
          <li><a class="nav-link" href="{rel_root}index.html#certificados" data-i18n="navCerts">Certificados</a></li>
          <li><a class="nav-link" href="#ecosystem-network" data-i18n="navEcosystem">Ecosistema</a></li>
          <li>
            <button type="button" id="cls-btn-account" class="nav-account-btn" data-i18n="accountBtn">Suscribirme / Cuenta</button>
            <span id="cls-user-badge" class="nav-user-badge" hidden></span>
            <button type="button" id="cls-btn-logout" class="nav-account-btn" hidden data-i18n="logoutBtn">Cerrar sesión</button>
          </li>
          <li>
            <select id="cls-ui-lang" class="cls-lang-select" aria-label="Idioma de la interfaz" data-i18n-aria="uiLang">
              <option value="es" selected>ES · Español</option>
              <option value="en">EN · English</option>
              <option value="pt-BR">PT-BR · Português (Brasil)</option>
              <option value="pt-PT">PT-PT · Português (Portugal)</option>
              <option value="fr">FR · Français</option>
              <option value="de">DE · Deutsch</option>
              <option value="it">IT · Italiano</option>
            </select>
          </li>
        </ul>
      </nav>
    </div>
  </header>

  <main id="main">
{body_html}
  </main>

  <dialog class="cls-dialog" id="cls-auth-modal" aria-labelledby="cls-auth-title">
    <div class="cls-dialog-head">
      <h2 id="cls-auth-title" class="outcomes-title" data-i18n="authTitle">Cuenta y Suscripción</h2>
      <button type="button" class="btn btn--secondary" data-cls-close data-i18n="closeModal">Cerrar</button>
    </div>
    <div class="cls-tabs" role="tablist">
      <button type="button" role="tab" class="cls-tab" data-cls-auth-tab="register" aria-selected="true" data-i18n="authTabRegister">Crear cuenta</button>
      <button type="button" role="tab" class="cls-tab" data-cls-auth-tab="login" aria-selected="false" data-i18n="authTabLogin">Iniciar sesión</button>
    </div>
    <form id="cls-auth-form" class="cls-form" novalidate>
      <label class="cls-field">
        <span data-i18n="authEmailLabel">Correo electrónico</span>
        <input class="cls-input" name="email" type="email" required maxlength="254" autocomplete="email">
      </label>
      <label class="cls-field">
        <span data-i18n="authPassLabel">Contraseña</span>
        <input class="cls-input" name="password" type="password" required minlength="10" maxlength="128" autocomplete="new-password">
      </label>
      <p id="cls-auth-hint" class="plan-sub" data-i18n="authPassHint">Mínimo 10 caracteres. Protegida con Argon2id en el servidor.</p>
      <button type="submit" id="cls-auth-submit" class="btn btn--primary" data-i18n="authSubmitRegister">Crear cuenta y sincronizar</button>
      <p id="cls-auth-status" class="cls-status-msg" role="status" aria-live="polite"></p>
    </form>
  </dialog>

  <footer class="site-footer" id="footer">
    <div class="container">
      <section class="network-block" id="ecosystem-network" aria-labelledby="network-heading">
        <div class="network-header">
          <h2 id="network-heading" class="network-title" aria-label="Más sitios de jw-solutions" data-i18n-aria="networkAria">
            <span class="network-plus" aria-hidden="true">+</span>
            <span class="network-brand">jw-solutions</span>
          </h2>
          <p class="network-subtitle" data-i18n="networkSubtitle">Sitios y herramientas activas del ecosistema JW Solutions.</p>
        </div>

        <div class="network-grid" id="ecosystem-network-grid" data-manifest="{rel_root}data/ecosystem.json" data-home-href="{rel_root}index.html">
{network_cards}
        </div>
      </section>

      <div class="footer-bottom">
        <p data-i18n="footerCopyright">© 2026 CodeLabStudio</p>
        <div class="footer-links-inline">
          <a href="{rel_root}index.html#rutas" data-i18n="footerPaths">Rutas</a>
          <a href="{rel_root}index.html#weekly-tips" data-i18n="footerTips">Weekly Tips</a>
          <a href="https://jw-solutions.com/privacidad/" target="_blank" rel="noopener noreferrer" data-i18n="footerPrivacy">Privacidad</a>
          <a href="https://jw-solutions.com/terminos/" target="_blank" rel="noopener noreferrer" data-i18n="footerTerms">Términos</a>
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
        tier = stage.get("tier")
        tier_html = ""
        pro_cta_html = ""
        if tier == "free":
            tier_html = '<span class="stage-tier-badge stage-tier-badge--free" data-i18n="stageTierFree">Plan Básico ($0)</span>'
        elif tier == "pro":
            tier_html = '<span class="stage-tier-badge stage-tier-badge--pro" data-i18n="stageTierPro">Plan Pro</span>'
            pro_cta_html = '<a class="stage-pro-cta" href="../../index.html#planes" data-i18n="stageUnlockProCta">Activar Trial / Plan Pro →</a>'

        steps_html_parts.append(
            f"""              <li class="roadmap-step" data-step-id="{esc(stage["id"])}">
                <span class="step-badge" aria-hidden="true">{esc(stage["step"])}</span>
                <div>
                  <div class="step-head">
                    <h3 class="step-title">{esc(stage["title"])}</h3>
                    <div class="step-head-meta">
                      {tier_html}
                      <span class="step-duration">{esc(stage["duration"])}</span>
                    </div>
                  </div>
                  <p class="step-deliverable">Entregable: {esc(stage["deliverable"])}</p>
                  <div class="step-topics">
{topics}
                  </div>
                  <div class="step-actions-row">
                    <button type="button" class="step-toggle" data-step-toggle="{esc(stage["id"])}" aria-pressed="false">
                      Marcar etapa como completada
                    </button>
                    {pro_cta_html}
                  </div>
                </div>
              </li>"""
        )
    steps_html = "\n".join(steps_html_parts)

    other_links = "\n".join(
        f"""            <a class="detail-nav-card" href="../{esc(p["id"])}/" data-other-path-id="{esc(p["id"])}">
              <span class="path-code">{esc(p["code"])} · {esc(p["estimatedHours"])} h</span>
              <span class="detail-nav-title">{esc(p["title"])}</span>
            </a>"""
        for p in all_paths
        if p["id"] != path["id"]
    )

    body_html = f"""    <section class="section detail-hero" aria-labelledby="detail-title">
      <div class="container">
        <nav class="breadcrumb" aria-label="Ruta de navegación" data-i18n-aria="breadcrumbAria">
          <ol class="breadcrumb-list">
            <li><a href="../../index.html" data-i18n="breadcrumbHome">Inicio</a></li>
            <li><a href="../../index.html#rutas" data-i18n="navPaths">Rutas de Aprendizaje</a></li>
            <li aria-current="page">{esc(path["code"])}</li>
          </ol>
        </nav>

        <div class="path-detail-header">
          <div>
            <div class="path-detail-meta">
              <span class="meta-pill meta-pill--accent" id="detail-path-code">{esc(path["code"])} · {esc(path["badge"])}</span>
              <span class="meta-pill" id="detail-path-level">{esc(path["level"])}</span>
              <span class="meta-pill" id="detail-path-hours">{esc(path["estimatedHours"])} horas estimadas</span>
              <span class="meta-pill" id="detail-path-stages">{len(path.get("roadmap", []))} etapas</span>
            </div>
            <h1 id="detail-title" class="hero-title">{esc(path["title"])}</h1>
            <p id="detail-summary" class="hero-desc">{esc(path["summary"])}</p>
          </div>

          <div class="path-progress-box" id="detail-progress-box" data-path-id="{esc(path["id"])}">
            <div class="progress-label">
              <span data-i18n="localProgress">Progreso local</span>
              <span id="detail-progress-text">0/{len(path.get("roadmap", []))} (0%)</span>
            </div>
            <progress class="cls-progress" id="detail-progress-bar" value="0" max="100" aria-label="Progreso en {esc(path["title"])}"></progress>
            <a class="btn btn--primary btn--formatter" href="https://formatter.jw-solutions.com/" target="_blank" rel="noopener noreferrer">
              <span data-i18n="practiceFormatter">Practicar código en Code Formatter ↗</span>
              <span class="sr-only" data-i18n="opensNewTab">(se abre en una pestaña nueva)</span>
            </a>
          </div>
        </div>

        <p class="sr-only" id="detail-status" role="status" aria-live="polite"></p>
      </div>
    </section>

    <section class="section section--light" aria-labelledby="roadmap-section-title">
      <div class="container">
        <div class="path-detail-grid">
          <aside class="outcomes-panel" aria-label="Lo que aprenderás en esta ruta" data-i18n-aria="outcomesAria">
            <h2 class="outcomes-title" data-i18n="outcomesTitle">Lo que aprenderás al finalizar</h2>
            <ul class="outcomes-list">
{outcomes_html}
            </ul>
            <div class="roles-list" aria-label="Perfiles objetivo" data-i18n-aria="rolesAria">
{roles_html}
            </div>
          </aside>

          <div class="roadmap-panel">
            <div class="roadmap-header">
              <h2 id="roadmap-section-title" class="roadmap-title" data-i18n="roadmapTitle">Mapa de ruta secuencial</h2>
              <button type="button" class="roadmap-toggle" id="roadmap-toggle-btn" aria-expanded="true" aria-controls="roadmap-panel-content">
                <span class="roadmap-toggle-label" data-i18n="roadmapCollapse">Ocultar etapas</span>
                <span class="roadmap-chevron" aria-hidden="true">▾</span>
              </button>
            </div>
            <div class="roadmap-collapse" id="roadmap-panel-content">
              <ol class="roadmap-list">
{steps_html}
              </ol>
            </div>
          </div>
        </div>

        <div class="detail-back-row">
          <a class="btn btn--secondary" href="../../index.html#rutas" data-i18n="backAllPaths">← Volver a todas las rutas</a>
          <a class="btn btn--primary btn--formatter" href="https://formatter.jw-solutions.com/" target="_blank" rel="noopener noreferrer">
            <span data-i18n="practiceFormatter">Practicar código en Code Formatter ↗</span>
            <span class="sr-only" data-i18n="opensNewTab">(se abre en una pestaña nueva)</span>
          </a>
        </div>
      </div>
    </section>

    {"" if path["id"] != "github-portfolio" else '''<section class="section" id="carta-presentacion" aria-labelledby="cover-title">
      <div class="container">
        <div class="section-header">
          <span class="section-tag" data-i18n="coverTag">Carrera · Plan Pro (Vista Previa en Plan Básico)</span>
          <h2 id="cover-title" class="section-title" data-i18n="coverTitle">Generador de Carta de Presentación Adaptable</h2>
          <p class="section-desc" data-i18n="coverDesc">Adapta tu carta de presentación a tu perfil personal, stack y proyectos de GitHub en los 7 idiomas. Procesamiento 100% en tu navegador sin enviar datos personales a servidores.</p>
        </div>
        <div class="cover-grid">
          <form class="cover-panel cls-form" id="cls-cover-form" novalidate>
            <div class="cert-card-head">
              <span class="cert-badge" id="cls-cover-mode-badge" data-i18n="coverModeFree">Vista previa · Plan Básico ($0)</span>
            </div>
            <label class="cls-field"><span data-i18n="coverLabelName">Nombre completo</span><input class="cls-input" name="fullName" type="text" maxlength="120" placeholder="Ej. Andrea Morales" data-i18n-placeholder="coverPlaceholderName"></label>
            <label class="cls-field"><span data-i18n="coverLabelRole">Rol o puesto objetivo</span><input class="cls-input" name="targetRole" type="text" maxlength="120" placeholder="Ej. Desarrolladora Frontend / Full-Stack" data-i18n-placeholder="coverPlaceholderRole"></label>
            <label class="cls-field"><span data-i18n="coverLabelStack">Stack técnico / habilidades clave</span><input class="cls-input" name="techStack" type="text" maxlength="220" placeholder="Ej. JavaScript, TypeScript, HTML5, CSS3, Git, SQL" data-i18n-placeholder="coverPlaceholderStack"></label>
            <label class="cls-field"><span data-i18n="coverLabelProjects">Proyectos destacados en GitHub y logro principal</span><textarea class="cls-textarea" name="githubProjects" maxlength="320" placeholder="Ej. Portafolio en GitHub Pages con pruebas automatizadas y 99 en Lighthouse" data-i18n-placeholder="coverPlaceholderProjects"></textarea></label>
            <label class="cls-field"><span data-i18n="coverLabelCompany">Empresa o tipo de oportunidad destino</span><input class="cls-input" name="targetCompany" type="text" maxlength="120" placeholder="Ej. Equipo de Ingeniería en Acme Tech" data-i18n-placeholder="coverPlaceholderCompany"></label>
            <label class="cls-field"><span data-i18n="coverLabelTone">Enfoque / tono de la carta</span><select class="cls-input" name="tone"><option value="technical" data-i18n="coverToneTechnical">Técnico / Proyectos</option><option value="executive" data-i18n="coverToneExecutive">Directo / Ejecutivo</option><option value="entry" data-i18n="coverToneEntry">Primer Empleo / Transición</option></select></label>
            <div class="cert-card-actions">
              <button type="submit" class="btn btn--primary" data-i18n="coverGenerateBtn">Generar carta</button>
              <button type="button" id="cls-cover-clear" class="btn btn--secondary" data-i18n="coverClearBtn">Limpiar</button>
            </div>
          </form>
          <div class="cover-panel">
            <h3 class="outcomes-title" data-i18n="coverOutputLabel">Resultado de la carta de presentación</h3>
            <pre class="cover-output-box" id="cls-cover-output" role="region" aria-live="polite" aria-label="Resultado de la carta de presentación" data-i18n-aria="coverOutputLabel"></pre>
            <div class="cert-card-actions">
              <button type="button" id="cls-cover-copy" class="btn btn--primary" data-i18n="coverCopyBtn">Copiar carta de presentación</button>
              <a id="cls-cover-unlock" class="btn btn--secondary" href="../../index.html#planes" data-i18n="coverUnlockBtn">Desbloquear carta completa (Trial 7d / Pro)</a>
            </div>
            <p class="cls-status-msg" id="cls-cover-status" role="status" aria-live="polite"></p>
          </div>
        </div>
      </div>
    </section>'''}

    <section class="section" aria-labelledby="other-paths-title">
      <div class="container">
        <h2 id="other-paths-title" class="cls-top-heading" data-i18n="otherPathsTitle">Otras rutas en CodeLabStudio</h2>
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
            f"""          <a class="detail-nav-card" href="../{esc(prev_tip["slug"])}/" data-nav-tip-slug="{esc(prev_tip["slug"])}" data-nav-dir="prev">
            <span class="path-code">← Anterior · {esc(prev_tip["week"])}</span>
            <span class="detail-nav-title">{esc(prev_tip["title"])}</span>
          </a>"""
        )
    if next_tip:
        nav_cards.append(
            f"""          <a class="detail-nav-card" href="../{esc(next_tip["slug"])}/" data-nav-tip-slug="{esc(next_tip["slug"])}" data-nav-dir="next">
            <span class="path-code">Siguiente · {esc(next_tip["week"])} →</span>
            <span class="detail-nav-title">{esc(next_tip["title"])}</span>
          </a>"""
        )

    body_html = f"""    <section class="section detail-hero" aria-labelledby="tip-page-title">
      <div class="container detail-article" data-tip-slug="{esc(tip["slug"])}">
        <nav class="breadcrumb" aria-label="Ruta de navegación" data-i18n-aria="breadcrumbAria">
          <ol class="breadcrumb-list">
            <li><a href="../../index.html" data-i18n="breadcrumbHome">Inicio</a></li>
            <li><a href="../../index.html#weekly-tips" data-i18n="navTips">Weekly Tips</a></li>
            <li aria-current="page">{esc(tip["week"])}</li>
          </ol>
        </nav>

        <div class="cls-meta">
          <span class="cls-cat-badge" id="detail-tip-category">{esc(tip["category"])}</span>
          <time id="detail-tip-date" datetime="{esc(tip["date"])}">{esc(tip["week"])} · {format_date_es(tip["date"])}</time>
          <span id="detail-tip-readtime">{esc(tip.get("readTime", 4))} min lectura</span>
        </div>

        <h1 id="tip-page-title" class="hero-title">{esc(tip["title"])}</h1>
        <p id="detail-tip-excerpt" class="hero-desc">{esc(tip["excerpt"])}</p>

        <figure class="detail-figure">
          <img class="cls-media-img" src="../../{esc(tip["cover"])}" alt="{esc(tip.get("coverAlt", tip["title"]))}" width="1200" height="675" decoding="async">
        </figure>

        <div class="detail-code-section">
          <h2 class="outcomes-title" data-i18n="recommendedPattern">Patrón recomendado</h2>
          <pre class="tip-code-block"><code id="detail-code-snippet">{esc(tip["codeSnippet"])}</code></pre>
          <div class="tip-modal-actions">
            <button type="button" class="btn btn--primary" id="detail-copy-btn" data-i18n="copySnippet">Copiar snippet</button>
            <span class="copy-feedback" id="detail-copy-feedback" role="status" aria-live="polite"></span>
          </div>
        </div>

        <div class="tip-takeaway">
          <strong data-i18n="takeawayLabel">Regla clave:</strong> <span id="detail-tip-takeaway-text">{esc(tip["takeaway"])}</span>
        </div>

        <div class="detail-back-row">
          <a class="btn btn--secondary" href="../../index.html#weekly-tips" data-i18n="backWeeklyTips">← Volver a Weekly Tips</a>
          <a class="btn btn--secondary" href="https://formatter.jw-solutions.com/" target="_blank" rel="noopener noreferrer">
            <span data-i18n="tryInFormatter">Probar en Code Formatter ↗</span>
            <span class="sr-only" data-i18n="opensNewTab">(se abre en una pestaña nueva)</span>
          </a>
        </div>

        <div class="detail-nav-grid" aria-label="Navegación entre Weekly Tips" data-i18n-aria="tipsNavAria">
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
