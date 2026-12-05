# Guía de Previsualización Local y Despliegue Seguro en VPS — CodeLabStudio (`P011`)

- **Proyecto:** `P011-jw-solutions-CodeLabStudio`
- **Dominio objetivo:** `https://codelab.jw-solutions.com/`
- **VPS compartido:** `107.172.159.114` (`MemoryHigh=512M` / `MemoryMax=768M`, compartido con `segubot.service`)
- **Arquitectura de despliegue:** 100% estática servida directamente por Nginx (**0 procesos backend**, **0 MB de RAM residente adicional**, **0 impacto en `segubot.service`**).

---

## 1. Flujo de Trabajo y Previsualización Local (Windows / PowerShell)

### A. Regenerar páginas dedicadas de Rutas y Weekly Tips
Cada vez que agregues o edites entradas en `data/learning-paths.json`, `data/weekly-tips.json` o `data/ecosystem.json`, ejecuta:

```powershell
$env:PYTHONIOENCODING="utf-8"
cd D:\IA_Model\TRAE\Proyectos\P011-jw-solutions-CodeLabStudio
python scripts/build_static_pages.py
```

Esto regenera automáticamente `rutas/*/index.html`, `tips/*/index.html`, `sitemap.xml` y `robots.txt` sin dependencias externas.

### B. Ejecutar validación automática antes de publicar (`pytest` + `node --check`)

```powershell
$env:PYTHONIOENCODING="utf-8"
cd D:\IA_Model\TRAE\Proyectos\P011-jw-solutions-CodeLabStudio
D:\IA_Model\TRAE\Proyectos\P001-jw-solutions-website\backend\.venv\Scripts\python.exe -m pytest -v tests/test_mvp_integrity.py
Get-ChildItem -Path "assets\js\*.js" | ForEach-Object { node --check $_.FullName }
```

### C. Levantar servidor local de previsualización (solo lectura estática)

```powershell
cd D:\IA_Model\TRAE\Proyectos\P011-jw-solutions-CodeLabStudio
python -m http.server 8080 --bind 127.0.0.1
```

Abrir en el navegador:
- Portada: `http://127.0.0.1:8080/`
- Ruta dedicada (ejemplo): `http://127.0.0.1:8080/rutas/web-clean-code/`
- Weekly Tip dedicado (ejemplo): `http://127.0.0.1:8080/tips/dom-seguro-sin-innerhtml/`

---

## 2. Despliegue Estático Seguro en VPS (`107.172.159.114`) + Cloudflare

### A. Directorio objetivo en el VPS (aislado de `segubot.service`)
- Publicar únicamente los artefactos estáticos (sin `tests/`, `scripts/`, `docs/`, `brand/` ni `.git/`) en `/var/www/codelabstudio/` (patrón Blue-Green recomendado: `/var/www/codelabstudio-releases/<YYYYMMDD>/` con symlink `/var/www/codelabstudio/LIVE`).
- **Artefactos a subir:** `index.html`, `sitemap.xml`, `robots.txt`, `assets/`, `data/`, `rutas/`, `tips/`.
- **Prohibido:** Crear unidades `systemd`, procesos Node/Python o modificar `/etc/systemd/system/segubot.service`.

### B. Bloque Nginx recomendado (`deploy/nginx-codelabstudio.conf`)

La configuración canónica sin secretos vive en `deploy/nginx-codelabstudio.conf` (copiar a `/etc/nginx/sites-available/codelab.jw-solutions.com` y enlazar en `sites-enabled/`). Utiliza `map $uri $cls_cache_control` en lugar de `add_header` dentro de bloques `location`, evitando el fallo clásico de Nginx donde `add_header` en un `location` anula las cabeceras de seguridad del bloque `server`:

- **Cabeceras garantizadas en el 100% de respuestas:** `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `Strict-Transport-Security` y `Cache-Control` diferenciado (`7d` para CSS/JS/SVG; `5m` con revalidación para HTML/JSON/XML).
- **TLS Full (Strict):** `deploy/nginx-codelabstudio.conf` define `listen 80;` base; al publicar en el VPS bajo Cloudflare **Full (Strict)**, añadir bloque `listen 443 ssl http2;` con certificado Origin CA de Cloudflare o Certbot.
- **Alternativa sin contacto con VPS (Recomendada):** publicar los artefactos estáticos + `_headers` en **Cloudflare Workers Static Assets** bajo `codelab.jw-solutions.com` (TLS en edge gestionado automáticamente y `0` cambios en Nginx del VPS).
- **Cero carga sobre `MemoryMax=768M`:** sin `proxy_pass`, sin `fastcgi_pass`, sin procesos Node/Python residentes y sin tocar `segubot.service`.

### C. DNS y SSL en Cloudflare (Compatible con IP Venezuela)
1. Crear registro DNS `A` para `codelab` apuntando a `107.172.159.114` con Proxy Cloudflare activado (nube naranja).
2. Activar SSL/TLS en modo **Full (Strict)** con certificado de origen Cloudflare o Certbot en el VPS.
3. Antes de recargar Nginx, validar siempre sintaxis sin reiniciar servicios ajenos:
   ```bash
   sudo nginx -t && sudo systemctl reload nginx
   ```
4. **Rollback (< 1 min):** Reapuntar el symlink `/var/www/codelabstudio/LIVE` a la carpeta de release anterior y ejecutar `sudo systemctl reload nginx`.

---

## 3. Verificación Post-Despliegue
- Comprobar HTTP `200` en `/`, `/rutas/web-clean-code/`, `/tips/dom-seguro-sin-innerhtml/`, `/sitemap.xml` y `/robots.txt`.
- Confirmar cabeceras `Content-Security-Policy`, `X-Frame-Options` y `X-Content-Type-Options` con `curl -I https://codelab.jw-solutions.com/`.
- Verificar `systemctl status segubot.service` y memoria libre (`free -m`) confirmando impacto `0 MB`.
