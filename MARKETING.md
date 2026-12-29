# Marketing y publicidad — actualización de Lucber Digital

## Oferta pública definida
- Marketing Inicial: 15 contenidos originales/mes, $29.900 ARS.
- Marketing Profesional: 22 contenidos originales/mes, $49.900 ARS.
- Marketing Premium: 30 contenidos originales/mes, $69.900 ARS.
- Cada pieza se adapta a Instagram, Facebook y TikTok. Hasta 45/66/90 publicaciones si se distribuye en las tres redes.
- Meta Ads: $29.900 al mes como servicio independiente; $24.900 al mes como adicional a cualquier plan de marketing. Una campaña activa, hasta dos anuncios, seguimiento semanal e informe.
- La inversión publicitaria se paga a Meta por separado; no se prometen resultados.
- Packs web: landing $19.900 + Inicial; CMS $49.900 + Profesional; ecommerce $79.900 + Premium. La web se paga una sola vez y el descuento exige 3 meses de marketing. Los packs usan las cantidades de la oferta elegida (15/22/30).

## Cómo funciona
- El catálogo en `lib/offers.ts` centraliza precios y condiciones. El cotizador y el CRM identifican cada variante, incluyendo Meta Ads.
- Las solicitudes del cotizador usan el endpoint existente. El servidor valida el servicio y calcula el precio inicial; no acepta importes ingresados por el visitante. No se requiere una migración adicional de base de datos.
- En el CRM, el precio base de un pack equivale al primer mes; el importe recurrente aparece por separado. El PDF comercial permite confirmar las condiciones en el alcance.
- Lucber AI recibe los nuevos servicios y precios como contexto; las métricas distinguen marketing, packs y Meta Ads.

## Probar y desplegar
1. Extraé este ZIP en una carpeta nueva. Conservá tus archivos locales de configuración fuera del repositorio.
2. Copiá tu propio `.env.local` de la instalación anterior para una prueba real del CRM y chatbot; no copies secretos al repositorio.
3. Ejecutá `npm ci`, `npm run typecheck`, `npm run build` y `npm start`.
4. Visitá `http://localhost:3000/#marketing` y probá las opciones.
5. Subí los cambios de código al repositorio existente y deja que Vercel construya una nueva versión. Conservá las variables existentes en Vercel, especialmente `ADMIN_EMAILS` con ambos administradores, las credenciales de Neon y Cloudflare, y los secretos.

Este ZIP excluye `.env.local`, `node_modules` y `.next`. No es necesario volver a configurar Neon ni cambiar los permisos de administración.
