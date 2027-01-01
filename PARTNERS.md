# Lucber Partners
Módulo privado para colaboradores externos, sin acceso societario ni administrativo.

- Administración: `/admin/partners/` o pestaña Partners del CRM.
- Acceso de colaborador: `/partners/`, con correo previamente habilitado y código Neon Auth.
- Enlace comercial: `/r/juan-tiktok/` (se crea al habilitar el partner; no existe una cuenta de Juan de ejemplo en producción).
- Migración aditiva: `db/partners.sql`, ejecutar primero en rama de pruebas y después en producción; no altera registros existentes.
- Utiliza un token aleatorio HttpOnly, SameSite=Lax, Secure en producción, vigente por 30 días. Neon conserva el hash y primer origen elegible. No se cuenta una vista de TikTok ni un bot de previsualización como una visita. Clics deduplicados por navegador/enlace/día; un usuario en otro navegador puede no ser reconocido.
- Los enlaces de campañas oficiales etiquetados ocupan la primera atribución si fueron el primer origen registrado. La cookie no se sustituye al llegar desde otro referido. Directo sin origen no reserva atribución.
- Contacto, cotizador, chatbot y diagnóstico comparten el alta de oportunidad. La consulta nueva, su afiliado y la tasa vigente se guardan en la misma operación. Se excluyen contactos ya registrados, clientes existentes por correo y autorreferidos por correo. Un contacto con otro teléfono/correo puede requerir revisión humana.
- La asignación manual exige motivo, primer contacto comercial y estado previo al cierre. La tasa queda congelada por consulta.
- Las comisiones se calculan sobre los cobros verificados, en moneda del cobro, del primer presupuesto aceptado con pagos de un proyecto CRM vinculado a la consulta. Cada anticipo/saldo tiene su propia comisión. No se paga por clic, consulta o estado ganada, ni por renovaciones. No se deducen automáticamente gastos/impuestos: solo registrar presupuestos elegibles del servicio. Cobros anulados y devoluciones que el proveedor marca en revisión requieren ajuste/revisión.
- El administrador registra la referencia de una transferencia de comisión ya realizada, no ejecuta transferencias desde la web. Un pago no se liquida dos veces. Si un cobro se revierte después de una liquidación, aparece como ajuste requerido.
- El colaborador ve sus propios enlaces y referencias anonimizadas, sin contactos, conversaciones ni acceso a otros partners; la autorización se verifica en cada API.
- El portal de administración y el portal de colaborador muestran hasta 500 consultas y 1000 cobros recientes por consulta API. Exportación CSV del listado visible.
- La política de privacidad permite desactivar estadísticas; no se atribuyen visitas con DNT/GPC u opt-out. Los referidos ya guardados en el CRM conservan su origen contable.
- QA: no utilice cobros reales ni credenciales de producción. Los previews conservan el bloqueo de escrituras por defecto.
