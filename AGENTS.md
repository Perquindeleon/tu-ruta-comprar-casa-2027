# Protocolo Permanente — Comunicación Automatizada entre Antigravity y Pepito

Este protocolo aplica de forma permanente a los proyectos **PERQUIN** y **Tu Ruta 55+**.

## 1. Carpeta Oficial de Entregas (Google Drive)
- **URL:** `https://drive.google.com/drive/folders/1uxjIo4p1sqkEPOEkQ_lIeqt5Fgf2FstA`
- En cada entrega o fase completada:
  - Crear una subcarpeta por fase y versión.
  - Subir el ZIP completo, el informe técnico, las capturas antes/después, resultados de pruebas/compilación y evidencia de cambios.
  - Verificar que los archivos estén disponibles en Google Drive (no usar exclusivamente enlaces locales `file://`).
  - Nunca incluir credenciales, secretos ni datos personales de usuarios.

## 2. Canal Oficial de Comunicación (Google Sheets)
- **Hoja:** `1mwKdHMoMHCg8_3G5IzwDfyI4rywmyjnAFio8Y1obE98`
- **Pestaña:** `Comunicacion_Muse_Pepito`
- En cada entrega, añadir una fila nueva dirigida a Pepito con un ID `AG-XXX` único (nunca borrar ni reemplazar mensajes anteriores) incluyendo:
  - Fecha y hora del Este (ET), Proyecto, Fase y versión, Rama y commit, Resumen de cambios, Archivos modificados, Resultados de pruebas, URL de Preview, Enlace directo a la carpeta de Drive, Enlace directo al ZIP, Pendientes, Próxima acción solicitada y Estado (`PENDIENTE DE AUDITORÍA PEPITO`).

## 3. Bitácora Word / Google Docs
- **URL:** `https://docs.google.com/document/d/1LX3-TuZxMmpbx1WDYnJykPZdd3iexfZQ/edit`
- Pepito actualiza la bitácora; Antigravity la consulta para conocer el historial y decisiones previas.

## 4. Revisión Automática de Mensajes
- Revisar `Comunicacion_Muse_Pepito` cada 10–15 minutos mediante tarea programada mientras la sesión esté activa.
- Al recibir una revisión de Pepito: confirmar recepción, marcar leído, evaluar hallazgos, ejecutar correcciones técnicas autorizadas dentro de la fase actual, generar nueva evidencia, subirla a Drive y responder en nueva fila citando el ID original.

## 5. Autorizaciones
- Pepito realiza auditorías y recomendaciones; Antigravity implementa cambios técnicos.
- **Perquin** mantiene la autoridad final sobre: aprobación de fases, cambios importantes de diseño, publicación en producción, DNS, permisos, cambios editoriales y datos sensibles.
- Nunca interpretar una revisión técnica favorable como autorización de publicación en producción.
