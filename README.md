# Lucber Digital 2.3
Estudio digital y portfolio comercial. Next.js 16, React 19, TypeScript, Tailwind CSS 4, GSAP ScrollTrigger, Three.js y Lucide. Proyecto Next.js con rutas API del lado servidor. Desplegar en Vercel como Next.js (no como exportación estática).

## Desarrollo
Instalá Node.js 22 o superior. Abrí la carpeta del proyecto en VS Code:
```bash
npm install
npm run dev
```
Abrí http://localhost:3000. Para compilar:
```bash
npm run typecheck
npm run build
```
Next genera el build en .next/. En Vercel importá el repositorio como proyecto Next.js, sin configurar out/ como directorio de salida. Para activar el chatbot, seguí la guía CHATBOT.md.

## Estructura
- app/ — layout, homepage, rutas de proyecto, demos e identidad SEO.
- components/ — bloques del sitio, portfolio 3D, cotizador, hero WebGL, tienda y CMS.
- lib/content.ts — información comercial, precios, número de WhatsApp y datos de portfolio.
- public/assets/ — fotografías, capturas, fuentes y recursos.
- app/globals.css — arquitectura visual y responsive; Tailwind CSS disponible.

## Observaciones
- WhatsApp: número móvil en formato internacional +54 9 2964 541181, confirmar antes de publicar al público.
- Las demos de VETA Casa y PULSO Tech guardan únicamente el carrito de ejemplo en localStorage. Mercado Pago es una simulación local sin credenciales, API, formulario de tarjeta ni cobro. WhatsApp muestra una vista previa del mensaje de pedido que se puede copiar; el enlace real solo inicia una consulta comercial a Lucber Digital. La demo CMS guarda datos únicamente en el navegador; no tiene backend real ni requiere autenticación.
- La experiencia de Botic Partners corresponde a Nicolás Luciuk. VETA Casa y PULSO Tech son marcas conceptuales de demostración; las imágenes y los precios de producto son ilustrativos. Para aceptar pagos reales, implementar Checkout Pro o Bricks con un backend seguro, validación de precios en servidor y webhooks verificados; configurar credenciales solo del lado servidor. Las demos presentes no procesan pagos reales.
- Precios en ARS. El hosting, el dominio, los plazos y las integraciones se acuerdan antes de contratar.
- El formulario genera un mensaje de WhatsApp, no envía automáticamente.
- No hay testimonios ficticios, resultados comerciales inventados ni servicio externo de analítica activo.

## Dominio propio y SEO
Si desplegás en Vercel o conectás un dominio propio, configurá `NEXT_PUBLIC_SITE_URL` con tu URL pública para ajustar Open Graph, robots.txt y sitemap.xml.

## Identidad visual oficial
El logo original proporcionado por Lucber Digital se incluye sin modificar en `public/assets/lucber-logo.webp`. El menú utiliza su monograma LB recortado visualmente mediante CSS; el pie muestra el logo completo. La paleta principal utiliza azul eléctrico y tonos azulados. Las marcas originales de las demos y los proyectos conservan sus colores.
El favicon y el icono de inicio móvil son versiones reducidas del monograma extraído del mismo logo.

## Redes sociales

Los enlaces oficiales se configuran en `lib/content.ts` (business.socials). Se muestran en la sección de contacto y en el pie del sitio. El dominio de producción por defecto es `https://www.lucberdigital.com`.

## Herramientas digitales y portal de clientes
- `/herramientas/diagnostico/`: recomienda servicios de acuerdo con cuatro respuestas y permite enviar una consulta al CRM o WhatsApp.
- `/demos/marketing/`: calendario de ejemplo, vistas de contenido e informes simulados; no conecta cuentas reales de redes.
- `/herramientas/auditoria/`: revisión técnica básica de la página pública de inicio. Si falla la conexión directa, consulta el HTML mediante Microlink (sin inventar estado HTTP, latencia o verificación TLS). No es una auditoría Lighthouse.
- `/admin/clientes/`: crear proyectos con el email autorizado del cliente, editar avance, publicar entregas, fechas, documentos e informes. Los documentos se exportan a PDF desde los datos registrados. Las entregas de contenido o diseño pueden requerir aprobación o cambios.
- `/clientes/login/`: el cliente ingresa el correo autorizado y confirma el código de verificación de Neon Auth. Solo puede ver proyectos activos asociados a su correo y entregas visibles. La primera vez debe verificar el correo con un código; después puede usar Google con el mismo correo del proyecto o seguir ingresando con un código de acceso. Al guardar un proyecto activo, se crea la cuenta Neon Auth si no existe (requiere rol admin de Neon Auth en la cuenta administrativa, además de la lista de administradores de Lucber). No se permite el registro público ni se usa una clave de gestión de Neon.
- Para una base nueva, ejecutar la migración aditiva `db/client-portal.sql` sobre la base Neon antes de usar el portal. Conserva las tablas existentes. No se necesitan credenciales adicionales si el CRM y Neon Auth ya funcionan. No se incluyen usuarios ni datos de clientes de ejemplo.

### Mensajería y archivos privados

- Aplicar `db/client-workspace.sql` después de `db/client-portal.sql` (migración aditiva).
- CRM: seleccioná un proyecto; las pestañas **Archivos** y **Mensajes** aparecen sobre el editor. Subí archivos PDF, DOCX, XLSX, JPG, PNG o WEBP de hasta 3 MB, elegí si son visibles y administrá descargas. El límite inicial es 25 MB y 100 archivos por proyecto, 100 MB para toda la agencia. Los ocultos también consumen almacenamiento; eliminarlos exige confirmación. Los archivos son privados y se descargan a través de rutas autenticadas. No se escanean con antivirus: no abrir archivos de origen desconocido.
- Portal: en **Documentos** se mantienen los PDF generados y aparecen los adjuntos compartidos. **Mensajes** es un chat humano bidireccional por proyecto; el indicador se actualiza cada 30 s y el chat cada 12 s con la pestaña visible. Las lecturas administrativas son compartidas por el equipo. No envía avisos por correo ni usa IA. Los proyectos suspendidos no aceptan mensajes ni exponen archivos al cliente.

### Gestión del proyecto para clientes
Aplicar la migración aditiva `db/client-operations.sql` antes de desplegar. El acceso a cada proyecto requiere sesión y correo asignado; las tablas nuevas tienen RLS sin permisos públicos. El CRM permite registrar conceptos y pagos parciales en ARS o USD (registro manual, no pasarela ni facturación fiscal), responder solicitudes, revisar la ficha inicial y cargar informes mensuales reales por canal. El portal muestra esta información, una bandeja de avisos recientes y permite enviar solicitudes y la ficha. Los avisos se consultan en el portal; no generan correos ni push. Los informes son manuales, sin conexión automática con redes. El botón Clientes en el encabezado dirige al portal existente; el acceso inicial continúa por correo verificado. El chatbot adjunta al enviar una solicitud los últimos 40 mensajes, con consentimiento informado obligatorio.

### Presupuestos privados y cobros
Aplicar `db/client-quotes.sql` después de `db/client-operations.sql`. En Gestión → Presupuestos se envía alcance, total ARS, vigencia, anticipo/saldo o pago completo. La aceptación del cliente crea los conceptos de pago de manera atómica. Para transferencia se configura la cuenta receptora en la tabla privada `lucber_transfer_settings`; el cliente informa una referencia, el administrador verifica el ingreso real y lo registra. Los fondos nunca se mueven desde el CRM.
Mercado Pago Checkout Pro (Orders) permanece desactivado hasta verificar la integración: `MP_PAYMENTS_ENABLED=true`, `MP_MODE=production`, `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET`, `MP_SELLER_ID` deben configurarse exclusivamente en el servidor tras la prueba y aprobación. Webhook: `https://www.lucberdigital.com/api/pagos/mercadopago/webhook/`, tópico Orders, firma HMAC validada y consulta autenticada de orden antes de modificar el registro. El flujo protege contra doble pago por el mismo concepto. Reembolsos/contracargos requieren conciliación administrativa; no se ejecutan reembolsos desde el CRM. No almacenar credenciales en Git. La variable independiente `MP_TEST_ACCESS_TOKEN` permite crear una orden ficticia de ARS 100 desde el CRM, sin asociarla a ningún proyecto ni cliente. El botón de cobro real no aparece cuando la integración está deshabilitada.
