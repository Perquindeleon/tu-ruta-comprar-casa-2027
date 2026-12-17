# Tu Ruta 55+ — Documentación Legal Bilingüe (Para Revisión) y Guía Cloudflare D1

> **Estado:** Borrador para revisión y aprobación expresa de Perquin de León.  
> **Variables pendientes de definir:** `PUBLIC_BASE_URL` (`https://perquindeleon.com/tu-ruta-55` o `https://turuta55.com`), `CONTACT_EMAIL`, `SUPPORT_EMAIL`, `PRIVACY_EMAIL`, `ALERTS_EMAIL`. Mientras permanezcan vacías, no se mostrarán direcciones provisionales como contactos operativos.

---

## 1. Documentación Legal Completa (Español)

### 1.1 Política de Privacidad
Tu Ruta 55+ es un directorio informativo gratuito creado por Perquin de León. Respetamos tu privacidad y aplicamos minimización estricta de datos:
- **Sin registro obligatorio:** Puedes buscar programas, leer fichas y guardar tu plan en Mi Ruta sin crear cuenta ni proporcionar datos personales.
- **Sin datos sensibles en servidores:** Nunca solicitamos número de Seguro Social (SSN), ITIN, cuentas bancarias, contraseñas ni documentos de identidad. Las respuestas del orientador personalizado sobre edad, ingresos o situación migratoria se procesan únicamente dentro de tu navegador y **nunca** se almacenan en cookies, registros del servidor, bases de datos ni enlaces o PDFs compartidos.
- **Formularios voluntarios (cuando estén habilitados):** Si decides suscribirte a avisos gratuitos o enviar una sugerencia, recopilamos únicamente el correo electrónico y la preferencia territorial/categoría con tu consentimiento expreso. Tu correo se cifra (AES-GCM 256 bits) y no se vende ni se comparte con terceros.

### 1.2 Términos de Uso y Aviso de Responsabilidad
- **Independencia de organismos gubernamentales:** Tu Ruta 55+ es una plataforma educativa e informativa independiente de Perquin de León. No está afiliada, asociada, patrocinada ni respaldada por ninguna agencia gubernamental federal, estatal, territorial o municipal.
- **Sin garantía de elegibilidad:** La información presentada tiene fines orientativos y se basa en fuentes oficiales consultadas en la fecha indicada en cada ficha. La elegibilidad final, los montos, los plazos y la aprobación de cualquier beneficio corresponden exclusivamente a cada entidad oficial administradora.
- **Gratuidad:** Consultar Tu Ruta 55+ es 100 % gratuito. Nadie está autorizado a cobrar en nombre de Tu Ruta 55+ por buscar o postular a programas públicos.

### 1.3 Consentimiento de Comunicaciones (Doble Confirmación)
Al ingresar tu correo electrónico y marcar la casilla de autorización, otorgas tu consentimiento expreso para recibir un correo de confirmación (*double opt-in*) y, una vez confirmado, avisos gratuitos sobre nuevos programas o actualizaciones del directorio según el estado y categorías seleccionadas.

### 1.4 Retención y Eliminación de Datos
- **Retención:** Conservamos los correos de alertas únicamente mientras la suscripción permanezca activa o pendiente de verificación (las solicitudes sin confirmar caducan en futuras limpiezas periódicas).
- **Cancelación y eliminación inmediata:** Puedes darte de baja y solicitar la eliminación de tu correo en cualquier momento mediante el enlace incluido en cada correo o enviando una solicitud a `PRIVACY_EMAIL` (una vez habilitado). Al procesarse la baja (`DELETE /api/ruta55/intake`), el registro pasa a estado `unsubscribed` y el correo cifrado se sobrescribe como `REDACTED`.

---

## 2. Complete Legal Documentation (English)

### 2.1 Privacy Policy
Your Path 55+ is a free informational directory created by Perquin de León. We follow strict data minimization:
- **No registration required:** You can search programs, read guides, and build your My Path action plan without creating an account.
- **No sensitive data stored on servers:** We never request Social Security numbers (SSN), ITINs, bank accounts, passwords, or identity documents. Guided questionnaire answers regarding age, income, or immigration status are processed strictly inside your browser and are **never** saved in cookies, server logs, databases, shared links, or PDFs.
- **Voluntary forms (when enabled):** If you choose to subscribe to free benefit alerts or submit a suggestion, we store only your email address and selected jurisdiction/categories with your explicit consent. Emails are encrypted (AES-GCM 256-bit) and never sold or shared with third parties.

### 2.2 Terms of Use & Disclaimer
- **Independence from government agencies:** Your Path 55+ is an independent educational platform by Perquin de León and is **not affiliated with, endorsed by, or associated with any federal, state, territorial, or municipal government agency**.
- **No guarantee of eligibility:** Information is provided for educational guidance based on official sources checked on the date shown on each card. Final eligibility, benefit amounts, and approvals are determined solely by each administering official agency.
- **100% Free:** Using Your Path 55+ is completely free.

### 2.3 Communications Consent (Double Opt-In)
By entering your email and checking the consent box, you give explicit consent to receive a verification email (double opt-in) and, once confirmed, free notifications about new or updated assistance programs matching your selected preferences.

### 2.4 Data Retention & Deletion
- **Retention:** Alert emails are retained only while your subscription remains active or pending verification.
- **Unsubscribe & immediate deletion:** You may unsubscribe and request data deletion at any time via the link in any email or by contacting `PRIVACY_EMAIL` (once configured). Processing a removal (`DELETE /api/ruta55/intake`) marks the record `unsubscribed` and overwrites the encrypted email with `REDACTED`.

---

## 3. Guía Exacta de Cloudflare D1 Independiente (`RUTA55_DB`)

> **Garantía de aislamiento:** Estas bases usan el binding `RUTA55_DB` y la carpeta `migrations_ruta55/`. **No tocan `DB`, `realtors-portal-preview`, `realtors-portal-production` ni `migrations/`.**

```powershell
# Paso 1: Crear las dos bases independientes en Cloudflare D1
npx wrangler d1 create ruta55-preview
npx wrangler d1 create ruta55-production

# Paso 2: Añadir en wrangler.toml (con los database_id devueltos en el Paso 1):
# [[d1_databases]]
# binding = "RUTA55_DB"
# database_name = "ruta55-production"
# database_id = "<ID_RUTA55_PRODUCTION>"
# migrations_dir = "migrations_ruta55"
#
# [[env.preview.d1_databases]]
# binding = "RUTA55_DB"
# database_name = "ruta55-preview"
# database_id = "<ID_RUTA55_PREVIEW>"
# migrations_dir = "migrations_ruta55"

# Paso 3: Aplicar migraciones primero en Preview y comprobar tablas
npx wrangler d1 migrations apply ruta55-preview --remote --env preview
npx wrangler d1 execute ruta55-preview --remote --env preview --command="SELECT name FROM sqlite_master WHERE type='table';"

# Paso 4: Aplicar migraciones en Production (cuando esté autorizado)
npx wrangler d1 migrations apply ruta55-production --remote
```
