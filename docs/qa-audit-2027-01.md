# Lucber Digital — entrega de auditoría 01/01/2027

## Alcance
- Pantallas de recuperación (pública, cliente, administrador y global), espera y registros sanitizados de errores.
- Cabeceras de seguridad y prevención de indexación de rutas privadas y previews.
- Formulario de contacto con consentimiento y atribución; deduplicación de envíos idénticos recientes mediante transacción y bloqueo por contacto. El clic en WhatsApp sigue siendo independiente.
- Centro de atención y búsqueda global de consultas, proyectos y presupuestos, con enlaces a pendientes reales.
- Resumen del cliente con últimas entregas, filtros, calendario exportable e invitación manual al correo verificado asignado. No se envía correo ni se cambia el permiso automáticamente.
- Conciliación visible, validaciones de enlaces MP y pruebas de ambos proveedores; no se altera la moneda, precios, autorizaciones ni configuración de cobros.
- Siete páginas de soluciones por rubro y ubicación, sitemap y metadatos. Demos ficticias conservan noindex.
- Carga diferida de 3D y animaciones, menor trabajo en móviles y preferencia de movimiento reducido.
- Próximos vencimientos financieros y CSV de importes por moneda; indicadores de calidad de atribución en Growth Analytics.

## Verificación
`npm ci`, `npm run typecheck`, `npm test`, `npm run build`.
Las pruebas de pagos usan fixtures, nunca órdenes reales. El SQL se valida en una rama Neon independiente; no hay migraciones para esta entrega.
La vista previa Vercel se protege por defecto contra escrituras y cron, aunque herede variables de producción. Para habilitar escrituras en un futuro entorno de pruebas, conectar primero las credenciales independientes de Neon/Auth y proveedores sandbox, deshabilitar explícitamente pagos reales y notificaciones a clientes; solo entonces establecer LUCBER_PREVIEW_WRITES=true en ese entorno aislado.
No establecer esa variable globalmente.

## Puerta de publicación
- Revisar compilación, pruebas CI y vista previa; navegar público y privado con datos ficticios o acceso autorizado.
- Verificar los estados de recuperación, permisos de cliente (otro correo/suspendido), acceso de administrador y seguimiento de pagos.
- Confirmar staging con credenciales de prueba antes de pruebas reales de formularios o pagos.
- Dar aprobación explícita para merge. Si hay error tras publicar, volver al commit previamente verificado mediante Vercel/GitHub.
- Revisar retención y restauración en Neon; la copia de QA no reemplaza una estrategia de respaldo.

Pendientes que requieren validación/decisión: cobros end-to-end con proveedores (no confundir sandbox con acreditación real), medición Lighthouse de la URL desplegada, correo corporativo, alertas externas, roles administrativos granulares, almacenamiento privado de archivos y posibles adjuntos; no se modifican precios ni datos existentes ni se crean testimonios ficticios.
