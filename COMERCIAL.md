# Lucber Digital — módulo comercial

Esta versión incluye el acceso privado por **código de seis dígitos**, chatbot, CRM y analítica de la versión anterior, más un cotizador, propuestas PDF, agenda de seguimiento y atribución de campañas.

## Instalar
1. Detené el servidor. Extraé el ZIP y copiá el contenido de `Lucber-Digital` sobre tu proyecto actual (la carpeta que contiene `package.json`).
2. Conservá tu archivo `.env.local` y tu repositorio. El ZIP no trae claves. No necesita nuevas variables. Si conservás claves expuestas anteriormente, rotalas.
3. Ejecutá `npm install` (agrega pdf-lib) y `npm run dev`.
4. Entrá a `http://localhost:3000/admin/` e ingresá el código recibido por correo. En producción, actualizá GitHub y redeploy en Vercel.

## Base de datos
`db/commercial.sql` se aplicó a la rama existente de Neon. Es una migración aditiva e idempotente: no borra consultas, métricas, usuarios ni sesiones. En una base nueva ejecutá, en orden, `db/chatbot.sql`, `db/admin.sql`, `db/commercial.sql`.

## Cotizador público
Elegí el objetivo: landing ($39.000), landing + CMS ($79.000) o e-commerce ($120.000 ARS). Los adicionales se seleccionan y se cotizan manualmente; no se inventan importes, plazos ni descuentos. Si se envía la solicitud (formulario y autorización), queda en Consultas del CRM con detalle y precio base orientativo. WhatsApp sigue disponible; abrirlo no significa que el mensaje se envió.

## Presupuesto PDF
En Administración → Consultas → abrir el cliente → Presupuesto profesional. Confirmá título, total en ARS, alcance y vigencia; guardá y descargá el PDF con logo. Compartilo con el cliente por el medio acordado y actualizá el estado comercial manualmente. Guardar un PDF no significa que fue enviado ni aceptado; el importe de ganadas no es un cobro verificado. No se genera factura fiscal ni se procesa un pago.

## Seguimiento
Las nuevas solicitudes reciben una fecha a dos días calendario. Entrá en Resumen → Próximos seguimientos. Podés cambiar la fecha, quitar recordatorio o marcar contacto realizado (reprograma a dos días). Las oportunidades ganadas o perdidas no tienen alertas activas. Los registros anteriores no se reprograman sin intervención. El resumen diario ya preparado por correo incluye el número pendiente, si configurás Resend, CRON_SECRET y una programación compatible como se explica en ADMIN.md. No se envían mensajes al cliente automáticamente.

## Campañas
Administración → Métricas → Generador de enlaces de campaña. Elegí Instagram o Facebook, escribí un nombre de campaña (enero-2027, por ejemplo) y un código distinto por publicación (reel-01-landing). Copiá el enlace generado y usalo donde la red permita enlaces. Se conservan solo canal conocido y códigos de campaña deliberados `ld-...` de primera llegada por pestaña, no el URL completo ni un identificador persistente. Para referencias sin UTM se estima la red por el dominio de referencia; cuando la red no lo informa puede quedar como directo. DNT, GPC y la opción de privacidad desactivan atribución. Las estadísticas históricas sin atribución se mantienen como desconocidas; las vistas nuevas no son personas únicas. Ganadas cuenta el estado actual de solicitudes que llegaron dentro del período, no la fecha del cobro.

## Pruebas
Se verificaron compilación, consultas SQL y migración repetible con una base Postgres aislada de prueba, y un PDF multipágina generado con el logo. Se aplicó y verificó la migración de Neon real sin modificar datos existentes. La prueba con tu sesión real y datos nuevos se realiza al ejecutar el proyecto; no se desplegó por vos.
