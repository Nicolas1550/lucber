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
