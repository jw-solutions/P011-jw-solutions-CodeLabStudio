# Arquitectura de Cuentas, Suscripción, Planes Pro, Certificados y Pagos — CodeLabStudio (`P011`)

- **Estado en `P011`:** Frontend 100% estático desacoplado (`mode: "hybrid-static"` en `config/features-matrix.json`), servido desde Cloudflare Workers Static Assets con **`0 MB` de procesos backend residentes en el VPS `107.172.159.114`** (`MemoryHigh=512M` / `MemoryMax=768M`, preservando `segubot.service`).
- **Base API desacoplada:** `<meta name="cls-api-base" content="https://api.jw-solutions.com">` (con degradación elegante a modo local `localStorage` cuando no existe sesión activa o el endpoint aún no habilita CORS para `codelab.jw-solutions.com`).
- **Fuentes auditadas (solo lectura):** `P001-jw-solutions-website` (`assets/js/tools/code-formatter/`, `tools/code-formatter/`, `config/features-matrix.json`, `backend/app/`) y `P012-jw-solutions-Formatter`.
- **Aislamiento:** Cero cambios en `P001`, `P012`, `P013`; exclusión absoluta de `P014-SeguBot`.

---

## 1. Inventario Exhaustivo de lo Ya Desarrollado en `P001` (Antes de la Separación)

### 1.1. Suscripción, Cuentas y Registro de Avances de Usuarios

| Capa | Archivo en `P001` | Endpoints / Funciones / Modelos | Estado en `P001` |
| :--- | :--- | :--- | :--- |
| **API Auth** | `backend/app/api/auth.py` | `POST /api/auth/register` (Argon2id + auto-trial 7d), `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/me`, `GET /api/csrf`. Cookies `HttpOnly` + CSRF en memoria + rate-limiting. | ✅ Completo |
| **API Sesión Única** | `backend/app/api/session.py` | `GET /api/session/events` (SSE con evento `session_revoked`). | ✅ Completo |
| **API Progreso Academia** | `backend/app/api/academy.py` | `GET /api/academy/progress`, `POST /api/academy/sync` (sincroniza `completed`, `remedial_completed`, `achievements`, `daily_streak`, `last_daily_date`). | ✅ Completo |
| **Modelos BD** | `backend/app/models/account.py`, `models/academy.py` | `Account`, `UserLearningProgress`, `UserAchievement`, `AcademyCertificate`, `AcademyHintCache`. | ✅ Completo |
| **Frontend Cuenta/Avances** | `assets/js/tools/code-formatter/auth-modal.js`, `academy-progress.js`, `services/api.js`, `services/session-monitor.js` | Modal `<dialog>` Crear cuenta/Iniciar sesión, fingerprint SHA-256, `mergeStates` (`localStorage` + PostgreSQL), CSRF en memoria (`credentials: 'include'`). | ✅ Completo |

### 1.2. Planes Básicos y Pro

| Capa | Archivo en `P001` | Detalle Técnico | Estado en `P001` |
| :--- | :--- | :--- | :--- |
| **API Trial** | `backend/app/api/subscriptions.py` | `POST /api/subscriptions/trial` (bono trial 7 días, anti-abuso por IP + `device_fingerprint`, error `409 TRIAL_ALREADY_USED`). | ✅ Completo |
| **Servicio y Catálogo** | `backend/app/services/subscription_service.py`, `services/payment_channels/catalog.py` | **Básico (Free):** acceso abierto, progreso local y rutas base. **Pases Pro acumulables:** `pro_30d` (`\$12 USD` / 30 días), `pro_90d` (`\$30 USD` / 90 días), `pro_365d` (`\$99 USD` / 365 días). | ✅ Completo |
| **Modelos BD** | `backend/app/models/subscription.py` | `Subscription` (`ACTIVE`, `EXPIRED`, `REVOKED`), acumulación de días al renovar. | ✅ Completo |
| **Frontend Pro** | `assets/js/tools/code-formatter/pro-modal.js`, `academy-pro.js`, `locales-pro/*.js` | Selector de pases, beneficios diferenciados por tier, Trial 7 días, acceso a niveles avanzados y tutor IA (`POST /api/academy/hint`). | ✅ Completo |

### 1.3. Certificados Verificables

| Capa | Archivo en `P001` | Endpoints / Reglas de Negocio | Estado en `P001` |
| :--- | :--- | :--- | :--- |
| **API Certificados** | `backend/app/api/academy.py` | `GET /api/academy/certificates/quota`, `POST /api/academy/certificates/preview`, `POST /api/academy/certificates/issue`, `PATCH /api/academy/certificates/holder-name`, `GET /api/academy/certificates/verify/{cert_code}`, `GET /api/academy/certificates/portfolio/{portfolio_slug}`, `GET /api/academy/certificates/{cert_id}`. | ✅ Completo |
| **Servicio Criptográfico** | `backend/app/services/certificate_service.py` | Firma **HMAC-SHA256**, cuotas por plan (`pro_30d`: 2/ciclo lenguaje; `pro_90d`: 6/ciclo + rutas + 7 idiomas + LinkedIn; `pro_365d`: ilimitados + bilingüe + portafolio público), sanitización de nombre y revocación automática ante reembolso/disputa. | ⚠️ **Parcial para `P011`:** `PATH_TECHNOLOGIES` solo mapea slugs antiguos (`data-bi`, `web-apis`, `enterprise-cloud`), falta añadir los 7 slugs de `P011` (`web-clean-code`, `js-modern-debug`, `quality-perf-arch`, `github-portfolio`, `incident-debugging-prod`, `git-workflows-code-review`, `ci-automation-scripts`). |
| **Frontend Verificador** | `assets/js/tools/code-formatter/cert-page.js`, `tools/code-formatter/cert/index.html` | Verificador público HMAC, vista previa con marca de agua, QR en SVG puro (0 `innerHTML`) y Deep-Link para LinkedIn. | ✅ Completo en `P001` |

### 1.4. Formas de Pago y Automatizaciones de Verificación de Pagos

| Capa | Archivo en `P001` | Endpoints / Automatizaciones | Estado en `P001` |
| :--- | :--- | :--- | :--- |
| **API Órdenes y Reportes** | `backend/app/api/payments.py` | `GET /api/payments/channels`, `POST /api/payments/orders`, `GET /api/payments/orders/{order_code}`, `POST /api/payments/orders/{order_code}/report`, `POST /api/payments/report`, `POST /api/payments/paypal/capture`. | ✅ Completo |
| **Webhooks Firmados** | `backend/app/api/payments.py` | `POST /api/webhooks/crypto` (NOWPayments SHA-512 / Cryptomus SHA-256), `POST /api/webhooks/kofi` (token + matching `JW-XXXXXXXXX`), `POST /api/webhooks/paypal` (verificación de firma PayPal + captura + revocación automática de suscripción y certificados ante `REFUNDED`/`REVERSED`/`DISPUTE`). | ✅ Completo |
| **Servicios de Conciliación** | `services/order_service.py`, `services/payment_matching.py`, `services/binance_parser.py`, `services/payment_channels/paypal.py` | Creación/reutilización idempotente de órdenes con TTL 24 h, matching exacto de montos y `TxID`, cálculo de desglose de comisiones en servidor. | ✅ Completo |
| **Worker IMAP** | `backend/app/workers/imap_reconciliation.py` | Daemon IMAP TLS + SASL XOAUTH2 (`BODY.PEEK[]`), verificación DKIM/SPF/DMARC, parsing de notificaciones Binance Pay y PayPal, y conciliación automática (`reconcile_evidence`, `reconcile_unmatched`). | ✅ Completo (requiere despliegue en backend/API) |
| **Worker Vencimientos** | `backend/app/workers/expiration_worker.py` | Cron/systemd timer diario oneshot: encola recordatorios idempotentes a 3 y 1 días y expira suscripciones vencidas (`EXPIRED`). | ✅ Completo |
| **Worker Outbox** | `backend/app/workers/outbox_worker.py` | Envío transaccional con `FOR UPDATE SKIP LOCKED`, lease de 300 s y reintentos con backoff exponencial. | ✅ Completo |

---

## 2. Qué Reside en `P011` (Estático) vs. Qué Requiere Backend Externo

| Componente | En `P011` (Frontend Estático, `0 MB` VPS) | En Backend Central (`api.jw-solutions.com`) |
| :--- | :--- | :--- |
| **Cuenta / Login / Suscripción** | Botón en header (`#cls-btn-account`), modal accesible `#cls-auth-modal`, cliente `assets/js/api-client.js` (CSRF en memoria, `credentials: 'include'`). | `POST /api/auth/*`, `GET /api/me`, `GET /api/csrf`, cookie `Domain=.jw-solutions.com`, CORS para `https://codelab.jw-solutions.com`. |
| **Registro de Avances** | Persistencia inmediata en `localStorage` (`cls_completed_steps_v1`) + sincronización automática (`GET /api/academy/progress`, `POST /api/academy/sync`) cuando hay sesión activa. | Tabla `user_learning_progress` en PostgreSQL y merge idempotente por cuenta. |
| **Planes Básico y Pro** | Sección `#planes` (comparativa Básico vs. `30d`/`90d`/`365d` + Trial 7d) traducida en 7 idiomas. | `POST /api/subscriptions/trial`, `GET /api/payments/channels`, tabla `subscriptions` y `expiration_worker.py`. |
| **Certificados** | Sección `#certificados` ligada al progreso de las 7 rutas (`web-clean-code`, `js-modern-debug`, `quality-perf-arch`, `github-portfolio`, `incident-debugging-prod`, `git-workflows-code-review`, `ci-automation-scripts`), verificador público por código y solicitud de vista previa / emisión. | `certificate_service.py` (añadir mapeo de los 7 slugs de `P011` en `PATH_TECHNOLOGIES`), firma HMAC-SHA256 y cuotas por plan. |
| **Pagos y Verificación** | Modal `#cls-pro-modal` con 3 canales (Binance Pay/P2P + reporte `TxID`, Cripto Multi-Wallet, Tarjeta/Checkout Global), estado de orden y botón de consulta (`GET /api/payments/orders/{code}`). Sin UIDs ni secretos hardcodeados en cliente. | `POST /api/payments/orders`, webhooks firmados (`/api/webhooks/*`), `imap_reconciliation.py` y `outbox_worker.py`. |

---

## 3. Gobernanza del VPS (`107.172.159.114`) y Decisiones Pendientes de `[J]`

1. **Protección del VPS (`MemoryHigh=512M` / `MemoryMax=768M`, `segubot.service`):**
   - `P011` se mantiene **100% estático** en Cloudflare Workers Static Assets (`0` procesos en el VPS).
   - El backend FastAPI + PostgreSQL + workers de `P001` (`api.jw-solutions.com`) **no debe duplicarse** en el VPS compartido si excede el margen de RAM reservado para `segubot.service`; debe operarse centralizado en su servicio/host dedicado y consumirse vía HTTPS desde `P011` y `P012`.
2. **Acciones pendientes para activar en producción (requieren aprobación de `[J]`):**
   - Confirmar URL operativa de la API (`https://api.jw-solutions.com`) y modo de salida (`hybrid-static` con degradación local vs. `public-free` estricto).
   - Para activar el puente completo en `https://api.jw-solutions.com`, habilitar en su backend:
     1. CORS `Access-Control-Allow-Origin: https://codelab.jw-solutions.com`, `Access-Control-Allow-Credentials: true`, `Vary: Origin` y preflight `OPTIONS`.
     2. Cookie de sesión con `Domain=.jw-solutions.com; Secure; HttpOnly; SameSite=Lax`.
     3. Registro de los **7 slugs** de rutas de `P011` (`web-clean-code`, `js-modern-debug`, `quality-perf-arch`, `github-portfolio`, `incident-debugging-prod`, `git-workflows-code-review`, `ci-automation-scripts`) en `certificate_service.py`.
     4. Activación de los canales deseados (Binance P2P + worker IMAP, Cripto webhook, Checkout de tarjeta/PayPal) en el backend central (sin duplicar procesos en el VPS `107.172.159.114`).
