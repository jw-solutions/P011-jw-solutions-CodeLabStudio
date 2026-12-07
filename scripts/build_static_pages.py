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


ECO_ICON_SVGS = {
    "hub": (
        '<svg class="eco-logo" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">'
        '<polygon points="12 2 22 8.5 22 15.5 12 22 2 15.5 2 8.5 12 2"></polygon>'
        '<line x1="12" y1="22" x2="12" y2="15.5"></line>'
        '<polyline points="22 8.5 12 15.5 2 8.5"></polyline>'
        "</svg>"
    ),
    "academy": (
        '<svg class="eco-logo" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">'
        '<rect x="3" y="4" width="18" height="14" rx="2"></rect>'
        '<polyline points="9 9 6 11 9 13"></polyline>'
        '<polyline points="15 9 18 11 15 13"></polyline>'
        '<line x1="8" y1="21" x2="16" y2="21"></line>'
        "</svg>"
    ),
    "formatter": (
        '<svg class="eco-logo" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">'
        '<rect x="2" y="2" width="20" height="20" rx="5"></rect>'
        '<path d="M8 7C6.6 7 6.3 7.8 6.3 9v1.5c0 .9-.6 1.3-1.3 1.5.7.2 1.3.6 1.3 1.5V15c0 1.2.3 2 1.7 2"></path>'
        '<path d="M16 7c1.4 0 1.7.8 1.7 2v1.5c0 .9.6 1.3 1.3 1.5-.7.2-1.3.6-1.3 1.5V15c0 1.2-.3 2-1.7 2"></path>'
        '<text x="12" y="12.4" text-anchor="middle" dominant-baseline="central" fill="currentColor" stroke="none" font-size="6.4" font-weight="800">CF</text>'
        "</svg>"
    ),
    "calculator": (
        '<svg class="eco-logo" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
        '<rect x="3" y="3" width="18" height="18" rx="4"></rect>'
        '<path d="M11.5 6.8v10.4M14 9.6a3 3 0 1 0 0 4.8"></path>'
        '<circle cx="16.8" cy="12" r="1.1" fill="currentColor" stroke="none"></circle>'
        "</svg>"
    ),
}


def render_network_cards(sites: list[dict], rel_root: str) -> str:
    items: list[str] = []
    for site in sites:
        is_current = bool(site.get("current"))
        item_cls = "eco-item is-current" if is_current else "eco-item"
        tip_id = f'eco-tip-{esc(site["id"])}'
        icon_svg = ECO_ICON_SVGS.get(str(site.get("icon") or "hub"), ECO_ICON_SVGS["hub"])
        if is_current:
            link_attrs = f'href="{rel_root}index.html" aria-current="page" aria-describedby="{tip_id}"'
        else:
            link_attrs = (
                f'href="{esc(site["url"])}" target="_blank" rel="noopener noreferrer" '
                f'aria-describedby="{tip_id}"'
            )
        items.append(
            f"""          <div class="{item_cls}">
            <a class="eco-link" {link_attrs}>
              <span class="eco-left">
                {icon_svg}
                <span class="eco-name">{esc(site["name"])}</span>
              </span>
              <span class="eco-tag">{esc(site["tag"])}</span>
            </a>
            <div class="eco-tooltip" id="{tip_id}" role="tooltip">{esc(site["summary"])}</div>
          </div>"""
        )
    return "\n".join(items)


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
  <link rel="stylesheet" href="{rel_root}assets/css/seasonal-ambient.css">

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

      <nav class="site-nav" id="site-nav" aria-label="Navegación principal" data-i18n-aria="navMainAria">
        <ul class="nav-list">
          <li><a class="nav-link" href="{rel_root}index.html#rutas" data-i18n="navPaths">Rutas de Aprendizaje</a></li>
          <li><a class="nav-link" href="{rel_root}index.html#weekly-tips" data-i18n="navTips">Weekly Tips</a></li>
          <li><a class="nav-link" href="{rel_root}index.html#planes" data-i18n="navPlans">Planes</a></li>
          <li><a class="nav-link" href="{rel_root}index.html#certificados" data-i18n="navCerts">Certificados</a></li>
          <li><a class="nav-link" href="#ecosystem-network" data-i18n="navEcosystem">Ecosistema</a></li>
        </ul>
      </nav>

      <div class="header-actions">
        <div class="nav-account-item">
          <button type="button" id="cls-btn-account" class="nav-account-btn" data-i18n="accountBtn">Suscribirme / Cuenta</button>
          <span id="cls-user-badge" class="nav-user-badge" hidden></span>
          <button type="button" id="cls-btn-logout" class="nav-account-btn" hidden data-i18n="logoutBtn">Cerrar sesión</button>
        </div>
        <div class="nav-lang-item">
          <select id="cls-ui-lang" class="cls-lang-select" aria-label="Idioma de la interfaz" data-i18n-aria="uiLang">
            <option value="es" selected>ES · Español</option>
            <option value="en">EN · English</option>
            <option value="pt-BR">PT-BR · Português (Brasil)</option>
            <option value="pt-PT">PT-PT · Português (Portugal)</option>
            <option value="fr">FR · Français</option>
            <option value="de">DE · Deutsch</option>
            <option value="it">IT · Italiano</option>
          </select>
        </div>
        <button type="button" class="nav-toggle" id="nav-toggle" aria-expanded="false" aria-controls="site-nav" aria-label="Abrir menú de navegación" data-i18n="menuToggle" data-i18n-aria="menuToggleAria">
          MENÚ
        </button>
      </div>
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

        <div class="ecosystem-strip" id="ecosystem-strip" data-manifest="{rel_root}data/ecosystem.json" data-home-href="{rel_root}index.html">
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
            <div class="outcomes-header-row">
              <h2 class="outcomes-title" data-i18n="outcomesTitle">Lo que aprenderás al finalizar</h2>
              <span class="outcomes-count-pill" id="detail-outcomes-count">{len(path.get("learningOutcomes", []))} competencias clave</span>
            </div>
            <button type="button" class="disclosure-toggle" data-disclosure-toggle aria-expanded="false" aria-controls="detail-outcomes-content" data-i18n-expand="outcomesExpand" data-i18n-collapse="outcomesCollapse">
              <span class="disclosure-label" data-i18n="outcomesExpand">Ver competencias clave</span>
              <span class="disclosure-chevron" aria-hidden="true">▾</span>
            </button>
            <div class="disclosure-panel" id="detail-outcomes-content" hidden>
              <ul class="outcomes-list">
{outcomes_html}
              </ul>
              <div class="roles-list" aria-label="Perfiles objetivo" data-i18n-aria="rolesAria">
{roles_html}
              </div>
            </div>
          </aside>

          <div class="roadmap-panel">
            <div class="roadmap-header">
              <h2 id="roadmap-section-title" class="roadmap-title" data-i18n="roadmapTitle">Mapa de ruta secuencial</h2>
              <button type="button" class="roadmap-toggle" id="roadmap-toggle-btn" aria-expanded="false" aria-controls="roadmap-panel-content">
                <span class="roadmap-toggle-label" data-i18n="roadmapExpand">Mostrar etapas</span>
                <span class="roadmap-chevron" aria-hidden="true">▾</span>
              </button>
            </div>
            <div class="roadmap-collapse is-collapsed" id="roadmap-panel-content" hidden>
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
        <div class="disclosure-bar">
          <button type="button" class="disclosure-toggle" data-disclosure-toggle aria-expanded="false" aria-controls="cover-route-body" data-i18n-expand="coverExpandBtn" data-i18n-collapse="coverCollapseBtn">
            <span class="disclosure-label" data-i18n="coverExpandBtn">Abrir generador de carta</span>
            <span class="disclosure-chevron" aria-hidden="true">▾</span>
          </button>
        </div>
        <div class="disclosure-panel" id="cover-route-body" hidden>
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
      </div>
    </section>'''}

    {"" if path["id"] != "incident-debugging-prod" else '''<section class="section" id="incident-simulator" aria-labelledby="inc-sim-title">
      <div class="container">
        <div class="section-header">
          <span class="section-tag" data-i18n="incSimTag">Laboratorio Interactivo · Plan Básico (Demo) + Plan Pro</span>
          <h2 id="inc-sim-title" class="section-title" data-i18n="incSimTitle">Simulador de Crisis en Producción</h2>
          <p class="section-desc" data-i18n="incSimDesc">Practica triaje real con logs estructurados y métricas simuladas. Escenario 1 abierto en Plan Básico ($0); los 4 escenarios completos se desbloquean con Trial 7d o Plan Pro.</p>
        </div>

        <div class="disclosure-bar">
          <button type="button" class="disclosure-toggle" data-disclosure-toggle aria-expanded="false" aria-controls="inc-sim-body" data-i18n-expand="labExpandBtn" data-i18n-collapse="labCollapseBtn">
            <span class="disclosure-label" data-i18n="labExpandBtn">Abrir laboratorio interactivo</span>
            <span class="disclosure-chevron" aria-hidden="true">▾</span>
          </button>
        </div>

        <div class="disclosure-panel" id="inc-sim-body" hidden>
        <div class="inc-triage-box">
          <div class="inc-triage-head">
            <h3 class="outcomes-title" data-i18n="incTriageTitle">Checklist rápido de triaje (&lt;10 min)</h3>
            <span class="cert-badge" id="inc-triage-status" role="status" aria-live="polite">Triaje: 0/4 verificados</span>
          </div>
          <ul class="inc-triage-list" id="inc-triage-list"></ul>
        </div>

        <div class="inc-scen-tabs" id="inc-sim-tabs" role="group" aria-label="Seleccionar escenario del simulador de crisis" data-i18n-aria="incSimTabsAria"></div>
        <div class="inc-sim-stage" id="inc-sim-stage"></div>
        <p class="sr-only" id="inc-sim-status" role="status" aria-live="polite"></p>
        </div>
      </div>
    </section>

    <section class="section section--light" id="postmortem-generator" aria-labelledby="inc-pm-title">
      <div class="container">
        <div class="section-header">
          <span class="section-tag" data-i18n="incPmTag">Portafolio y Entrevistas · 100% en tu navegador</span>
          <h2 id="inc-pm-title" class="section-title" data-i18n="incPmTitle">Generador de Postmortem Técnico y Caso de Estudio para CV/GitHub</h2>
          <p class="section-desc" data-i18n="incPmDesc">Documenta un incidente resuelto y obtén al instante POSTMORTEM.md para GitHub y un resumen de impacto listo para tu CV, LinkedIn y entrevistas técnicas.</p>
        </div>

        <div class="disclosure-bar">
          <button type="button" class="disclosure-toggle" data-disclosure-toggle aria-expanded="false" aria-controls="inc-pm-body" data-i18n-expand="genExpandBtn" data-i18n-collapse="genCollapseBtn">
            <span class="disclosure-label" data-i18n="genExpandBtn">Abrir generador para CV/GitHub</span>
            <span class="disclosure-chevron" aria-hidden="true">▾</span>
          </button>
        </div>

        <div class="disclosure-panel" id="inc-pm-body" hidden>
        <div class="cover-grid">
          <form class="cover-panel cls-form" id="cls-pm-form" novalidate>
            <div class="cert-card-head">
              <span class="cert-badge" id="cls-pm-mode-badge" data-i18n="incPmModeFree">Vista previa · Plan Básico ($0)</span>
            </div>

            <div class="cls-field">
              <label for="inc-pm-system" data-i18n="incPmLabelSystem">Sistema o servicio afectado *</label>
              <input id="inc-pm-system" class="cls-input" name="system" type="text" required maxlength="140" placeholder="Ej. Checkout web y endpoint /api/orders/confirm" data-i18n-placeholder="incPmPlaceholderSystem">
            </div>

            <div class="cls-field">
              <label for="inc-pm-symptoms" data-i18n="incPmLabelSymptoms">Síntomas y métricas observadas</label>
              <input id="inc-pm-symptoms" class="cls-input" name="symptoms" type="text" maxlength="260" placeholder="Ej. p95 subió a 3.8 s y 14% de errores 409 en móvil" data-i18n-placeholder="incPmPlaceholderSymptoms">
            </div>

            <div class="cls-field">
              <label for="inc-pm-diagnosis" data-i18n="incPmLabelDiagnosis">Pasos de diagnóstico y evidencia en logs/DevTools</label>
              <textarea id="inc-pm-diagnosis" class="cls-textarea" name="diagnosis" maxlength="320" placeholder="Ej. Network throttling + correlation_id mostró doble envío concurrente" data-i18n-placeholder="incPmPlaceholderDiagnosis"></textarea>
            </div>

            <div class="cls-field">
              <label for="inc-pm-rootcause" data-i18n="incPmLabelRootCause">Causa raíz verificada (5 Whys) *</label>
              <textarea id="inc-pm-rootcause" class="cls-textarea" name="rootCause" required maxlength="320" placeholder="Ej. Falta de bloqueo en vuelo e Idempotency-Key en confirmaciones" data-i18n-placeholder="incPmPlaceholderRootCause"></textarea>
            </div>

            <div class="cls-field">
              <label for="inc-pm-fix" data-i18n="incPmLabelFix">Corrección y mitigación aplicada</label>
              <input id="inc-pm-fix" class="cls-input" name="fix" type="text" maxlength="320" placeholder="Ej. AbortController + botón bloqueado + Idempotency-Key en API" data-i18n-placeholder="incPmPlaceholderFix">
            </div>

            <div class="cls-field">
              <label for="inc-pm-prevention" data-i18n="incPmLabelPrevention">Medida preventiva y seguimiento</label>
              <input id="inc-pm-prevention" class="cls-input" name="prevention" type="text" maxlength="320" placeholder="Ej. Prueba automatizada de doble clic y alerta p95 > 1.5 s" data-i18n-placeholder="incPmPlaceholderPrevention">
            </div>

            <div class="cert-card-actions">
              <button type="submit" class="btn btn--primary" data-i18n="incPmGenerateBtn">Generar Postmortem y Caso CV</button>
              <button type="button" id="cls-pm-sample" class="btn btn--secondary" data-i18n="incPmSampleBtn">Cargar ejemplo</button>
              <button type="button" id="cls-pm-clear" class="btn btn--secondary" data-i18n="incPmClearBtn">Limpiar</button>
            </div>
          </form>

          <div class="cover-panel inc-pm-outputs">
            <h3 class="outcomes-title" data-i18n="incPmMdLabel">Salida Markdown (POSTMORTEM.md)</h3>
            <pre class="cover-output-box inc-pm-box" id="cls-pm-md-output" role="region" aria-live="polite" aria-label="Salida Markdown (POSTMORTEM.md)" data-i18n-aria="incPmMdLabel"></pre>
            <div class="cert-card-actions">
              <button type="button" id="cls-pm-copy-md" class="btn btn--primary" data-i18n="incPmCopyMdBtn">Copiar POSTMORTEM.md</button>
            </div>

            <h3 class="outcomes-title" data-i18n="incPmCvLabel">Resumen de impacto para CV / LinkedIn y entrevista</h3>
            <pre class="cover-output-box inc-pm-box" id="cls-pm-cv-output" role="region" aria-live="polite" aria-label="Resumen de impacto para CV / LinkedIn y entrevista" data-i18n-aria="incPmCvLabel"></pre>
            <div class="cert-card-actions">
              <button type="button" id="cls-pm-copy-cv" class="btn btn--secondary" data-i18n="incPmCopyCvBtn">Copiar resumen CV</button>
              <a id="cls-pm-unlock" class="btn btn--secondary" href="../../index.html#planes" data-i18n="incPmUnlockBtn">Desbloquear exportación completa (Trial 7d / Pro)</a>
            </div>
            <p class="cls-status-msg" id="cls-pm-status" role="status" aria-live="polite"></p>
          </div>
        </div>
        </div>
      </div>
    </section>'''}

    {"" if path["id"] != "git-workflows-code-review" else '''<section class="section" id="git-review-lab" aria-labelledby="git-sim-title">
      <div class="container">
        <div class="section-header">
          <span class="section-tag" data-i18n="gitSimTag">Laboratorio Interactivo · Plan Básico (Demo) + Plan Pro</span>
          <h2 id="git-sim-title" class="section-title" data-i18n="gitSimTitle">Simulador de Conflictos de Merge y Code Review</h2>
          <p class="section-desc" data-i18n="gitSimDesc">Resuelve conflictos reales y revisa PRs críticos sin romper main. Escenario 1 abierto en Plan Básico ($0); los 4 escenarios completos se desbloquean con Trial 7d o Plan Pro.</p>
        </div>

        <div class="disclosure-bar">
          <button type="button" class="disclosure-toggle" data-disclosure-toggle aria-expanded="false" aria-controls="git-sim-body" data-i18n-expand="labExpandBtn" data-i18n-collapse="labCollapseBtn">
            <span class="disclosure-label" data-i18n="labExpandBtn">Abrir laboratorio interactivo</span>
            <span class="disclosure-chevron" aria-hidden="true">▾</span>
          </button>
        </div>

        <div class="disclosure-panel" id="git-sim-body" hidden>
        <div class="inc-triage-box">
          <div class="inc-triage-head">
            <h3 class="outcomes-title" data-i18n="gitPrCheckTitle">Checklist de Preparación de PR y Commits Limpios</h3>
            <span class="cert-badge" id="git-pr-check-status" role="status" aria-live="polite">PR listo: 0/4 verificados</span>
          </div>
          <ul class="inc-triage-list" id="git-pr-checklist"></ul>
        </div>

        <div class="inc-scen-tabs" id="git-sim-tabs" role="group" aria-label="Seleccionar escenario del simulador Git y Code Review" data-i18n-aria="gitSimTabsAria"></div>
        <div class="inc-sim-stage" id="git-sim-stage"></div>
        <p class="sr-only" id="git-sim-status" role="status" aria-live="polite"></p>
        </div>
      </div>
    </section>

    <section class="section section--light" id="review-notes-generator" aria-labelledby="git-gen-title">
      <div class="container">
        <div class="section-header">
          <span class="section-tag" data-i18n="gitGenTag">Colaboración y Carrera · 100% en tu navegador</span>
          <h2 id="git-gen-title" class="section-title" data-i18n="gitGenTitle">Generador de Checklist PR, Notas de Code Review y Viñeta para CV</h2>
          <p class="section-desc" data-i18n="gitGenDesc">Documenta un PR o una revisión técnica y genera Markdown listo para GitHub junto a un resumen de impacto para tu CV y entrevistas.</p>
        </div>

        <div class="disclosure-bar">
          <button type="button" class="disclosure-toggle" data-disclosure-toggle aria-expanded="false" aria-controls="git-gen-body" data-i18n-expand="genExpandBtn" data-i18n-collapse="genCollapseBtn">
            <span class="disclosure-label" data-i18n="genExpandBtn">Abrir generador para CV/GitHub</span>
            <span class="disclosure-chevron" aria-hidden="true">▾</span>
          </button>
        </div>

        <div class="disclosure-panel" id="git-gen-body" hidden>
        <div class="cover-grid">
          <form class="cover-panel cls-form" id="cls-git-form" novalidate>
            <div class="cert-card-head">
              <span class="cert-badge" id="cls-git-mode-badge" data-i18n="incPmModeFree">Vista previa · Plan Básico ($0)</span>
            </div>

            <div class="cls-field">
              <label for="git-pr-scope" data-i18n="gitGenLabelScope">Objetivo y alcance del PR o cambio *</label>
              <input id="git-pr-scope" class="cls-input" name="scope" type="text" required maxlength="180" placeholder="Ej. Unificar validación de órdenes y resolver conflicto en src/utils.js" data-i18n-placeholder="gitGenPlaceholderScope">
            </div>

            <div class="cls-field">
              <label for="git-pr-risks" data-i18n="gitGenLabelRisks">Riesgos, bordes o archivos sensibles</label>
              <input id="git-pr-risks" class="cls-input" name="risks" type="text" maxlength="260" placeholder="Ej. Contratos de entrada vacía y posibles regresiones en móvil" data-i18n-placeholder="gitGenPlaceholderRisks">
            </div>

            <div class="cls-field">
              <label for="git-pr-review" data-i18n="gitGenLabelReview">Hallazgo principal o decisión de Code Review *</label>
              <textarea id="git-pr-review" class="cls-textarea" name="review" required maxlength="320" placeholder="Ej. Separar refactor de formato y añadir test unitario para input vacío" data-i18n-placeholder="gitGenPlaceholderReview"></textarea>
            </div>

            <div class="cls-field">
              <label for="git-pr-checks" data-i18n="gitGenLabelChecks">Verificaciones y pruebas ejecutadas</label>
              <input id="git-pr-checks" class="cls-input" name="checks" type="text" maxlength="260" placeholder="Ej. Suite unitaria en verde, git diff --staged limpio y Code Formatter OK" data-i18n-placeholder="gitGenPlaceholderChecks">
            </div>

            <div class="cls-field">
              <label for="git-pr-impact" data-i18n="gitGenLabelImpact">Impacto medible en el equipo o producto</label>
              <input id="git-pr-impact" class="cls-input" name="impact" type="text" maxlength="260" placeholder="Ej. Redujo tiempo de revisión en 40% y evitó regresión en producción" data-i18n-placeholder="gitGenPlaceholderImpact">
            </div>

            <div class="cert-card-actions">
              <button type="submit" class="btn btn--primary" data-i18n="gitGenGenerateBtn">Generar Guía PR y Caso CV</button>
              <button type="button" id="cls-git-sample" class="btn btn--secondary" data-i18n="incPmSampleBtn">Cargar ejemplo</button>
              <button type="button" id="cls-git-clear" class="btn btn--secondary" data-i18n="incPmClearBtn">Limpiar</button>
            </div>
          </form>

          <div class="cover-panel inc-pm-outputs">
            <h3 class="outcomes-title" data-i18n="gitGenMdLabel">Salida Markdown (PR / Code Review)</h3>
            <pre class="cover-output-box inc-pm-box" id="cls-git-md-output" role="region" aria-live="polite" aria-label="Salida Markdown (PR / Code Review)" data-i18n-aria="gitGenMdLabel"></pre>
            <div class="cert-card-actions">
              <button type="button" id="cls-git-copy-md" class="btn btn--primary" data-i18n="gitGenCopyMdBtn">Copiar Markdown PR</button>
            </div>

            <h3 class="outcomes-title" data-i18n="gitGenCvLabel">Resumen de colaboración para CV / Entrevista</h3>
            <pre class="cover-output-box inc-pm-box" id="cls-git-cv-output" role="region" aria-live="polite" aria-label="Resumen de colaboración para CV / Entrevista" data-i18n-aria="gitGenCvLabel"></pre>
            <div class="cert-card-actions">
              <button type="button" id="cls-git-copy-cv" class="btn btn--secondary" data-i18n="gitGenCopyCvBtn">Copiar resumen CV</button>
              <a id="cls-git-unlock" class="btn btn--secondary" href="../../index.html#planes" data-i18n="incPmUnlockBtn">Desbloquear exportación completa (Trial 7d / Pro)</a>
            </div>
            <p class="cls-status-msg" id="cls-git-status" role="status" aria-live="polite"></p>
          </div>
        </div>
        </div>
      </div>
    </section>'''}

    {"" if path["id"] != "ci-automation-scripts" else '''<section class="section" id="ci-automation-lab" aria-labelledby="ci-sim-title">
      <div class="container">
        <div class="section-header">
          <span class="section-tag" data-i18n="ciSimTag">Laboratorio Interactivo · Plan Básico (Demo) + Plan Pro</span>
          <h2 id="ci-sim-title" class="section-title" data-i18n="ciSimTitle">Simulador de Pipelines CI y Automatización</h2>
          <p class="section-desc" data-i18n="ciSimDesc">Diagnostica workflows rotos, caché, fugas de secretos y releases estáticos. Escenario 1 abierto en Plan Básico ($0); los 4 escenarios completos con Trial 7d o Plan Pro.</p>
        </div>

        <div class="disclosure-bar">
          <button type="button" class="disclosure-toggle" data-disclosure-toggle aria-expanded="false" aria-controls="ci-sim-body" data-i18n-expand="labExpandBtn" data-i18n-collapse="labCollapseBtn">
            <span class="disclosure-label" data-i18n="labExpandBtn">Abrir laboratorio interactivo</span>
            <span class="disclosure-chevron" aria-hidden="true">▾</span>
          </button>
        </div>

        <div class="disclosure-panel" id="ci-sim-body" hidden>
        <div class="inc-triage-box">
          <div class="inc-triage-head">
            <h3 class="outcomes-title" data-i18n="ciCheckTitle">Checklist de Automatización y Chequeos CI Básicos</h3>
            <span class="cert-badge" id="ci-checklist-status" role="status" aria-live="polite">CI listo: 0/4 verificados</span>
          </div>
          <ul class="inc-triage-list" id="ci-checklist-list"></ul>
        </div>

        <div class="inc-scen-tabs" id="ci-sim-tabs" role="group" aria-label="Seleccionar escenario del simulador de pipelines CI" data-i18n-aria="ciSimTabsAria"></div>
        <div class="inc-sim-stage" id="ci-sim-stage"></div>
        <p class="sr-only" id="ci-sim-status" role="status" aria-live="polite"></p>
        </div>
      </div>
    </section>

    <section class="section section--light" id="ci-workflow-generator" aria-labelledby="ci-gen-title">
      <div class="container">
        <div class="section-header">
          <span class="section-tag" data-i18n="ciGenTag">DevOps Ligero y Carrera · 100% en tu navegador</span>
          <h2 id="ci-gen-title" class="section-title" data-i18n="ciGenTitle">Generador de Borrador Workflow CI, Checklist y Viñeta para CV</h2>
          <p class="section-desc" data-i18n="ciGenDesc">Define tus chequeos de automatización y genera un borrador limpio de ci.yml junto a un resumen de impacto listo para tu CV y entrevistas.</p>
        </div>

        <div class="disclosure-bar">
          <button type="button" class="disclosure-toggle" data-disclosure-toggle aria-expanded="false" aria-controls="ci-gen-body" data-i18n-expand="genExpandBtn" data-i18n-collapse="genCollapseBtn">
            <span class="disclosure-label" data-i18n="genExpandBtn">Abrir generador para CV/GitHub</span>
            <span class="disclosure-chevron" aria-hidden="true">▾</span>
          </button>
        </div>

        <div class="disclosure-panel" id="ci-gen-body" hidden>
        <div class="cover-grid">
          <form class="cover-panel cls-form" id="cls-ci-form" novalidate>
            <div class="cert-card-head">
              <span class="cert-badge" id="cls-ci-mode-badge" data-i18n="incPmModeFree">Vista previa · Plan Básico ($0)</span>
            </div>

            <div class="cls-field">
              <label for="ci-wf-name" data-i18n="ciGenLabelName">Nombre del workflow o proyecto *</label>
              <input id="ci-wf-name" class="cls-input" name="name" type="text" required maxlength="140" placeholder="Ej. Static Quality Gate CI" data-i18n-placeholder="ciGenPlaceholderName">
            </div>

            <div class="cls-field">
              <label for="ci-wf-trigger" data-i18n="ciGenLabelTrigger">Eventos disparadores (triggers)</label>
              <input id="ci-wf-trigger" class="cls-input" name="trigger" type="text" maxlength="120" placeholder="Ej. pull_request, push" data-i18n-placeholder="ciGenPlaceholderTrigger">
            </div>

            <div class="cls-field">
              <label for="ci-wf-checks" data-i18n="ciGenLabelChecks">Comandos de validación / pruebas *</label>
              <textarea id="ci-wf-checks" class="cls-textarea" name="checks" required maxlength="280" placeholder="Ej. node --check assets/js/*.js && python -m pytest -q" data-i18n-placeholder="ciGenPlaceholderChecks"></textarea>
            </div>

            <div class="cls-field">
              <label for="ci-wf-cache" data-i18n="ciGenLabelCache">Estrategia de caché o preparación</label>
              <input id="ci-wf-cache" class="cls-input" name="cache" type="text" maxlength="220" placeholder="Ej. pip/npm cache por hash de lockfile" data-i18n-placeholder="ciGenPlaceholderCache">
            </div>

            <div class="cls-field">
              <label for="ci-wf-impact" data-i18n="ciGenLabelImpact">Impacto medible (tiempo, calidad o costos)</label>
              <input id="ci-wf-impact" class="cls-input" name="impact" type="text" maxlength="260" placeholder="Ej. Redujo tiempo de CI en 55% y bloqueó 100% de enlaces rotos" data-i18n-placeholder="ciGenPlaceholderImpact">
            </div>

            <div class="cert-card-actions">
              <button type="submit" class="btn btn--primary" data-i18n="ciGenGenerateBtn">Generar Workflow y Caso CV</button>
              <button type="button" id="cls-ci-sample" class="btn btn--secondary" data-i18n="incPmSampleBtn">Cargar ejemplo</button>
              <button type="button" id="cls-ci-clear" class="btn btn--secondary" data-i18n="incPmClearBtn">Limpiar</button>
            </div>
          </form>

          <div class="cover-panel inc-pm-outputs">
            <h3 class="outcomes-title" data-i18n="ciGenYamlLabel">Borrador YAML y Checklist CI (ci.yml)</h3>
            <pre class="cover-output-box inc-pm-box" id="cls-ci-yaml-output" role="region" aria-live="polite" aria-label="Borrador YAML y Checklist CI (ci.yml)" data-i18n-aria="ciGenYamlLabel"></pre>
            <div class="cert-card-actions">
              <button type="button" id="cls-ci-copy-yaml" class="btn btn--primary" data-i18n="ciGenCopyYamlBtn">Copiar borrador YAML</button>
            </div>

            <h3 class="outcomes-title" data-i18n="ciGenCvLabel">Resumen de automatización para CV / Entrevista</h3>
            <pre class="cover-output-box inc-pm-box" id="cls-ci-cv-output" role="region" aria-live="polite" aria-label="Resumen de automatización para CV / Entrevista" data-i18n-aria="ciGenCvLabel"></pre>
            <div class="cert-card-actions">
              <button type="button" id="cls-ci-copy-cv" class="btn btn--secondary" data-i18n="ciGenCopyCvBtn">Copiar resumen CV</button>
              <a id="cls-ci-unlock" class="btn btn--secondary" href="../../index.html#planes" data-i18n="incPmUnlockBtn">Desbloquear exportación completa (Trial 7d / Pro)</a>
            </div>
            <p class="cls-status-msg" id="cls-ci-status" role="status" aria-live="polite"></p>
          </div>
        </div>
        </div>
      </div>
    </section>'''}

    {"" if path["id"] not in ("web-clean-code", "js-modern-debug", "quality-perf-arch") else f'''<section class="section" id="foundation-lab" data-flab-path="{esc(path["id"])}" aria-labelledby="flab-title">
      <div class="container">
        <div class="section-header">
          <span class="section-tag" data-i18n="flabTag">Práctica y Portafolio · Plan Básico + Pro</span>
          <h2 id="flab-title" class="section-title" data-i18n="flabTitle">Laboratorio Práctico y Evidencia para CV</h2>
          <p class="section-desc" data-i18n="flabDesc">Valida tu dominio con el checklist práctico, resuelve un desafío real de auditoría y copia tu viñeta de logros lista para CV y LinkedIn.</p>
        </div>

        <div class="disclosure-bar">
          <button type="button" class="disclosure-toggle" data-disclosure-toggle aria-expanded="false" aria-controls="flab-body" data-i18n-expand="labExpandBtn" data-i18n-collapse="labCollapseBtn">
            <span class="disclosure-label" data-i18n="labExpandBtn">Abrir laboratorio interactivo</span>
            <span class="disclosure-chevron" aria-hidden="true">▾</span>
          </button>
        </div>

        <div class="disclosure-panel" id="flab-body" hidden>
        <div class="inc-triage-box">
          <div class="inc-triage-head">
            <h3 class="outcomes-title" data-i18n="flabCheckTitle">Checklist práctico de la ruta</h3>
            <span class="cert-badge" id="flab-check-status" role="status" aria-live="polite">Checklist: 0/4 verificados</span>
          </div>
          <ul class="inc-triage-list" id="flab-check-list"></ul>
        </div>

        <div class="inc-scen-tabs" id="flab-tabs" role="group" aria-label="Seleccionar desafío técnico" data-i18n-aria="flabTabsAria"></div>
        <div class="inc-sim-stage" id="flab-stage"></div>

        <div class="inc-triage-box">
          <h3 class="outcomes-title" data-i18n="flabCvTitle">Viñeta de impacto para CV / LinkedIn</h3>
          <pre class="cover-output-box" id="flab-cv-output" role="region" aria-live="polite" aria-label="Viñeta de impacto para CV / LinkedIn" data-i18n-aria="flabCvTitle"></pre>
          <div class="cert-card-actions">
            <button type="button" id="flab-copy-cv" class="btn btn--primary" data-i18n="flabCopyCvBtn">Copiar viñeta CV</button>
            <a class="btn btn--secondary" href="../../index.html#certificados" data-i18n="incCertLinkBtn">Ver certificados verificables</a>
            <a class="btn btn--secondary" href="../../index.html#planes" data-i18n="incUnlockProBtn">Activar Trial 7d / Plan Pro →</a>
          </div>
          <p class="cls-status-msg" id="flab-status" role="status" aria-live="polite"></p>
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
