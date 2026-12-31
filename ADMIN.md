# Lucber Digital — Panel administrativo y métricas

## 1. Instalar y configurar
El ZIP incluye el sitio público, chatbot, administración y el código de la base de datos. Se reconstruyeron las carpetas de código a partir de la última versión entregada porque el ZIP recibido no las incluía. No se incluyeron credenciales personales ni archivos de caché.

- Ejecutá `npm ci` (o `npm install`), y conservá tu `.env.local` existente.
- `DATABASE_URL`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, `CHAT_RATE_SECRET`, `CHAT_DAILY_LIMIT`: las variables anteriores se mantienen.
- **Importante:** las credenciales originales estaban en un ZIP/en el chat. Rotá las contraseñas de la base de datos, token de Cloudflare y secretos expuestos; actualizá las variables tanto en local como en Vercel. No subas `.env.local` a Git.
- Agregá al archivo local y a Vercel `NEON_AUTH_BASE_URL=https://ep-floral-star-b68ngvyi.neonauth.c-2.sa-east-1.aws.neon.tech/neondb/auth`, `ADMIN_EMAILS=nicolasluciuk@yahoo.com` y `NEXT_PUBLIC_SITE_URL=https://www.lucberdigital.com`.
- Generá y agregá `NEON_AUTH_COOKIE_SECRET` con `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. No reutilices CHAT_RATE_SECRET.
- En Neon la migración `db/admin.sql` ya fue aplicada a la base existente. No necesitás repetirla en esa rama. En una rama nueva, ejecutá `db/chatbot.sql` y después `db/admin.sql`.
- La cuenta con el correo indicado ya fue creada en Neon Auth, y el registro abierto fue desactivado. Los orígenes de lucberdigital.com y www.lucberdigital.com se autorizaron. Para otros dominios o previews, autorizalos expresamente en Neon; no habilites comodines.
- Ejecutá `npm run dev` para probar en local. En producción, redeploy con las variables configuradas.

## 2. Iniciar sesión y equipo
Entrá a `/admin/`. Ingresá el correo autorizado, solicitá el código de seis dígitos enviado por Neon Auth e ingresalo en el formulario. Verificá la carpeta de spam. El sistema exige una sesión de Neon Auth, correo verificado y pertenecer a ADMIN_EMAILS, incluso para consultar y editar datos por API. No hay registro público.

Para dar acceso a otro administrativo: creá su cuenta en Neon Auth → Users, agregá el correo a ADMIN_EMAILS separado por comas y redeploy. Retirá un correo y redeploy para revocar su acceso al panel; también revocá sus sesiones en Neon Auth. Todos los autorizados pueden gestionar oportunidades; en esta versión no hay roles distintos ni invitaciones desde el panel. Neon Auth usa inicialmente su proveedor de correo compartido; para uso productivo, configurá un SMTP propio (por ejemplo el mismo Resend, smtp.resend.com, puerto 587, usuario resend y la API key como contraseña); el código de un solo uso evita la redirección entre el correo y el navegador. Desactivá Allow Localhost en Neon al terminar las pruebas locales.

## 3. CRM y alertas
Una solicitud aceptada se conserva en Neon aunque falle el correo. El panel tiene nuevos mensajes sin leer, contactos, consulta, conversación si fue autorizada, notas, cinco etapas comerciales y estado del aviso por correo. La tabla muestra 50 consultas por página; búsqueda y filtros se aplican a todas las consultas desde el servidor.

Para recibir notificaciones al correo indicado:
1. Abrí https://resend.com/ y verificá un dominio remitente siguiendo sus instrucciones DNS. Creá una API key con permiso de envío.
2. En local y Vercel agregá RESEND_API_KEY, NOTIFY_FROM (por ejemplo Lucber Digital <avisos@tu-dominio-verificado>) y NOTIFY_TO=nicolasluciuk@yahoo.com.
3. Redeploy; probá una solicitud real desde el sitio. Confirmá que figura en el panel y en bandeja de correo. No se adjunta información privada al mensaje, solo el enlace al panel.
4. Si el aviso falla o no se envía, abrí la consulta y usá "Enviar / reintentar correo". El envío inmediato usa una tarea de mejor esfuerzo tras responder al visitante; los datos de la solicitud ya se guardaron en forma persistente.

## 4. Métricas y automatización
Las estadísticas se agregan automáticamente por día de Argentina, evento, página y tipo de botón. Incluye vistas, clics, WhatsApp, aperturas de chat, respuestas y solicitudes reales registradas. El panel se actualiza cada 60 segundos con períodos de 7, 30 y 90 días, ranking de botones, páginas, gráfico y exportación CSV. Las vistas **no son usuarios únicos** y los clics WhatsApp no confirman un mensaje enviado; la relación solicitudes/vistas es orientativa, no atribución de usuarios individuales. No hay datos retrospectivos de clics antes del despliegue. No recoge texto de formularios en analítica; respeta señales DNT/GPC y la opción local de exclusión.

Para automatizar el resumen diario por correo (opcional): generá otro secreto aleatorio independiente y guardalo en CRON_SECRET en Vercel. Configurá un Vercel Schedule para GET /api/cron/metrics/ a las 12:00 UTC (09:00 Argentina), con Authorization: Bearer CRON_SECRET. También se incluye vercel.cron.example.json para proyectos compatibles con Cron Jobs; renombralo a vercel.json solo si usás esa modalidad y revisá el plan. El endpoint está protegido, evita reenvíos de un mismo día y usa el mismo proveedor de correo. No se habilita una programación externamente desde este ZIP. Revisá los términos del plan de Vercel para uso comercial.

La analítica tiene un tope de protección de 150 eventos por visitante/día y 5000 globales/día; al llegar al tope habrá subregistro, no cargos de IA por registrar eventos. Evaluá periódicamente almacenamiento, uso y retención de datos en Neon. La página de privacidad es una descripción técnica inicial: revisala para tus políticas y obligaciones.

## 5. Validación
`npm run typecheck` y `npm run build`. Probá en local o producción: un correo autorizado, una cuenta no autorizada, una solicitud, abrir su detalle, actualizar notas y estado, y regresar al sitio público para generar clics. La integración Resend requiere tus credenciales y verificar el remitente; el correo de inicio de sesión se valida al usar el enlace en tu propia bandeja.

## Módulo comercial nuevo
Para cotizador ampliado, propuestas PDF, fechas de seguimiento y enlaces UTM, consultá COMERCIAL.md. La migración adicional es db/commercial.sql. No hay nuevas variables de entorno.


## CRM 2.0
- **Oportunidades:** tablero con las cinco etapas actuales, búsqueda global y paginación por etapa. Arrastrá o seleccioná una etapa para modificarla. Los seguimientos vencidos y propuestas expiradas se muestran en el resumen y los filtros.
- **Proyecto y cliente:** desde una consulta Ganada, podés crear un borrador privado o vincular un proyecto existente del mismo correo. Revisá los datos en Portal de clientes antes de habilitar el acceso; no se envía correo ni se cobra al vincular. Cada consulta tiene como máximo un proyecto asociado.
- **Historial:** conserva cambios de etapa, notas, seguimientos, presupuestos y vínculos desde esta versión; no reconstruye cambios anteriores.
- **Finanzas:** cobros registrados en el portal por mes, saldos pendientes y gastos manuales por moneda. Anular un gasto conserva el registro. No representa un saldo bancario, ganancia contable o factura fiscal.
- Migración aditiva: `db/crm-v2.sql`, después de las migraciones del portal y comercial. Sin nuevas variables de entorno. Los recordatorios son internos al CRM, no envían correos automáticamente.

### Redes sociales (solo administradores)

El CRM incluye una vista de lectura de Zernio (Instagram y TikTok) y Upload-Post (Facebook). Guarda las credenciales exclusivamente como variables privadas de servidor en Vercel: `ZERNIO_API_KEY`, `UPLOAD_POST_API_KEY`. Opcionalmente fija cada cuenta Zernio mediante `ZERNIO_INSTAGRAM_ACCOUNT_ID` y `ZERNIO_TIKTOK_ACCOUNT_ID` (si no se definen, se aceptan exclusivamente los usuarios verificados lucberdigital de Instagram y niko_lkl de TikTok). Upload-Post usa `UPLOAD_POST_PROFILE` (default) y `UPLOAD_POST_FACEBOOK_PAGE_ID` (la página de Lucber). Las claves nunca deben tener prefijo NEXT_PUBLIC ni incluirse en Git. El panel no crea, modifica ni elimina contenido; consulta las colas existentes y permite abrir los gestores externos para programar. No requiere migraciones. La integración Zernio utiliza API v1, que sigue disponible; revisar su actualización a v2 antes de su fin de mantenimiento en marzo de 2027.

### Growth Analytics (solo administradores)
- CRM → Growth Analytics: período de 7/30/90 días, recorrido comercial, atribución por canal y cobros registrados, ranking de publicaciones, campañas, historial e informes.
- La migración aditiva es `db/growth-analytics.sql`. Los cobros se atribuyen a la consulta original únicamente cuando un proyecto está vinculado a ella. Las consultas se agrupan por fecha de creación y estado actual; los pagos por fecha real registrada. No se mezclan ARS y USD, ni se cuentan vistas como usuarios únicos.
- Usá los enlaces UTM del módulo Contenido o Campañas. Una campaña paga usa un código `ld-ads-...`. Registrá el gasto en Finanzas como Publicidad y vinculá el mismo canal y código en Growth Analytics. La relación de cobros/gasto mide solo registros atribuibles y no equivale a ROAS oficial ni ganancia contable. Los registros de prueba que no hayan sido anulados siguen formando parte de los datos del CRM.
- Las capturas se conservan por red y fecha con los valores de seguidores actuales y ventanas móviles de 30 días. No hay retroactividad ficticia. La tarea diaria GET `/api/cron/growth/` está configurada en `vercel.json` (12:00 UTC / 09:00 Argentina); requiere `CRON_SECRET` privado de 32 caracteres o más en producción. No afecta la programación de publicaciones. Abrir Growth Analytics con 30 días también guarda la primera captura disponible del día.
- El informe semanal usa la configuración existente de Cloudflare Workers AI; solo envía estadísticas agregadas. No envía nombres, correos, conversaciones, textos de publicaciones ni enlaces. Se conserva un informe por semana y período. Las recomendaciones son orientativas.

**Calendario unificado:** Buffer aporta la cola de Facebook e Instagram por una clave privada `BUFFER_API_KEY` con permisos `account:read` y `posts:read` exclusivamente, usando consultas GraphQL (sin mutaciones). La organización y los dos canales de Lucber están fijados a IDs verificados y pueden configurarse mediante `BUFFER_ORGANIZATION_ID`, `BUFFER_FACEBOOK_CHANNEL_ID`, `BUFFER_INSTAGRAM_CHANNEL_ID`. Mantener la clave en Vercel, no en Git; vence el 30/12/2027 y debe rotarse antes. Las lecturas se cachean brevemente para cuidar el límite gratuito. 

Metricool Free no ofrece API directa para esta aplicación; el calendario importa una copia de solo lectura obtenida de la conexión autorizada de ChatGPT. Aplicar `db/social-calendar.sql` antes de usar esta función. Cada fila de `lucber_social_calendar_imports` contiene el mes en formato fecha primer día, proveedor metricool, `captured_at` y un array JSON de objetos `{id,platform,date,caption}` (ID de Metricool, red Facebook/Instagram, fecha ISO UTC, texto). La importación se reemplaza por mes solo tras una lectura completa del planificador; se muestra su fecha y estado "Programada · copia", nunca como envío confirmado. Para refrescarla, solicitar otra consulta de Metricool y un upsert del mes; no modifica publicación alguna. Los días cubiertos representan registros de contenido, no garantía de publicación.

TikTok nativo: `db/social-native-calendar.sql` guarda una copia privada de publicaciones futuras de @niko_lkl visibles desde su perfil autenticado. Importar únicamente tras verificar una lectura de la cuenta y sus fechas; usar hora argentina (-03:00) y guardar fecha ISO UTC. Una fila por mes, array `{id,date,caption,url,thumbnail}`, con el enlace original de TikTok y miniatura HTTPS observada. Nunca guardar cookies ni credenciales. La copia es manual, no una API de programación; las miniaturas pueden vencer. Los registros vencidos y no reconciliados con una publicación real aparecen como «Sin confirmar». La galería obtiene miniaturas de proveedores cuando están disponibles; Metricool admite `mediaUrl` opcional para previsualizar el video. No se envían, editan ni eliminan publicaciones.

Social Studio organiza Resumen, Calendario, Contenido publicado, Rendimiento, Comunidad e Informes. La vista semanal muestra las miniaturas por día; los filtros de red, estado y búsqueda no alteran las colas. El historial usa un endpoint solo admin de lectura sobre `lucber_growth_social_snapshots`, sin nuevas tablas ni capturas duplicadas. Los informes PDF y CSV se generan desde datos ya recuperados. Para actualizar las copias de TikTok nativo y Metricool, pedir una nueva importación a ChatGPT una vez por semana o cuando falten publicaciones. No interpretar una copia vencida como publicación confirmada.

### PayPal Checkout (USD)

Los presupuestos conservan su moneda contractual ARS. El precio internacional se calcula con el equivalente USDT/ARS y `INTERNATIONAL_PRICE_MARKUP_PCT` (por defecto 25.1); se confirma al iniciar la orden y queda congelado para ese intento. No constituye una garantía de liquidación en pesos.

- Migración: `db/client-paypal.sql` (aplicar antes del código).
- Sandbox: `PAYPAL_SANDBOX_CLIENT_ID`, `PAYPAL_SANDBOX_CLIENT_SECRET`, `PAYPAL_SANDBOX_MERCHANT_ID`, `PAYPAL_SANDBOX_WEBHOOK_ID`. Endpoint: `https://www.lucberdigital.com/api/paypal/sandbox-webhook/`. Se prueba desde Gestión → Presupuestos y cobros, con comprador Sandbox, sin tocar proyectos reales.
- Producción: `PAYPAL_LIVE_CLIENT_ID`, `PAYPAL_LIVE_CLIENT_SECRET`, `PAYPAL_LIVE_MERCHANT_ID`, `PAYPAL_LIVE_WEBHOOK_ID`. Endpoint: `https://www.lucberdigital.com/api/paypal/webhook/`. Activar `PAYPAL_PAYMENTS_ENABLED=true` solo después de verificar el comercio, probar Sandbox y registrar el webhook Live.
- Eventos: CHECKOUT.ORDER.APPROVED, CHECKOUT.ORDER.COMPLETED, CHECKOUT.ORDER.DECLINED, CHECKOUT.ORDER.VOIDED, CHECKOUT.PAYMENT-APPROVAL.REVERSED (si está disponible), PAYMENT.CAPTURE.COMPLETED, PAYMENT.CAPTURE.PENDING, PAYMENT.CAPTURE.DENIED (o DECLINED según disponibilidad), PAYMENT.CAPTURE.REFUNDED, PAYMENT.CAPTURE.REVERSED.
- El webhook verifica la firma contra PayPal y consulta la orden por API; no alcanza con regresar del checkout. Una sola captura completa permite cancelar la deuda contratada. Reembolso o reversión requiere conciliación manual; no se crea otro cobro automáticamente. Finanzas muestra neto confirmado en USD; no se convierte automáticamente a pesos ni USDT.
- Mercado Pago, comprobantes y PayPal comparten un bloqueo por concepto; no inicies otro medio si hay una orden abierta. La cancelación de la pantalla del checkout no implica cancelación definitiva de la orden del proveedor.

