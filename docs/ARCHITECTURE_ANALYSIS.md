# Análisis Arquitectónico — Portal Profesional «Perquin — Web y Contenido» (Piloto Santo Domingo)

**Repositorio:** `Perquindeleon/tu-ruta-comprar-casa-2027`  
**Rama de trabajo:** `feat/realtor-portal-pilot`  
**Alcance analizado:** Integración del portal profesional B2B («Perquin — Web y Contenido») junto a la guía educativa de compradores en EE. UU. («Tu Ruta para Comprar Casa en 2027»), inventario de reutilización del repositorio base, decisiones de pila/persistencia/seguridad y estado de despliegue.

---

## Resumen Ejecutivo

Para el piloto comercial con una realtor en Santo Domingo, la decisión arquitectónica recomendada es **mantener el portal profesional co-ubicado dentro del mismo repositorio y despliegue de Cloudflare Pages**, aplicando **aislamiento estricto en la raíz de enrutamiento (`src/App.tsx`)**, **carga diferida (`React.lazy`)** y **separación absoluta de estado (`tu_ruta_2027_data`)**.

Esta arquitectura permite aprovechar la infraestructura existente de Cloudflare Pages, Tailwind CSS, `jsPDF` y `@media print` sin duplicar dominios, certificados, pipelines ni configuración de cookies entre orígenes (`HttpOnly; SameSite=Lax`), al mismo tiempo que deja fronteras de carpetas limpias (`src/portal/`, `functions/api/{projects,admin,proposals}`, `functions/lib/` y `migrations/`) para extraer el portal a un sitio independiente si el volumen B2B escala tras validar el piloto.

---

## 1. Comparativa: Portal integrado en la web educativa vs. Sitio o página independiente

### 1.1 Contexto y diferencia de audiencias

El repositorio original atiende a una audiencia **B2C**: compradores hispanos de vivienda en Estados Unidos mediante una guía educativa bilingüe (ES/EN) cuyo estado vive exclusivamente en el navegador del usuario (`localStorage['tu_ruta_2027_data']`). En contraste, el módulo **«Perquin — Web y Contenido»** atiende a una audiencia **B2B** en español: captación de cuestionarios de realtors (`/formulario`), panel privado de diagnóstico y versionado (`/panel`), revisión pública por enlace individual (`/propuesta/[token]`) y transparencia específica (`/privacidad`), con persistencia en base de datos y autenticación administrativa.

### 1.2 Ventajas (Pros) y Desventajas (Contras) de ambas alternativas

| Criterio | Opción A: Co-ubicado en este repositorio y Cloudflare Pages (con aislamiento) | Opción B: Sitio o página independiente (repositorio y despliegue aparte) |
|---|---|---|
| **Posicionamiento y marca** | **Contra:** Conviven bajo el mismo dominio una guía educativa B2C en EE. UU. y un servicio B2B de marketing/web en Santo Domingo, exigiendo claridad explícita en navegación y avisos legales. **Pro:** Aprovecha el tráfico orgánico y la credibilidad existente de Perquin de León mediante los accesos R5. | **Pro:** Separación total de marca, dominio y narrativa comercial exclusivamente B2B. **Contra:** Arranca sin tráfico previo ni conexión directa con la audiencia de la web principal. |
| **Autenticación y mismo origen (`/api/*`)** | **Pro:** El frontend y Cloudflare Pages Functions comparten origen, lo que permite cookies administrativas `HttpOnly; SameSite=Lax; Path=/` sin exponer CORS abierto (`*`) ni gestionar subdominios. | **Contra:** Si comparte API requeriría CORS estricto o tokens entre dominios; si separa API, duplica funciones, secretos y gestión de sesiones desde el día cero. |
| **Rendimiento y tamaño del bundle** | **Pro:** Mediante `React.lazy` en `src/App.tsx`, la ruta de compradores `/` no descarga el código exclusivo del portal (`0 kB` en la carga inicial). **Contra:** Comparten la configuración global de Vite/Tailwind y la hoja CSS principal. | **Pro:** Bundle minimalista independiente sin dependencias de la calculadora educativa. **Contra:** Duplica la configuración de `jsPDF`, `jspdf-autotable`, Tailwind, TypeScript, Vitest y Playwright. |
| **Aislamiento de datos (`tu_ruta_2027_data`)** | **Contra (riesgo potencial si se acoplara):** Un mal diseño de estado global podría mezclar respuestas del comprador con `/formulario`. **Pro (mitigado en implementación):** `src/App.tsx` despacha rutas del portal antes de montar `AppContent`, logrando cero transferencia. | **Pro:** Aislamiento físico por origen de navegador (`localStorage` distinto por dominio). |
| **Costo operativo y velocidad del piloto** | **Pro:** Un único proyecto Cloudflare Pages, un solo `wrangler.toml`, un único `_redirects` y un único flujo de pruebas E2E para validar rápidamente el piloto en Santo Domingo. | **Contra:** Sobrecosto operativo de mantener dos repositorios, dos despliegues, dos dominios/DNS y dos pipelines de CI antes de confirmar demanda comercial. |
| **Ciclo de despliegues** | **Contra:** Cualquier despliegue de cambios B2B publica en el mismo proyecto Pages que la web educativa, haciendo obligatorias las pruebas de regresión sobre `/` e `/incentivos-florida`. | **Pro:** Despliegues y rollbacks independientes entre la web educativa y el portal profesional. |

### 1.3 Desglose del bundle y carga diferida en `dist/assets/`

La separación mediante `React.lazy` en `src/App.tsx` (líneas 28–33 y 574–604) asegura que los compradores en `/` e `/incentivos-florida` no paguen el costo de descarga de la interfaz del portal profesional:

- **Bundle principal de la aplicación (`dist/assets/index-fUj__m5t.js`: `1,028.22 kB` / `312.30 kB` gzip; `dist/assets/index-0ASg0xXX.css`: `52.75 kB` / `9.46 kB` gzip):** incluye la guía educativa de compradores, el enrutador raíz (`src/portal/utils/routing.ts`) y la base compartida de estilos (`@media print` incluido).
- **Chunks diferidos de exportación PDF (`html2canvas`: `199.40 kB` / `46.74 kB` gzip; `index.es`: `151.41 kB` / `48.90 kB` gzip; `purify.es`: `29.02 kB` / `11.45 kB` gzip):** se cargan bajo demanda únicamente cuando el usuario genera un PDF.
- **6 chunks exclusivos del portal profesional (`PortalLayout` `5.35 kB`, `PrivacyPage` `7.30 kB`, `ClientProposalPage` `13.65 kB`, `IntakeFormPage` `29.74 kB`, `ProposalPreview` `30.60 kB`, `AdminPanelPage` `48.73 kB`):** suman **135.37 kB minificados (38.55 kB gzip)** y representan **`0 kB` descargados en `/`**, cargándose solo cuando se visita `/formulario`, `/panel`, `/propuesta/[token]` o `/privacidad`.

### 1.4 Justificación del aislamiento de `tu_ruta_2027_data`

El almacenamiento del comprador (`STORAGE_KEY = 'tu_ruta_2027_data'` en `src/App.tsx:46`) contiene datos financieros personales (ingresos estimados, ahorros, deudas, precio de vivienda, estado/condado y checklist). Su aislamiento estricto es indispensable por tres razones:

1. **Privacidad prometida al comprador:** `LegalModal.tsx` y `PrivacyPage.tsx` garantizan que los cálculos de la guía nunca salen del dispositivo del comprador salvo envío voluntario de su PDF por correo.
2. **Integridad del cuestionario B2B:** `/formulario` debe capturar exclusivamente las respuestas comerciales que la realtor introduce de forma expresa (marca, oferta prioritaria, público, zona, presupuesto del proyecto, aprobador, etc.).
3. **Mecanismo técnico verificado:** En `src/App.tsx`, `STORAGE_KEY` está encapsulado exclusivamente dentro de `AppContent` (no en el componente raíz `App`, `LanguageProvider` ni `AppRouter`). Cuando `resolveAppRoute(pathname)` en `AppRouter` detecta `/formulario`, `/privacidad`, `/panel` o `/propuesta/:token`, renderiza la página del portal sin montar `AppContent` (conservando únicamente `LanguageProvider` en memoria para restaurar el idioma ES/EN al volver atrás con el navegador). Ningún archivo bajo `src/portal/` ni `functions/` importa o lee `tu_ruta_2027_data`, y los enlaces R5 usan navegación limpia sin estado compartido.

### 1.5 Separación legal y de privacidad (`/privacidad` y `LegalModal.tsx`)

Para evitar cualquier ambigüedad legal al co-ubicar ambas experiencias:
- **`/privacidad` (`src/portal/pages/PrivacyPage.tsx`)** detalla en español que `/formulario` sí transmite y guarda el contacto y las 12 respuestas operativas en los servidores de Perquin (Cloudflare Pages / D1) para preparar propuestas y registrar revisiones en `/propuesta/[token]`, bajo principio de datos mínimos (nunca contraseñas, códigos 2FA, documentos de identidad ni datos bancarios).
- **`src/components/LegalModal.tsx`** actualiza sus avisos de privacidad y condiciones en español e inglés para distinguir explícitamente entre el almacenamiento local en el navegador del comprador (`tu_ruta_2027_data`, sin envío a servidores) y la transmisión voluntaria al servidor de Perquin en `/formulario` y `/propuesta/[token]`, enlazando directamente a `/privacidad`.

### 1.6 Recomendación concreta para el piloto y ruta de extracción post-piloto

- **Recomendación para el piloto en Santo Domingo:** **Mantener el portal co-ubicado** dentro de `tu-ruta-comprar-casa-2027` (rama `feat/realtor-portal-pilot`) durante toda la fase piloto con la realtor en Santo Domingo. Minimiza la fricción de infraestructura, conserva cookies de sesión de mismo origen sin CORS complejo, reutiliza la generación de PDFs y permite dirigir prospectos desde la web principal mediante los tres accesos R5 sin riesgo de fuga de datos del comprador.
- **Ruta de extracción post-piloto:** Si tras validar el piloto se decide escalar a múltiples clientes o a una marca SaaS/agencia separada, el portal puede extraerse con mínimo esfuerzo moviendo únicamente cuatro fronteras bien delimitadas:
  1. `src/portal/` (páginas, componentes, utilidades y tipos).
  2. `functions/api/projects.ts`, `functions/api/admin/**`, `functions/api/proposals/**`, `functions/api/[[catchall]].ts` y `functions/lib/`.
  3. `migrations/` y la configuración D1 de `wrangler.toml`.
  4. El despachador raíz en `src/App.tsx`, reemplazando en la web educativa los enlaces internos `/formulario` por la URL externa del nuevo sitio.

---

## 2. Detalle de reutilización del repositorio

El diseño priorizó **preservar intactos al 100 % los archivos de la guía educativa** para no introducir regresiones en compradores, adaptando y endureciendo sus patrones probados dentro de los nuevos módulos del portal.

| Componente del repositorio base | Estado en la web de compradores | Qué se reutilizó, adaptó o construyó en el portal |
|---|---|---|
| `functions/api/send-pdf.ts` | **Preservado sin cambios** (envío opcional de PDF del comprador vía Resend con CORS `*`). | **Reutilizado y endurecido** en `functions/lib/validation.ts` y `functions/lib/env.ts`: se tomó la validación RFC 5322 de correo (`EMAIL_REGEX`), la limpieza de prefijo `data:application/pdf;base64,`, la verificación mágica `JVBERi` (`%PDF`) y el límite `MAX_PDF_SIZE_BYTES = 5 * 1024 * 1024` (5 MB). Se endureció añadiendo decodificación binaria de los primeros bytes (`0x25 0x50 0x44 0x46`), saneamiento de nombre (`sanitizePdfFilename`), tope `MAX_SAFE_BASE64_LENGTH = 7_000_000`, cabeceras `Cache-Control: no-store` y `X-Content-Type-Options: nosniff`, y **eliminación total de `Access-Control-Allow-Origin: *`** en rutas administrativas. El uso opcional de `RESEND_API_KEY` / `EMAIL_FROM` sigue el mismo patrón de configuración no bloqueante. |
| `src/utils/pdfGenerator.ts` | **Preservado sin cambios** (genera el plan financiero de compradores en Carta). | **Reutilizado y mejorado** en `src/portal/utils/proposalPdf.ts`: reutiliza `jsPDF` + `jspdf-autotable`, formato Carta (`orientation: 'portrait'`, `unit: 'pt'`, `format: 'letter'` de `612 x 792 pt`), `MARGIN = 40`, la paleta institucional RGB (`#102C46`, `#2B7A55`, `#C7E7A4`, `#D5AD57`, `#1E293B`, `#64748B`), el banner superior con respiro de 20 pt y el pie `Página i de totalPages`. Se adaptó para propuestas generadas con apoyo de ChatGPT incorporando `sanitizePdfText` (normalización WinAnsi de comillas tipográficas, guiones largos, emojis y caracteres fuera de rango), margen inferior ampliado `BOTTOM_MARGIN = 64` (`pageBottomY = 728`, `CONTENT_TOP_Y = 98`), `drawLinesIndividually` con `willDrawCell`/`didDrawCell` en `runAutoTable` para evitar cortes y desalineaciones, paginación de cajas (`drawPaginatedTextBox`) y listas (`drawPaginatedBulletList`), y exportación en Blob/descarga/Base64. |
| `src/utils/validation.ts` | **Preservado sin cambios** (validación de correo y PDF en cliente para compradores). | **Reutilizado conceptualmente** en `src/portal/utils/intakeValidation.ts` (`EMAIL_REGEX`, `isValidEmail`) y `src/portal/utils/proposalSchema.ts` (`MAX_PDF_SIZE_BYTES`, `validatePdfBytes`, `readPdfFileAsBase64`), manteniendo paridad 1:1 con las reglas de servidor. |
| `src/index.css` | **Compartido** (estilos globales Tailwind + nuevo bloque `@media print`). | Se añadió `@media print` con `@page { size: letter; margin: 14mm 12mm; }`, `print-color-adjust: exact`, ocultamiento de `nav, footer, .no-print`, superficie `.proposal-print-surface` y reglas `break-inside: avoid` en `.print-avoid-break` y `.print-table-row`, permitiendo «Imprimir / Guardar como PDF» directamente desde `/panel` sobre `ProposalPreview.tsx`. |
| `public/_redirects` | **Compartido sin cambios** (`/* /index.html 200`). | Permite servir el SPA en `/formulario`, `/panel`, `/propuesta/[token]`, `/privacidad` e `/incentivos-florida` en Cloudflare Pages, mientras Pages enruta `/api/*` con prioridad hacia `functions/api/*`. |

### Código construido desde cero para el portal profesional

- **Base de datos y migración (`migrations/0001_init.sql`):** 4 tablas con llaves foráneas `ON DELETE CASCADE` (`projects`, `proposals`, `feedback`, `proposal_pdfs`), restricción de estados (`received`, `under_review`, `changes_requested`, `approved`, `in_production`) e índices únicos parciales de deduplicación activa (`idx_projects_active_dedup`, `idx_projects_client_submission_id`) sobre registros no en producción.
- **Capa backend (`functions/lib/`):** `env.ts` (respuestas JSON seguras sin CORS `*`), `validation.ts` (validación de los 12 campos de la guía, esquema completo `ProposalStructuredContent` con `fees` separado de `presupuestoProyecto`, y verificación binaria PDF), `auth.ts` (HMAC-SHA256 con Web Crypto y fail-closed `503`), y `db.ts` (repositorio transaccional y adaptador dual D1 / `node:sqlite`).
- **12 endpoints nuevos + catch-all (13 archivos nuevos, 14 totales en `functions/api/`):** `projects.ts`, `admin/{session,login,logout,projects}.ts`, `admin/projects/[id].ts`, `admin/projects/[id]/proposals.ts`, `admin/projects/[id]/proposals/[version]/pdf.ts`, `admin/projects/[id]/start-production.ts`, `proposals/[token].ts`, `proposals/[token]/{feedback,pdf}.ts` y `[[catchall]].ts`.
- **12 módulos frontend (`src/portal/`):** `types.ts`, `utils/{routing,intakeValidation,proposalSchema,chatgptPrompt,proposalPdf}.ts`, `components/{PortalLayout,ProposalPreview}.tsx` y `pages/{IntakeFormPage,AdminPanelPage,ClientProposalPage,PrivacyPage}.tsx`.

---

## 3. Pila tecnológica, persistencia, autenticación y estado de despliegue

### 3.1 Decisiones de persistencia y seguridad frente a `wrangler.toml` y Cloudflare Pages

1. **Cloudflare D1 + adaptador estructural dual (`D1Database` / `node:sqlite`) y tabla `proposal_pdfs`:**
   - En `wrangler.toml` el proyecto está configurado para Cloudflare Pages (`pages_build_output_dir = "dist"`, `compatibility_date = "2024-10-01"`) con un único binding D1 (`DB`) y sin buckets R2 ni namespaces KV provisionados.
   - Almacenar `projects`, `proposals`, `feedback` y los PDFs revisados (`<= 5 MB`) en la tabla `proposal_pdfs` dentro de D1 permite un despliegue **autocontenido** en Cloudflare Pages y ejecución local idéntica mediante Miniflare (`wrangler pages dev`).
   - Adicionalmente, `functions/lib/db.ts` implementa las interfaces `SqlExecutor`, `SqliteDatabaseLike` y `SqliteStatementLike` para ejecutar exactamente el mismo SQL y transacciones tanto sobre `D1Database` como sobre `node:sqlite` en las pruebas unitarias e integración de Vitest.
   - La deduplicación ante envíos repetidos se garantiza mediante `client_submission_id` y `dedup_key` (SHA-256 normalizado de correo, dígitos de WhatsApp, marca y oferta prioritaria) respaldados por índices únicos parciales cuando `status != 'in_production'`.

2. **Autenticación administrativa con HMAC-SHA256 y cookie `HttpOnly; SameSite=Lax`:**
   - `functions/lib/auth.ts` usa la API nativa **Web Crypto (`crypto.subtle`)** de Cloudflare Workers/Pages Functions (sin dependencias Node incompatibles con el runtime edge) para firmar la cookie `perquin_admin_session` (`HttpOnly; SameSite=Lax; Path=/`, `; Secure` bajo HTTPS, TTL 12 horas) y comparar credenciales en tiempo constante (`constantTimeEqual`).
   - Política **fail-closed**: si `ADMIN_PASSWORD` o `ADMIN_SESSION_SECRET` no están configurados en el entorno, `/api/admin/*` y `requireAdminAuth` responden HTTP `503` rechazando cualquier acceso. Si faltan credenciales de sesión del cliente, responden `401`.

3. **Reglas de integridad en servidor (`409 Conflict`):**
   - **Invalidación de versiones anteriores (`v1 -> v2`):** `submitFeedback` en `functions/lib/db.ts` rechaza con `409` cualquier aprobación o solicitud de cambios enviada desde un token cuyo `proposal.version !== project.current_version`.
   - **Candado de producción (`in_production`):** `POST /api/admin/projects/:id/start-production` exige en servidor que `project.status === 'approved'`, `current_version >= 1` y que el último registro en `feedback` para `current_version` sea explícitamente `'approved'`; de lo contrario devuelve `409 Conflict`.

### 3.2 Evidencia de verificación local

Toda la pila (frontend educativo, portal profesional, funciones Pages, SQLite/D1, generación/inspección de PDFs y puntos de entrada R5) está verificada localmente en la rama `feat/realtor-portal-pilot`:

- **Comprobación de tipos (`npm run typecheck`, `npm run typecheck:functions`, `npx tsc -p tsconfig.test.json --noEmit` y `npx tsc -p tests/e2e/tsconfig.json --noEmit`):** superadas con código de salida `0`.
- **Análisis estático (`npm run lint` con `oxlint` y `npx oxlint tests/e2e`):** `0` errores (`0` advertencias en `tests/e2e` y `0` advertencias nuevas en los archivos del portal y de la integración R5; solo permanecen las 26 advertencias preexistentes en módulos previos de compradores).
- **Pruebas unitarias e integración (`npm test` con Vitest + `node:sqlite`):** **10 archivos, 77/77 pruebas aprobadas** cubriendo validación 1:1 cliente/servidor, deduplicación, versionado `v1 -> v2`, candado de producción, generación de PDFs, componentes del portal, puntos de entrada R5 (`src/test/r5Integration.test.tsx`) y endurecimiento adversarial Tier 5 (`src/test/tier5Hardening.test.tsx`).
- **Compilación de producción (`npm run build`):** `tsc -b && vite build` genera `dist/` sin errores (`1.76s`).
- **Pruebas E2E de caja opaca (`tests/e2e/` con Playwright contra `wrangler pages dev` + D1 local, `124` pruebas totales):**
  - Suite `@portal` (Tiers 1–5): **100/100** pruebas aprobadas cubriendo formulario móvil, deduplicación, aislamiento de `tu_ruta_2027_data`, protección `401` de `/panel`, prompt Sección 9, PDFs revisados hasta 5 MB (incluidos nombres Unicode > 0xFF saneados en `Content-Disposition`), invalidación `v1 -> v2`, bloqueo `in_production`, enrutamiento `/propuesta/`, fallback manual de portapapeles, guardia anti doble clic, rechazo estricto de `:version` y diseño móvil 390px sin desbordamiento (`tests/e2e/tier5-adversarial.spec.ts`).
  - Suite `@r5` (Tiers 1–4): **24/24** pruebas aprobadas verificando este documento (`F9`), la preservación completa de la guía de compradores, la navegación real en escritorio/móvil/pie de página/pre-FAQ y los tres accesos R5 en ES/EN con `LegalModal` accesible (`role="dialog"`) (`F10`), con selectores estrictos verificados también en `T3-12` (`tests/e2e/tier3-combinations.spec.ts`).

### 3.3 Estado de credenciales externas y pasos pendientes para despliegue remoto en Cloudflare

Al ejecutar `npx wrangler whoami` en el entorno actual, Wrangler (`4.168.0`) reportó que **no existe sesión autenticada en Cloudflare** (`"You are not authenticated. Please run wrangler login."`). Además, `wrangler.toml` conserva el identificador local de desarrollo `database_id = "00000000-0000-0000-0000-000000000000"` para Miniflare.

Por ausencia de credenciales remotas de Cloudflare en este entorno, el despliegue remoto queda documentado como pendiente y requiere ejecutar los siguientes pasos con acceso a la cuenta de Cloudflare:

1. **Autenticarse en Cloudflare:**
   ```bash
   npx wrangler login
   ```
2. **Crear la base de datos D1 remota y registrar su `database_id` real en `wrangler.toml`:**
   ```bash
   npx wrangler d1 create casa-2027-portal-db
   ```
   Reemplazar `database_id = "00000000-0000-0000-0000-000000000000"` en `wrangler.toml` por el UUID devuelto.
3. **Configurar secretos obligatorios (y opcionales de correo) en Cloudflare Pages:**
   - `ADMIN_PASSWORD` (contraseña del panel `/panel`).
   - `ADMIN_SESSION_SECRET` (secreto aleatorio de al menos 32 caracteres para firmar HMAC-SHA256).
   - Opcionales para envío de PDFs en la guía de compradores: `RESEND_API_KEY` y `EMAIL_FROM`.
   ```bash
   npx wrangler pages secret put ADMIN_PASSWORD --project-name=casa-2027-landing
   npx wrangler pages secret put ADMIN_SESSION_SECRET --project-name=casa-2027-landing
   ```
4. **Aplicar la migración SQL en la base de datos D1 remota:**
   ```bash
   npx wrangler d1 migrations apply DB --remote
   ```
5. **Compilar y desplegar a Cloudflare Pages:**
   ```bash
   npm run build
   npx wrangler pages deploy dist --project-name=casa-2027-landing
   ```
